import { withStyles } from "@material-ui/styles";
import React from "react";
import { connect } from "react-redux";
import { getSubjectDetails } from '../../../redux/actions/subjectAction';
import { setAlert } from "../../../redux/actions/alertAction";
import { getTestQuestionsForTeacherAction } from '../../../redux/actions/teacherTestAction';
import { Button } from "@material-ui/core";
import { 
  Dialog, DialogTitle, DialogContent, DialogActions, TextField, 
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Typography 
} from "@material-ui/core";
import axios from 'axios';
import apis from '../../../helper/Apis';
import Auth from '../../../helper/Auth';
import { editTestTimeAction, reassignStudentTestAction } from '../../../redux/actions/teacherTestAction';
import { downloadQuestionPaperPdf, downloadAnswerKeyPdf } from '../../../helper/testPaperPdf';


const useStyles = ()=>({
  questionInput:{
    marginTop:'20px',
    display : 'block'
  },
  optionInput : {
    display:'inline-block',
    margin :'20px 20px 0px'
  },
  inputfield : {
    display : 'block',
    margin : '10px 20px 0px'
  },
  btn : {
    margin : '20px 40px',
    display:'inline-block'
  },
  formClass : {
    margin:'20px',
    display: 'inline-block',
    textAlign : 'center',
    border : '1px solid black',
    borderRadius: '10px',
    padding : '20px'
  },
  
  formTitle:{
    fontSize: '1.7em'
  },
  textarea : {
    fontSize: '1.1em',
    padding:'5px',
    margin:'20px 20px 0px 0px',
    minWidth:'60%'
  },
  field : {
    display:'flex'
  },
  fieldkey : {
    display : 'inline-block',
    fontSize: '1.1em',
    padding:'5px',
    margin:'20px 20px 0px 0px',
    minWidth:'40%'
  },
  fieldvalue : {
    display : 'inline-block',
    fontSize: '1.1em',
    padding:'5px',
    margin:'20px 20px 0px 0px',
    minWidth:'60%'
  }
})

class ViewTest extends React.Component {
  constructor(props) {
    super(props);

    this.state = {
      title :this.props.testDetails.test.title,
      subjects : this.props.testDetails.test.subjects,
      subjectNames : this.props.testDetails.test.subjectNames || null,
      maxmarks : this.props.testDetails.test.maxmarks,
      queTypes : this.props.testDetails.test.queTypes,
      startTime: new Date(this.props.testDetails.test.startTime).toLocaleString(),
      endTime : new Date(this.props.testDetails.test.endTime).toLocaleString(),
      resultTime :  this.props.testDetails.test.resultTime ? new Date(this.props.testDetails.test.resultTime).toLocaleString() : "N/A",
      duration : Math.round(this.props.testDetails.test.duration / 60),
      showPreview : false,
      
      // New State
      assignedStudents: [],
      openEditTime: false,
      editStartTime: this.props.testDetails.test.startTime.slice(0, 16),
      editEndTime: this.props.testDetails.test.endTime.slice(0, 16),
      editResultTime: this.props.testDetails.test.resultTime ? this.props.testDetails.test.resultTime.slice(0, 16) : "",
      
      openReassign: false,
      reassignStudentId: null,
      reassignStudentName: '',
      reassignEndTime: '',
      loadingAssigned: false,
      exportingPdfMode: null
    }
  }

  componentDidMount() {
    this.fetchAssignedStudents();
  }

  componentDidUpdate(prevProps) {
    if (prevProps.testDetails?.test?._id !== this.props.testDetails?.test?._id) {
      const test = this.props.testDetails.test;
      this.setState({
        title: test.title,
        subjects: test.subjects,
        subjectNames: test.subjectNames || null,
        maxmarks: test.maxmarks,
        queTypes: test.queTypes,
        startTime: new Date(test.startTime).toLocaleString(),
        endTime: new Date(test.endTime).toLocaleString(),
        resultTime: test.resultTime ? new Date(test.resultTime).toLocaleString() : "N/A",
        duration: Math.round(test.duration / 60),
        showPreview: false,
        assignedStudents: []
      }, () => {
        this.fetchAssignedStudents();
      });
    }
  }

  fetchAssignedStudents = () => {
    if (!this.props.testDetails?.test?._id) return;
    this.setState({ loadingAssigned: true });
    axios.post(apis.BASE + apis.GET_ASSIGNED_STUDENTS, { testid: this.props.testDetails.test._id }, {
      headers: { 'Authorization': `Bearer ${Auth.retriveToken()}` }
    }).then(res => {
      if(res.data.success) {
        this.setState({ assignedStudents: res.data.studentsData || [], loadingAssigned: false });
      } else {
        this.setState({ loadingAssigned: false });
      }
    }).catch(err => {
      console.log(err);
      this.setState({ loadingAssigned: false });
    });
  }

  handleEditTimeSave = () => {
    const startMs = new Date(this.state.editStartTime).getTime();
    const endMs = new Date(this.state.editEndTime).getTime();
    const durationMs = this.props.testDetails.test.duration * 1000; // duration is in seconds

    // Validate end > start
    if (endMs <= startMs) {
      alert('Test End Time must be after Test Start Time.');
      return;
    }

    // Validate result time after end time
    if (this.state.editResultTime && new Date(this.state.editResultTime) <= new Date(this.state.editEndTime)) {
      alert('Result Time must be after the Test End Time.');
      return;
    }

    // Warn if window is shorter than duration
    const windowMs = endMs - startMs;
    if (windowMs < durationMs) {
      const windowMin = Math.round(windowMs / 60000);
      const durationMin = Math.round(durationMs / 60000);
      const fix = window.confirm(
        `⚠️ Warning: The test window (${windowMin} min) is shorter than the test duration (${durationMin} min).\n` +
        `Students will get less time than intended.\n\n` +
        `Click OK to auto-fix End Time to Start + ${durationMin} min, or Cancel to keep your values.`
      );
      if (fix) {
        const fixedEnd = new Date(startMs + durationMs);
        const pad = (n) => String(n).padStart(2, '0');
        const fixedEndStr = `${fixedEnd.getFullYear()}-${pad(fixedEnd.getMonth()+1)}-${pad(fixedEnd.getDate())}T${pad(fixedEnd.getHours())}:${pad(fixedEnd.getMinutes())}`;
        this.setState({ editEndTime: fixedEndStr }, () => this._doSaveEditTime());
        return;
      }
    }

    this._doSaveEditTime();
  }

  _doSaveEditTime = () => {
    const details = {
      testid: this.props.testDetails.test._id,
      startTime: this.state.editStartTime,
      endTime: this.state.editEndTime,
      resultTime: this.state.editResultTime || null,
    };
    this.props.editTestTimeAction(details, () => {
      this.setState({
        openEditTime: false,
        startTime: new Date(this.state.editStartTime).toLocaleString(),
        endTime: new Date(this.state.editEndTime).toLocaleString(),
        resultTime: this.state.editResultTime ? new Date(this.state.editResultTime).toLocaleString() : this.state.resultTime
      });
    });
  }

  handleReassignSave = () => {
    if (!this.state.reassignEndTime) {
      alert('Please set an Extended End Time for the student.');
      return;
    }
    if (new Date(this.state.reassignEndTime).getTime() <= Date.now()) {
      alert('Extended End Time must be in the future.');
      return;
    }
    const details = {
      testid: this.props.testDetails.test._id,
      studentid: this.state.reassignStudentId,
      newEndTime: this.state.reassignEndTime
    };
    this.props.reassignStudentTestAction(details, () => {
      this.setState({ openReassign: false });
      this.fetchAssignedStudents();
    });
  }

  togglePreview = () => {
    if(!this.state.showPreview) {
      this.props.getTestQuestionsForTeacherAction({testid: this.props.testDetails.test._id});
    }
    this.setState({
      ...this.state,
      showPreview: !this.state.showPreview
    });
  }

  handleExportPdf = async (mode) => {
    const test = this.props.testDetails.test;
    if (!test?._id) return;
    this.setState({ exportingPdfMode: mode });
    try {
      const response = await axios.post(apis.BASE + apis.GET_TEST_QUESTIONS_TEACHER, { testid: test._id }, {
        headers: { 'Authorization': `Bearer ${Auth.retriveToken()}` }
      });
      if (!response.data || !response.data.success) {
        this.props.setAlert({ isAlert: true, type: 'error', title: 'Error', message: response.data?.message || 'Failed to fetch questions' });
        return;
      }
      const payload = {
        testTitle: response.data.testTitle || test.title,
        targetClassName: response.data.targetClassName || '',
        maxmarks: response.data.maxmarks ?? test.maxmarks,
        duration: response.data.duration ?? test.duration,
        examFormat: response.data.examFormat,
        questions: response.data.questions || []
      };
      if (mode === 'paper') {
        downloadQuestionPaperPdf(payload);
      } else {
        downloadAnswerKeyPdf(payload);
      }
    } catch (err) {
      this.props.setAlert({ isAlert: true, type: 'error', title: 'Error', message: err.message || 'Failed to export PDF' });
    } finally {
      this.setState({ exportingPdfMode: null });
    }
  }


  

  

  

  


  findInArray(arr, val) {
    for(let i=0;i<(arr || []).length;i++){
      if(arr[i]===val) {
        return  true;
      }
    }
    return false;
  }
  
  findInArraySubname(arr, sub) {
    for(let i=0;i<(arr || []).length;i++){
      if(arr[i]===sub.id) {
        return  sub.subject + ", ";
      }
    }
    return "";
  }

  getQuesTypesString(arr) {
    var str = "";
    for(let i=0;i<(arr || []).length;i++){
      str = str + arr[i] + " Marks, ";
    }
    return str;
  }

  render() {
    if(this.props.subjectDetails.retrived === false) {
      this.props.getSubjectDetails();
      return (<div></div>);
    }
    return(
      <div className={this.props.classes.formClass}>
        <div className={this.props.classes.formTitle} color="primary">View Test</div>
        <div className={this.props.classes.field}>
          <div className={this.props.classes.fieldkey}>Title</div>
          <div className={this.props.classes.fieldvalue}>{this.state.title}</div>
        </div>
        <div className={this.props.classes.field}>
          <div className={this.props.classes.fieldkey}>Subjects</div>
          <div className={this.props.classes.fieldvalue}>
            {Array.isArray(this.state.subjectNames) && this.state.subjectNames.length > 0
              ? this.state.subjectNames.join(', ')
              : (this.props.subjectDetails.list || [])
                  .filter(sub => this.findInArray(this.state.subjects, sub.id))
                  .map(sub => sub.subject)
                  .join(', ')}
          </div>  
        </div>
        <div className={this.props.classes.field}>
          <div className={this.props.classes.fieldkey}>Question Types</div>
          <div className={this.props.classes.fieldvalue}>
            {this.getQuesTypesString(this.state.queTypes)}
          </div>
        </div>
        <div className={this.props.classes.field}>
          <div className={this.props.classes.fieldkey}>Max Marks</div>
          <div className={this.props.classes.fieldvalue}>{this.state.maxmarks}</div>
        </div>
        <div className={this.props.classes.field}>
          <div className={this.props.classes.fieldkey}>Test Start Time</div>
          <div className={this.props.classes.fieldvalue}>{this.state.startTime}</div>
        </div>
        <div className={this.props.classes.field}>
          <div className={this.props.classes.fieldkey}>Test End Time</div>
          
          <div className={this.props.classes.fieldvalue}>
            {this.state.endTime}
            {Date.parse(this.props.testDetails.test.endTime) > Date.now() && (
              <Button size="small" variant="outlined" color="primary" style={{marginLeft: 15}} onClick={() => this.setState({openEditTime: true})}>Edit Time</Button>
            )}
          </div>

        </div>
        <div className={this.props.classes.field}>
          <div className={this.props.classes.fieldkey}>Test Duration</div>
          <div className={this.props.classes.fieldvalue}>{this.state.duration} minutes</div>
        </div>
        <div className={this.props.classes.field}>
          <div className={this.props.classes.fieldkey}>Result Time</div>
          <div className={this.props.classes.fieldvalue}>{this.state.resultTime}</div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '12px', margin: '20px 0' }}>
          <Button variant="contained" color="primary" onClick={this.togglePreview}>
            {this.state.showPreview ? "Hide Preview" : "Preview Questions"}
          </Button>
          <Button
            variant="outlined"
            color="primary"
            onClick={() => this.handleExportPdf('paper')}
            disabled={this.state.exportingPdfMode === 'paper'}
          >
            {this.state.exportingPdfMode === 'paper' ? "Generating..." : "Download Paper PDF"}
          </Button>
          <Button
            variant="outlined"
            style={{ color: '#2e7d32', borderColor: '#2e7d32' }}
            onClick={() => this.handleExportPdf('answerKey')}
            disabled={this.state.exportingPdfMode === 'answerKey'}
          >
            {this.state.exportingPdfMode === 'answerKey' ? "Generating..." : "Download Answer Key PDF"}
          </Button>
        </div>
        {this.state.showPreview && this.props.testDetails.previewQuestions && (
          <div style={{textAlign: 'left', marginTop: '20px', borderTop: '1px solid #ccc', paddingTop: '20px'}}>
            <h3>Preview Exam Questions</h3>
            <p>Total Questions Added: {this.props.testDetails.previewTotalQuestions}</p>
            {(this.props.testDetails.previewQuestions || []).map((q, index) => (
              <div key={index} style={{marginBottom: '15px', padding: '10px', border: '1px solid #eee', borderRadius: '5px'}}>
                <p><strong>Q{index + 1}: {q.body}</strong> ({q.marks} Marks)</p>
                <ul>
                  {Array.isArray(q.options) && q.options.map((opt, i) => (
                    <li key={i} style={{color: opt === q.answer ? 'green' : 'black', fontWeight: opt === q.answer ? 'bold' : 'normal'}}>
                      {opt} {opt === q.answer ? "(Correct Answer)" : ""}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      
        {/* ASSIGNED STUDENTS SECTION */}
        <div className="teacher-assigned-students" style={{ marginTop: '40px', textAlign: 'left', padding: '0 20px' }}>
          <div className="teacher-assigned-students-heading" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
            <Typography variant="h5">Assigned Students</Typography>
            <Button size="small" variant="outlined" color="primary" onClick={this.fetchAssignedStudents} disabled={this.state.loadingAssigned}>
              {this.state.loadingAssigned ? "Loading..." : "🔄 Refresh List"}
            </Button>
          </div>
          <TableContainer component={Paper} className="teacher-card-table teacher-assigned-students-table">
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell><strong>Name</strong></TableCell>
                  <TableCell><strong>Email</strong></TableCell>
                  <TableCell><strong>Status</strong></TableCell>
                  <TableCell><strong>Score</strong></TableCell>
                  <TableCell><strong>Reassign End Time</strong></TableCell>
                  <TableCell><strong>Action</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(this.state.assignedStudents || []).map((s, idx) => (
                  <TableRow key={idx}>
                    <TableCell data-label="Student">{s.name}</TableCell>
                    <TableCell data-label="Email">{s.email}</TableCell>
                    <TableCell data-label="Status">{s.completed ? 'Completed' : s.started ? 'In Progress' : 'Not Started'}</TableCell>
                    <TableCell data-label="Score">{s.score}</TableCell>
                    <TableCell data-label="Reassign End Time">{s.reassignEndTime ? new Date(s.reassignEndTime).toLocaleString() : 'N/A'}</TableCell>
                    <TableCell data-label="Actions">
                      <Button variant="contained" color="secondary" size="small" onClick={() => this.setState({
                        openReassign: true, reassignStudentId: s.id, reassignStudentName: s.name, reassignEndTime: ''
                      })}>Reassign</Button>
                    </TableCell>
                  </TableRow>
                ))}
                {(this.state.assignedStudents || []).length === 0 && (
                  <TableRow><TableCell data-label="Students" colSpan={6} align="center">No students assigned</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </div>

        {/* Edit Time Dialog */}
        <Dialog open={this.state.openEditTime} onClose={() => this.setState({openEditTime: false})} fullWidth>
          <DialogTitle>Edit Test Time</DialogTitle>
          <DialogContent>
            {/* Duration warning banner */}
            {this.state.editStartTime && this.state.editEndTime && (
              (new Date(this.state.editEndTime).getTime() - new Date(this.state.editStartTime).getTime()) <
              (this.props.testDetails.test.duration * 1000)
            ) && (
              <Typography variant="body2" style={{ color: '#e65100', background: '#fff3e0', padding: '8px 12px', borderRadius: '6px', marginBottom: '8px' }}>
                ⚠️ Test window is shorter than the {Math.round(this.props.testDetails.test.duration / 60)}-minute duration. Students will get less time than intended.
              </Typography>
            )}
            <TextField label="Test Start Time" type="datetime-local" fullWidth margin="dense" 
              value={this.state.editStartTime} onChange={(e) => this.setState({editStartTime: e.target.value})} 
              InputLabelProps={{ shrink: true }} />
            <TextField label="Test End Time" type="datetime-local" fullWidth margin="dense" 
              value={this.state.editEndTime} onChange={(e) => this.setState({editEndTime: e.target.value})} 
              InputLabelProps={{ shrink: true }} />
            <TextField label="Result Declaration Time" type="datetime-local" fullWidth margin="dense" 
              value={this.state.editResultTime} onChange={(e) => this.setState({editResultTime: e.target.value})} 
              InputLabelProps={{ shrink: true }}
              helperText="Set when results become visible to students. Must be after End Time."
              error={!!(this.state.editResultTime && new Date(this.state.editResultTime) <= new Date(this.state.editEndTime))}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => this.setState({openEditTime: false})}>Cancel</Button>
            <Button onClick={this.handleEditTimeSave} color="primary">Save</Button>
          </DialogActions>
        </Dialog>

        {/* Reassign Dialog */}
        <Dialog open={this.state.openReassign} onClose={() => this.setState({openReassign: false})} fullWidth>
          <DialogTitle>Reassign Test for {this.state.reassignStudentName}</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="error" gutterBottom>
              Note: Reassigning a test will completely wipe the student's previous answersheet and score, if any.
            </Typography>
            <Typography variant="body2" gutterBottom>
              You must set a new end time for the student to participate in the reassigned test.
            </Typography>
            <TextField 
              label="Extended End Time *" 
              type="datetime-local" 
              fullWidth 
              margin="normal" 
              required
              value={this.state.reassignEndTime} 
              onChange={(e) => this.setState({reassignEndTime: e.target.value})} 
              InputLabelProps={{ shrink: true }}
              helperText="Required: Set a future date and time for this student's exam window."
              error={this.state.openReassign && !this.state.reassignEndTime}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => this.setState({openReassign: false})}>Cancel</Button>
            <Button 
              onClick={this.handleReassignSave} 
              color="primary"
              disabled={!this.state.reassignEndTime}
            >Confirm Reassign</Button>
          </DialogActions>
        </Dialog>

      </div>
    )
  }
}


const mapStatetoProps = state => ({
  subjectDetails : state.subjectDetails,
  testDetails : state.testDetails
})

export default withStyles(useStyles)(connect(mapStatetoProps,{
  getSubjectDetails,
  setAlert,
  getTestQuestionsForTeacherAction,
  editTestTimeAction,
  reassignStudentTestAction
})(ViewTest));
