import React from "react";
import { withStyles } from "@material-ui/styles";
import { connect } from "react-redux";
import { TableBody, TableCell, TableRow, Table, TableHead, TableContainer, Paper, Button, Dialog, DialogTitle, DialogContent, DialogActions, Checkbox, FormControlLabel, FormGroup, CircularProgress } from "@material-ui/core";
import { getTestDetailsFromId, getTestQuestionsForTeacherAction, getAllTestAction } from "../../../redux/actions/teacherTestAction";
import axios from "axios";
import apis from "../../../helper/Apis";
import Auth from "../../../helper/Auth";
import { downloadQuestionPaperPdf, downloadAnswerKeyPdf } from "../../../helper/testPaperPdf";

const getImageUrl = (path) => {
  if (!path || path === 'null' || path === 'undefined') return '';
  if (path.startsWith('http')) return path;
  return `${apis.BASE}${path}`;
};


const useStyles = (theme)=> ({
  tableBorder:{
    background:'#e7e7e7',
    padding:'15px'
  },
  tableHeader:{
    background:'#3f51b5',
    color:'white'
  }
})

class TestTable extends React.Component {
  constructor(props){
    super(props);
    this.state = {
      previewOpen: false,
      previewTestTitle: "",
      resultsOpen: false,
      resultsData: [],
      resultsTestTitle: "",
      resultsTargetClass: "",
      assignOpen: false,
      assignTestId: null,
      assignTestTitle: "",
      allStudents: [],
      assignedStudentIds: [],
      loadingAssignId: null,
      loadingResultsId: null,
      loadingPaperId: null,
      loadingAnswerKeyId: null
    }
  }

  onExportTestPdf = async (event, test, mode) => {
    const loadingKey = mode === 'paper' ? 'loadingPaperId' : 'loadingAnswerKeyId';
    this.setState({ [loadingKey]: test._id });
    try {
      const response = await axios.post(apis.BASE + apis.GET_TEST_QUESTIONS_TEACHER, { testid: test._id }, {
        headers: { 'Authorization': `Bearer ${Auth.retriveToken()}` }
      });
      if (!response.data || !response.data.success) {
        alert("Failed to fetch test questions: " + (response.data?.message || "Unknown error"));
        return;
      }
      const payload = {
        testTitle: response.data.testTitle || test.title,
        targetClassName: response.data.targetClassName || test.targetClass?.name || '',
        maxmarks: response.data.maxmarks,
        duration: response.data.duration,
        examFormat: response.data.examFormat,
        questions: response.data.questions || []
      };
      if (mode === 'paper') {
        downloadQuestionPaperPdf(payload);
      } else {
        downloadAnswerKeyPdf(payload);
      }
    } catch (err) {
      console.error("Failed to generate PDF:", err);
      alert("Error generating PDF: " + (err.message || err));
    } finally {
      this.setState({ [loadingKey]: null });
    }
  }

  onTestClick(event,id) {
    this.props.getTestDetailsFromId({testid:id});
  }

  onPreviewClick(event, id, title) {
    this.props.getTestQuestionsForTeacherAction({testid: id});
    this.setState({
      previewOpen: true,
      previewTestTitle: title
    });
  }

  handleClose = () => {
    this.setState({ previewOpen: false });
  }

  onResultsClick = async (event, id, title) => {
    this.setState({ loadingResultsId: id });
    try {
      const response = await axios.post(apis.BASE + apis.GET_TEACHER_RESULTS, { testid: id }, {
        headers: { 'Authorization': `Bearer ${Auth.retriveToken()}` }
      });
      if (response.data.success) {
        this.setState({
          resultsOpen: true,
          resultsData: response.data.results,
          resultsTestTitle: response.data.testTitle,
          resultsTargetClass: response.data.targetClass
        });
      }
    } catch (err) {
      console.log(err);
    } finally {
      this.setState({ loadingResultsId: null });
    }
  }

  handleResultsClose = () => {
    this.setState({ resultsOpen: false });
  }

  onDownloadPdfClick = async (answersheetId) => {
    try {
      const response = await axios.post(apis.BASE + apis.GET_STUDENT_RESULT_DETAILS_TEACHER, { answersheetId }, {
        headers: { 'Authorization': `Bearer ${Auth.retriveToken()}` }
      });
      if (response.data.success) {
        const data = response.data.result;
        
        const formatAnswerHtml = (ans, q) => {
           if(Array.isArray(ans)) return ans.map(a => formatAnswerHtml(a, q)).join('<br/> ');
           if(ans == null) return ans;
           if(typeof ans === 'string' && ans.trim() === '') {
             let idx = q.options ? q.options.indexOf(ans) : -1;
             if(idx !== -1 && q.optionImages && q.optionImages[idx] && q.optionImages[idx] !== 'null' && q.optionImages[idx] !== 'undefined') {
               return `<div style="display:flex; align-items:center; gap: 10px;"><strong>Option ${String.fromCharCode(65 + idx)}</strong> <img src="${getImageUrl(q.optionImages[idx])}" style="max-height: 80px;" /></div>`;
             }
             return '<span>[Image Option]</span>';
           }
           let idx = q.options ? q.options.indexOf(ans) : -1;
           if (idx !== -1 && q.optionImages && q.optionImages[idx] && q.optionImages[idx] !== 'null' && q.optionImages[idx] !== 'undefined') {
               return `<div style="display:flex; align-items:center; gap: 10px;"><span>${ans}</span> <img src="${getImageUrl(q.optionImages[idx])}" style="max-height: 80px;" /></div>`;
           }
           return ans;
        }

        let html = `
          <html>
            <head>
              <title>${data.studentName} - ${data.testTitle} Result</title>
              <style>
                body { font-family: 'Inter', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 20px; color: #333; }
                h1, h2 { color: #3f51b5; margin: 5px 0; }
                h3 { color: #d32f2f; margin-bottom: 20px; }
                .question-block { border: 1px solid #ddd; padding: 15px; margin-bottom: 20px; border-radius: 8px; page-break-inside: avoid; background-color: #fff; box-shadow: 0 2px 4px rgba(0,0,0,0.05); }
                .q-header { font-weight: bold; font-size: 1.1em; margin-bottom: 10px; color: #111; }
                .q-image { max-height: 200px; max-width: 100%; display: block; margin-top: 10px; }
                .ans-row { margin-top: 15px; display: flex; gap: 20px; }
                .ans-col { flex: 1; padding: 12px; background: #f8f9fa; border-radius: 6px; border: 1px solid #eef0f2; }
                .ans-title { font-size: 0.85em; color: #666; margin-bottom: 8px; text-transform: uppercase; font-weight: bold; letter-spacing: 0.5px; }
                .explanation { margin-top: 15px; padding: 12px; background: #e8eaf6; border-radius: 6px; border-left: 4px solid #3f51b5; }
                @media print {
                  body { padding: 0; background: white; }
                  .question-block { border: 1px solid #ccc; box-shadow: none; }
                }
              </style>
            </head>
            <body>
              <h1>Test Result: ${data.testTitle}</h1>
              <h2>Student: ${data.studentName} (${data.studentEmail})</h2>
              <h3>Score: ${data.score}</h3>
              <hr style="margin-bottom: 30px; border: 0; border-top: 1px solid #eee;" />
        `;

        if (data.questions && Array.isArray(data.questions)) {
          data.questions.forEach((q, index) => {
            if (!q) return;
            
            let correctAnswerRaw = q.answer;
            if (q.questionType === 'MULTIPLE' && typeof correctAnswerRaw === 'string') {
               correctAnswerRaw = correctAnswerRaw.split(',');
            }
            let correctAnswerHtml = formatAnswerHtml(correctAnswerRaw, q);
            let studentAnswerHtml = data.answers && data.answers[index] != null && data.answers[index] !== '' && (Array.isArray(data.answers[index]) ? data.answers[index].length > 0 : true) ? formatAnswerHtml(data.answers[index], q) : "<span style='color:#d32f2f; font-weight: 500;'>Not Attempted</span>";
            
            html += `
              <div class="question-block">
                <div class="q-header" style="display: flex; justify-content: space-between; align-items: flex-start;">
                  <div style="flex: 1;">Q${index + 1}. ${q.body || ''}</div>
                  <div style="padding: 4px 10px; border-radius: 12px; font-size: 0.85em; font-weight: bold; margin-left: 15px; background-color: ${q.difficulty === 'EASY' ? '#e8f5e9' : q.difficulty === 'HARD' ? '#ffebee' : '#fff8e1'}; color: ${q.difficulty === 'EASY' ? '#2e7d32' : q.difficulty === 'HARD' ? '#c62828' : '#f57f17'}; white-space: nowrap;">${q.difficulty || 'MEDIUM'}</div>
                </div>
                ${q.bodyImage && q.bodyImage !== 'null' && q.bodyImage !== 'undefined' && String(q.bodyImage).trim() !== '' ? `<img class="q-image" src="${getImageUrl(q.bodyImage)}" />` : ''}
                
                <div class="ans-row">
                  <div class="ans-col">
                    <div class="ans-title">Correct Answer</div>
                    <div style="font-size: 16px;">${correctAnswerHtml}</div>
                  </div>
                  <div class="ans-col">
                    <div class="ans-title">Student's Answer</div>
                    <div style="font-size: 16px;">${studentAnswerHtml}</div>
                  </div>
                </div>
                
                <div class="ans-row" style="margin-top: 10px;">
                  <div class="ans-col" style="background: #e3f2fd; border: 1px solid #bbdefb;">
                    <div class="ans-title" style="color: #1976d2;">Time Spent</div>
                    <div style="font-size: 15px; font-weight: 500; color: #0d47a1;">${data.timeSpent && data.timeSpent[index] !== undefined && data.timeSpent[index] !== null ? parseFloat(data.timeSpent[index]).toFixed(1) : 0} seconds</div>
                  </div>
                  <div class="ans-col" style="background: #e3f2fd; border: 1px solid #bbdefb;">
                    <div class="ans-title" style="color: #1976d2;">Revisits</div>
                    <div style="font-size: 15px; font-weight: 500; color: #0d47a1;">${data.revisitCounts && data.revisitCounts[index] !== undefined && data.revisitCounts[index] !== null ? data.revisitCounts[index] : 0}</div>
                  </div>
                </div>
            `;
            
            if ((q.explanation && q.explanation.trim() !== '') || (q.explanationImage && q.explanationImage !== 'null' && q.explanationImage !== 'undefined' && String(q.explanationImage).trim() !== '')) {
              html += `<div class="explanation">
                <div class="ans-title">Explanation</div>
                ${q.explanation && q.explanation.trim() !== '' ? `<div style="margin-bottom: 8px;">${q.explanation}</div>` : ''}
                ${q.explanationImage && q.explanationImage !== 'null' && q.explanationImage !== 'undefined' && String(q.explanationImage).trim() !== '' ? `<img class="q-image" style="max-height: 120px;" src="${getImageUrl(q.explanationImage)}" />` : ''}
              </div>`;
            }
            
            html += `</div>`;
          });
        }

        html += `
            <script>
              window.onload = function() {
                setTimeout(() => {
                  window.print();
                }, 1000); // Give images a moment to load before printing
              };
            </script>
            </body>
          </html>
        `;

        const printWindow = window.open('', '_blank');
        printWindow.document.write(html);
        printWindow.document.close();
      } else {
        alert("Failed to fetch details: " + response.data.message);
      }
    } catch (err) {
      console.error("PDF generation error:", err);
      alert("An error occurred while generating PDF: " + (err.message || err));
    }
  }

  onDeleteClick = async (event, id) => {
    if(window.confirm("Are you sure you want to delete this test?")) {
      try {
        const response = await axios.post(apis.BASE + apis.DELETE_TEST, { testid: id }, {
          headers: { 'Authorization': `Bearer ${Auth.retriveToken()}` }
        });
        if (response.data.success) {
          this.props.getAllTestAction();
        } else {
          alert("Failed to delete test: " + response.data.message);
        }
      } catch (err) { console.log(err); }
    }
  }

  onAssignClick = async (event, id, title) => {
    this.setState({ loadingAssignId: id });
    try {
      const headers = { 'Authorization': `Bearer ${Auth.retriveToken()}` };
      const [resAll, resAssigned] = await Promise.all([
        axios.get(apis.BASE + apis.GET_ALL_STUDENTS_TEACHER, { headers }),
        axios.post(apis.BASE + apis.GET_ASSIGNED_STUDENTS, { testid: id }, { headers })
      ]);
      if(resAll.data.success && resAssigned.data.success) {
        this.setState({
          assignOpen: true,
          assignTestId: id,
          assignTestTitle: title,
          allStudents: resAll.data.students,
          assignedStudentIds: resAssigned.data.studentIds || []
        });
      }
    } catch(err) { 
      console.log(err); 
    } finally {
      this.setState({ loadingAssignId: null });
    }
  }

  handleAssignClose = () => {
    this.setState({ assignOpen: false });
  }

  handleStudentToggle = (id) => {
    const currentIndex = this.state.assignedStudentIds.indexOf(id);
    const newAssigned = [...this.state.assignedStudentIds];
    if (currentIndex === -1) {
      newAssigned.push(id);
    } else {
      newAssigned.splice(currentIndex, 1);
    }
    this.setState({ assignedStudentIds: newAssigned });
  }

  saveAssignments = async () => {
    try {
      const response = await axios.post(apis.BASE + apis.ASSIGN_STUDENTS, { 
        testid: this.state.assignTestId, 
        studentIds: this.state.assignedStudentIds 
      }, {
        headers: { 'Authorization': `Bearer ${Auth.retriveToken()}` }
      });
      if(response.data.success) {
        this.setState({ assignOpen: false });
        alert("Assignments saved successfully");
      } else {
        alert("Failed to save assignments: " + response.data.message);
      }
    } catch(err) { console.log(err); }
  }

  render() {
    return(<div className={this.props.classes.tableBorder}>
      <TableContainer component={Paper} className={`${this.props.classes.table || ''} teacher-card-table teacher-test-list-table`}>
        <Table sx={{ minWidth: 650 }} aria-label="simple table">
          <TableHead >
            <TableRow>
              <TableCell className={this.props.classes.tableHeader}>No.</TableCell>
              <TableCell align="left" className={this.props.classes.tableHeader}>Test</TableCell>
              <TableCell className={this.props.classes.tableHeader}>Status</TableCell>
              <TableCell className={this.props.classes.tableHeader}>Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {this.props.testlist.map((test,index)=>(
              <TableRow key={index}>
                <TableCell data-label="No.">{index+1}</TableCell>
                <TableCell data-label="Test" onClick={(event)=>(this.onTestClick(event,test._id))} style={{cursor:'pointer', color:'blue', textDecoration:'underline'}}>{test.title}</TableCell>
                <TableCell data-label="Status">{test.status}</TableCell>
                <TableCell data-label="Actions">
                  <Button variant="outlined" color="primary" onClick={(event) => this.onPreviewClick(event, test._id, test.title)} style={{marginRight: '10px', marginBottom: '6px'}}>
                    Preview
                  </Button>
                  <Button
                    variant="outlined"
                    color="primary"
                    onClick={(event) => this.onExportTestPdf(event, test, 'paper')}
                    style={{marginRight: '10px', marginBottom: '6px'}}
                    disabled={this.state.loadingPaperId === test._id}
                  >
                    {this.state.loadingPaperId === test._id ? (
                      <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <CircularProgress size={16} color="inherit" /> Loading...
                      </span>
                    ) : (
                      "Paper PDF"
                    )}
                  </Button>
                  <Button
                    variant="outlined"
                    style={{marginRight: '10px', marginBottom: '6px', color: '#2e7d32', borderColor: '#2e7d32'}}
                    onClick={(event) => this.onExportTestPdf(event, test, 'answerKey')}
                    disabled={this.state.loadingAnswerKeyId === test._id}
                  >
                    {this.state.loadingAnswerKeyId === test._id ? (
                      <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <CircularProgress size={16} color="inherit" /> Loading...
                      </span>
                    ) : (
                      "Answer Key PDF"
                    )}
                  </Button>
                  <Button 
                    variant="outlined" 
                    color="primary" 
                    onClick={(event) => this.onAssignClick(event, test._id, test.title)} 
                    style={{marginRight: '10px', marginBottom: '6px'}}
                    disabled={this.state.loadingAssignId === test._id}
                  >
                    {this.state.loadingAssignId === test._id ? (
                      <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <CircularProgress size={16} color="inherit" /> Loading...
                      </span>
                    ) : (
                      "Assign Students"
                    )}
                  </Button>
                  {test.status === 'TEST_STARTED' || test.status === 'TEST_COMPLETE' || test.status === 'RESULT_DECLARED' ? (
                    <Button 
                      variant="outlined" 
                      color="secondary" 
                      onClick={(event) => this.onResultsClick(event, test._id, test.title)} 
                      style={{marginRight: '10px', marginBottom: '6px'}}
                      disabled={this.state.loadingResultsId === test._id}
                    >
                      {this.state.loadingResultsId === test._id ? (
                        <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <CircularProgress size={16} color="inherit" /> Loading...
                        </span>
                      ) : (
                        "Results"
                      )}
                    </Button>
                  ) : null}
                  <Button variant="outlined" style={{color: 'red', borderColor: 'red', marginBottom: '6px'}} onClick={(event) => this.onDeleteClick(event, test._id)}>
                    Delete
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        
      </TableContainer>
      
      <Dialog open={this.state.previewOpen} onClose={this.handleClose} maxWidth="md" fullWidth>
        <DialogTitle>Preview Questions - {this.state.previewTestTitle}</DialogTitle>
        <DialogContent dividers>
          {this.props.previewQuestions && this.props.previewQuestions.length > 0 ? (
            <div>
              <p>Total Questions Added: {this.props.previewTotalQuestions}</p>
              {this.props.previewQuestions.map((q, index) => (
                <div key={index} style={{marginBottom: '15px', padding: '10px', border: '1px solid #eee', borderRadius: '5px'}}>
                  <p><strong>Q{index + 1}: {q.body}</strong> ({q.marks} Marks)</p>
                  {q.bodyImage && q.bodyImage !== 'null' && q.bodyImage !== 'undefined' && q.bodyImage.trim() !== '' && (
                    <img src={getImageUrl(q.bodyImage)} alt="Question Image" style={{maxWidth: '100%', maxHeight: '200px', display: 'block', margin: '10px 0'}} />
                  )}
                  <ul>
                    {q.options.map((opt, i) => (
                      <li key={i} style={{color: opt === q.answer ? 'green' : 'black', fontWeight: opt === q.answer ? 'bold' : 'normal', marginBottom: '10px'}}>
                        {opt} {opt === q.answer ? "(Correct Answer)" : ""}
                        {q.optionImages && q.optionImages[i] && q.optionImages[i] !== 'null' && q.optionImages[i] !== 'undefined' && q.optionImages[i].trim() !== '' && (
                          <img src={getImageUrl(q.optionImages[i])} alt={`Option ${i+1}`} style={{maxWidth: '150px', maxHeight: '150px', display: 'block', marginTop: '5px'}} />
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <p>No questions found for this test.</p>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={this.handleClose} color="primary">
            Close
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={this.state.resultsOpen} onClose={this.handleResultsClose} maxWidth="md" fullWidth>
        <DialogTitle>Results - {this.state.resultsTestTitle} ({this.state.resultsTargetClass})</DialogTitle>
        <DialogContent dividers>
          {this.state.resultsData && this.state.resultsData.length > 0 ? (
            <TableContainer component={Paper} className="teacher-card-table teacher-results-table">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell><strong>Rank</strong></TableCell>
                  <TableCell><strong>Student Name</strong></TableCell>
                  <TableCell><strong>Email</strong></TableCell>
                  <TableCell><strong>Score</strong></TableCell>
                  <TableCell><strong>Action</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {this.state.resultsData.map((res) => (
                  <TableRow key={res._id}>
                    <TableCell data-label="Rank">{res.rank}</TableCell>
                    <TableCell data-label="Student Name">{res.studentName}</TableCell>
                    <TableCell data-label="Email">{res.studentEmail}</TableCell>
                    <TableCell data-label="Score">{res.score}</TableCell>
                    <TableCell data-label="Actions">
                      <Button variant="outlined" color="primary" size="small" onClick={() => this.onDownloadPdfClick(res._id)}>
                        Download PDF
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </TableContainer>
          ) : (
            <p>No results found for this test.</p>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={this.handleResultsClose} color="primary">
            Close
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={this.state.assignOpen} onClose={this.handleAssignClose} maxWidth="sm" fullWidth>
        <DialogTitle>Assign Students - {this.state.assignTestTitle}</DialogTitle>
        <DialogContent dividers>
          <FormGroup>
            {this.state.allStudents.map(student => (
              <FormControlLabel
                key={student.id}
                control={
                  <Checkbox 
                    checked={this.state.assignedStudentIds.indexOf(student.id) !== -1}
                    onChange={() => this.handleStudentToggle(student.id)}
                    color="primary"
                  />
                }
                label={`${student.name} (${student.email})`}
              />
            ))}
          </FormGroup>
        </DialogContent>
        <DialogActions>
          <Button onClick={this.handleAssignClose}>Cancel</Button>
          <Button onClick={this.saveAssignments} color="primary">Save</Button>
        </DialogActions>
      </Dialog>
    </div>)
  }
}

const mapStatetoProps = state => ({
  testlist : state.testDetails.list,
  previewQuestions: state.testDetails.previewQuestions,
  previewTotalQuestions: state.testDetails.previewTotalQuestions
})

export default withStyles(useStyles)(connect(mapStatetoProps,{
  getTestDetailsFromId,
  getTestQuestionsForTeacherAction,
  getAllTestAction
})(TestTable));
