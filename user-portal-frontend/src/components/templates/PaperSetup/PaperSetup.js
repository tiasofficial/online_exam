import React, { Component } from 'react';
import { withStyles } from '@material-ui/core/styles';
import { 
  TextField, Button, Typography, MenuItem, Select, FormControl, 
  InputLabel, Paper, Checkbox, ListItemText, Dialog, DialogTitle, 
  DialogContent, DialogActions, CircularProgress, IconButton, 
  FormControlLabel, Chip, Tabs, Tab, Tooltip 
} from '@material-ui/core';
import CloseIcon from '@material-ui/icons/Close';
import EditIcon from '@material-ui/icons/Edit';
import axios from 'axios';
import apis from '../../../helper/Apis';
import Auth from '../../../helper/Auth';
import { connect } from 'react-redux';
import { setAlert } from '../../../redux/actions/alertAction';
import MathText from '../../atoms/MathText/MathText';

const useStyles = theme => ({
  root: {
    padding: theme.spacing(3),
    maxWidth: 1200,
    margin: '0 auto',
  },
  layoutContainer: {
    display: 'flex',
    gap: theme.spacing(3),
    marginTop: theme.spacing(2),
    [theme.breakpoints.down('sm')]: {
      flexDirection: 'column-reverse'
    }
  },
  mainFormArea: {
    flex: 1,
    minWidth: 0
  },
  sidebarPalette: {
    width: 320,
    padding: theme.spacing(2),
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    border: '1px solid #e2e8f0',
    height: 'fit-content',
    position: 'sticky',
    top: 20,
    maxHeight: 'calc(100vh - 40px)',
    overflowY: 'auto',
    [theme.breakpoints.down('sm')]: {
      width: '100%',
      position: 'static',
      maxHeight: 'none'
    }
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(2),
    marginBottom: theme.spacing(4)
  },
  optionContainer: {
    border: '1px solid #e2e8f0',
    padding: theme.spacing(2),
    borderRadius: theme.spacing(1),
    marginBottom: theme.spacing(2),
    backgroundColor: '#ffffff'
  },
  btnContainer: {
    display: 'flex',
    justifyContent: 'space-between',
    marginTop: theme.spacing(2)
  },
  questionList: {
    marginTop: theme.spacing(4)
  },
  questionItem: {
    padding: theme.spacing(2),
    border: '1px solid #cbd5e1',
    marginBottom: theme.spacing(2),
    borderRadius: theme.spacing(1.5),
    backgroundColor: '#ffffff'
  },
  paletteGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(5, 1fr)',
    gap: '8px',
    marginTop: theme.spacing(2)
  },
  qBtn: {
    minWidth: 0,
    padding: '6px 0',
    borderRadius: '8px',
    fontWeight: 'bold',
    fontSize: '0.85rem',
    textTransform: 'none',
    position: 'relative'
  },
  pyqBadge: {
    backgroundColor: '#fef3c7',
    color: '#92400e',
    fontWeight: 'bold',
    fontSize: '0.75rem',
    borderRadius: '4px',
    padding: '2px 8px',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    border: '1px solid #fde68a'
  }
});

class PaperSetup extends Component {
  constructor(props) {
    super(props);
    this.state = {
      body: '',
      bodyImage: null,
      option1: ' ',
      optImg1: null,
      option2: '  ',
      optImg2: null,
      option3: '   ',
      optImg3: null,
      option4: '    ',
      optImg4: null,
      answer: ' ',
      questionType: 'SINGLE',
      marks: 4,
      difficulty: 'AUTO',
      isPyq: false,
      pyqTag: '',
      explanation: '',
      explanationImage: null,
      questions: [],
      fileInputKey: Date.now(),
      rulesDialogOpen: false,
      hasShownRules: false,
      targetClassName: props.targetClassName || null,
      targetClassSubjects: [],
      submitting: false,

      // Navigation & Editing state
      selectedQIndex: 0,
      editingQuestionId: null,
      sidebarTab: 0 // 0: All, 1: Physics, 2: Chemistry, 3: Maths/Bio
    };
  }

  componentDidMount() {
    this.fetchTestDetails();
    if (!this.props.hideFinishButton && this.isFixedExam()) {
      this.setState({ rulesDialogOpen: true, hasShownRules: true });
    }
  }

  fetchTestDetails = async () => {
    try {
      const qResponse = await axios.post(apis.BASE + apis.GET_TEST_QUESTIONS_TEACHER, { testid: this.props.testId }, {
        headers: { 'Authorization': `Bearer ${Auth.retriveToken()}` }
      });
      if (qResponse.data.success) {
        const questions = qResponse.data.questions || [];
        const targetClassName = qResponse.data.targetClassName || this.props.targetClassName;
        const targetClassSubjects = qResponse.data.targetClassSubjects || [];
        this.setState({ 
          questions: questions,
          targetClassName: targetClassName,
          targetClassSubjects
        }, () => {
          // Once a fixed exam is full, open the final saved question for review
          // instead of displaying a nonexistent next slot (for example Q76/75).
          const selectedQIndex = Math.min(questions.length, this.getTotalExamQuestionsCount() - 1);
          this.setState({ selectedQIndex }, () => this.loadFormForIndex(selectedQIndex));
          if (!this.props.hideFinishButton && !this.state.hasShownRules && this.isFixedExam(targetClassName)) {
            this.setState({ rulesDialogOpen: true, hasShownRules: true });
          }
        });
      }
    } catch (err) {
      console.log(err);
    }
  }

  isFixedExam = (name = this.state.targetClassName) => ['JEE-Mains', 'NEET', 'JEE-Advanced-Paper-1', 'JEE-Advanced-Paper-2'].includes(name);
  isAdvancedExam = () => (this.state.targetClassName || '').startsWith('JEE-Advanced-');
  handleFinishSetup = () => {
    const requiredQuestions = this.getTotalExamQuestionsCount();
    if (this.isAdvancedExam() && this.state.questions.length !== requiredQuestions) {
      this.props.setAlert({ isAlert: true, type: 'error', title: 'Paper is incomplete', message: `Add all ${requiredQuestions} questions before finishing this JEE Advanced paper.` });
      return;
    }
    if (this.props.onFinish) this.props.onFinish();
  }

  getAdvancedSection = (index) => {
    const p1 = this.state.targetClassName === 'JEE-Advanced-Paper-1';
    const p2 = this.state.targetClassName === 'JEE-Advanced-Paper-2';
    const subjectQuestionIndex = index % (p1 ? 16 : 18);
    if (p1) return subjectQuestionIndex < 4 ? { type: 'SINGLE', marks: 3 } : subjectQuestionIndex < 8 ? { type: 'MULTIPLE', marks: 4 } : subjectQuestionIndex < 12 ? { type: 'NUMERICAL', marks: 4 } : { type: 'SINGLE', marks: 4 };
    if (p2) return subjectQuestionIndex < 4 ? { type: 'SINGLE', marks: 3 } : subjectQuestionIndex < 9 ? { type: 'MULTIPLE', marks: 4 } : subjectQuestionIndex < 14 ? { type: 'NUMERICAL', marks: 4 } : { type: 'NUMERICAL', marks: 2 };
    return null;
  }

  getTotalExamQuestionsCount = () => {
    if (this.state.targetClassName === 'JEE-Mains') return 75;
    if (this.state.targetClassName === 'NEET') return 180;
    if (this.state.targetClassName === 'JEE-Advanced-Paper-1') return 48;
    if (this.state.targetClassName === 'JEE-Advanced-Paper-2') return 54;
    return Math.max(this.state.questions.length + 5, 20);
  }

  getSubjectForIndex = (index) => {
    if (this.isAdvancedExam()) {
      const questionsPerSubject = this.state.targetClassName === 'JEE-Advanced-Paper-1' ? 16 : 18;
      return ['Mathematics', 'Physics', 'Chemistry'][Math.floor(index / questionsPerSubject)] || '';
    }
    if (this.state.targetClassName === 'JEE-Mains') {
      if (index < 25) return 'Physics';
      if (index < 50) return 'Chemistry';
      return 'Mathematics';
    } else if (this.state.targetClassName === 'NEET') {
      if (index < 45) return 'Physics';
      if (index < 90) return 'Chemistry';
      return 'Biology';
    }
    return '';
  }

  getQuestionGroups = () => {
    const { targetClassName } = this.state;
    if (this.isAdvancedExam()) {
      const blockSize = targetClassName === 'JEE-Advanced-Paper-1' ? 16 : 18;
      return ['Mathematics', 'Physics', 'Chemistry'].map((label, subjectIndex) => ({
        label,
        startIndex: subjectIndex * blockSize,
        endIndex: (subjectIndex + 1) * blockSize
      }));
    }
    if (targetClassName === 'JEE-Mains') {
      return [
        { label: 'Physics', startIndex: 0, endIndex: 25 },
        { label: 'Chemistry', startIndex: 25, endIndex: 50 },
        { label: 'Mathematics', startIndex: 50, endIndex: 75 }
      ];
    }
    if (targetClassName === 'NEET') {
      return [
        { label: 'Physics', startIndex: 0, endIndex: 45 },
        { label: 'Chemistry', startIndex: 45, endIndex: 90 },
        { label: 'Biology', startIndex: 90, endIndex: 180 }
      ];
    }
    return [];
  }

  getQuestionSections = () => {
    if (!this.isAdvancedExam()) return [];
    const paper1 = this.state.targetClassName === 'JEE-Advanced-Paper-1';
    const blockSize = paper1 ? 16 : 18;
    const sectionDefinitions = paper1
      ? [
          { label: 'Section 1 · Single choice', start: 0, end: 4 },
          { label: 'Section 2 · Multiple select', start: 4, end: 8 },
          { label: 'Section 3 · Numerical', start: 8, end: 12 },
          { label: 'Section 4 · Single choice', start: 12, end: 16 }
        ]
      : [
          { label: 'Section 1 · Single choice', start: 0, end: 4 },
          { label: 'Section 2 · Multiple select', start: 4, end: 9 },
          { label: 'Section 3 · Numerical', start: 9, end: 14 },
          { label: 'Section 4 · Numerical', start: 14, end: 18 }
        ];
    return [0, 1, 2].flatMap(subjectIndex => sectionDefinitions.map(section => ({
      label: section.label,
      startIndex: subjectIndex * blockSize + section.start,
      endIndex: subjectIndex * blockSize + section.end
    })));
  }

  getExpectedQTypeForIndex = (index) => {
    const advanced = this.getAdvancedSection(index);
    if (advanced) return advanced.type;
    if (this.state.targetClassName === 'JEE-Mains') {
      if ((index >= 20 && index < 25) || (index >= 45 && index < 50) || (index >= 70 && index < 75)) {
        return 'NUMERICAL';
      }
      return 'SINGLE';
    }
    if (this.state.targetClassName === 'NEET') {
      return 'SINGLE';
    }
    return 'SINGLE';
  }

  loadFormForIndex = (index) => {
    const existingQ = this.state.questions[index];
    if (existingQ) {
      // Editing existing question at this slot
      const opts = existingQ.options || [' ', '  ', '   ', '    '];
      this.setState({
        selectedQIndex: index,
        editingQuestionId: existingQ._id,
        body: existingQ.body || '',
        bodyImage: null,
        option1: opts[0] || ' ',
        optImg1: null,
        option2: opts[1] || '  ',
        optImg2: null,
        option3: opts[2] || '   ',
        optImg3: null,
        option4: opts[3] || '    ',
        optImg4: null,
        answer: existingQ.questionType === 'MULTIPLE'
          ? (Array.isArray(existingQ.answer) ? existingQ.answer : (existingQ.answer || '').split(',').map(value => value.trim()).filter(Boolean))
          : (existingQ.answer || ' '),
        questionType: existingQ.questionType || 'SINGLE',
        marks: existingQ.marks || 4,
        isPyq: !!existingQ.isPyq,
        pyqTag: existingQ.pyqTag || '',
        explanation: existingQ.explanation || '',
        explanationImage: null,
        fileInputKey: Date.now()
      });
    } else {
      // New question slot
      const expectedType = this.getExpectedQTypeForIndex(index);
      this.setState({
        selectedQIndex: index,
        editingQuestionId: null,
        body: '',
        bodyImage: null,
        option1: ' ',
        optImg1: null,
        option2: '  ',
        optImg2: null,
        option3: '   ',
        optImg3: null,
        option4: '    ',
        optImg4: null,
        answer: ' ',
        questionType: expectedType,
        marks: this.getAdvancedSection(index)?.marks || ((this.state.targetClassName === 'JEE-Mains' || this.state.targetClassName === 'NEET') ? 4 : 1),
        isPyq: false,
        pyqTag: '',
        explanation: '',
        explanationImage: null,
        fileInputKey: Date.now()
      });
    }
  }

  handleInputChange = (e) => {
    this.setState({ [e.target.name]: e.target.value });
  }

  handleFileChange = (e) => {
    this.setState({ [e.target.name]: e.target.files[0] });
  }

  handlePaste = (e, targetName) => {
    if (e.clipboardData && e.clipboardData.files && e.clipboardData.files.length > 0) {
      const file = e.clipboardData.files[0];
      if (file.type.startsWith('image/')) {
        this.setState({ [targetName]: file });
        e.preventDefault();
      }
    }
  }

  renderImageUpload = (name, label) => {
    return (
      <div 
        onPaste={(e) => this.handlePaste(e, name)}
        style={{
          border: '2px dashed #cbd5e1',
          borderRadius: '6px',
          padding: '10px',
          marginTop: '10px',
          cursor: 'text',
          backgroundColor: '#f8fafc',
          outline: 'none',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
        tabIndex={0}
      >
        <Typography variant="body2" style={{ color: '#475569' }}>
          <strong>{label}</strong>: Choose a file OR click here and press Ctrl+V to paste a screenshot.
        </Typography>
        <input 
          key={this.state.fileInputKey} 
          type="file" 
          name={name} 
          accept="image/*" 
          onChange={this.handleFileChange} 
        />
        {this.state[name] && (
          <div style={{ color: '#166534', fontWeight: 'bold', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#dcfce7', padding: '4px 10px', borderRadius: '4px' }}>
            <span>✓ Image attached: {this.state[name].name || 'Pasted Image'}</span>
            <IconButton size="small" onClick={(e) => { e.stopPropagation(); this.setState({ [name]: null }); }} style={{ color: '#dc2626' }}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </div>
        )}
      </div>
    );
  }

  handleSaveQuestion = async (e) => {
    e.preventDefault();
    if (!this.state.editingQuestionId && this.isFixedExam() && this.state.questions.length >= this.getTotalExamQuestionsCount()) {
      this.props.setAlert({ isAlert: true, type: 'error', title: 'Paper is full', message: `This exam already has all ${this.getTotalExamQuestionsCount()} questions.` });
      return;
    }
    if (this.isAdvancedExam() && !this.state.editingQuestionId && this.state.selectedQIndex !== this.state.questions.length) {
      this.props.setAlert({ isAlert: true, type: 'error', title: 'Add questions in order', message: `Add Question ${this.state.questions.length + 1} before adding another section question.` });
      return;
    }
    if (!this.state.body && !this.state.bodyImage) {
      this.props.setAlert({ isAlert: true, type: 'error', title: 'Error', message: 'Question body or image is required' });
      return;
    }

    if (this.state.questionType !== 'NUMERICAL') {
      const opts = [this.state.option1, this.state.option2, this.state.option3, this.state.option4].filter(x => x && x.trim() !== '');
      if (new Set(opts).size !== opts.length) {
        this.props.setAlert({ isAlert: true, type: 'error', title: 'Error', message: 'All text options must be unique.' });
        return;
      }
    }

    let answerMissing = false;
    if (this.state.questionType === 'NUMERICAL') {
      answerMissing = !this.state.answer && this.state.answer !== 0;
    } else if (this.state.questionType === 'MULTIPLE') {
      answerMissing = !Array.isArray(this.state.answer) || this.state.answer.length === 0;
    } else {
      answerMissing = !this.state.answer;
      if (typeof this.state.answer === 'string' && this.state.answer.trim() === '') {
        const matchesOpt1 = this.state.answer === this.state.option1 && !!this.state.optImg1;
        const matchesOpt2 = this.state.answer === this.state.option2 && !!this.state.optImg2;
        const matchesOpt3 = this.state.answer === this.state.option3 && !!this.state.optImg3;
        const matchesOpt4 = this.state.answer === this.state.option4 && !!this.state.optImg4;
        
        if (!matchesOpt1 && !matchesOpt2 && !matchesOpt3 && !matchesOpt4) {
          answerMissing = true;
        }
      }
    }

    if (answerMissing) {
      this.props.setAlert({ isAlert: true, type: 'error', title: 'Error', message: 'Please select or provide a correct answer.' });
      return;
    }
    if (this.isAdvancedExam() && !this.getSubjectForIndex(this.state.selectedQIndex)) {
      this.props.setAlert({ isAlert: true, type: 'error', title: 'Question subject unavailable', message: 'The subject is assigned by the question number for JEE Advanced.' });
      return;
    }

    const formData = new FormData();
    formData.append('testId', this.props.testId);
    if (this.props.targetSubject) {
      formData.append('targetSubject', this.props.targetSubject);
    }
    const currentSubjectName = this.getSubjectForIndex(this.state.selectedQIndex);
    if (currentSubjectName) {
      formData.append('subjectName', currentSubjectName);
      formData.append('questionIndex', this.state.selectedQIndex);
    }
    if (this.isAdvancedExam()) formData.append('questionIndex', this.state.selectedQIndex);
    formData.append('body', this.state.body);
    formData.append('option1', this.state.option1);
    formData.append('option2', this.state.option2);
    formData.append('option3', this.state.option3);
    formData.append('option4', this.state.option4);
    formData.append('answer', this.state.answer);
    formData.append('questionType', this.state.questionType);
    formData.append('marks', this.state.marks);
    formData.append('difficulty', 'MEDIUM');
    formData.append('isPyq', this.state.isPyq);
    formData.append('pyqTag', this.state.pyqTag || '');
    formData.append('explanation', this.state.explanation);
    
    if (this.state.bodyImage) formData.append('bodyImage', this.state.bodyImage);
    if (this.state.explanationImage) formData.append('explanationImage', this.state.explanationImage);
    if (this.state.optImg1) formData.append('optImg1', this.state.optImg1);
    if (this.state.optImg2) formData.append('optImg2', this.state.optImg2);
    if (this.state.optImg3) formData.append('optImg3', this.state.optImg3);
    if (this.state.optImg4) formData.append('optImg4', this.state.optImg4);

    this.setState({ submitting: true });

    try {
      let endpoint = '/api/v1/user/addExamQuestion';
      if (this.state.editingQuestionId) {
        endpoint = '/api/v1/user/editExamQuestion';
        formData.append('questionId', this.state.editingQuestionId);
      }

      const response = await axios.post(apis.BASE + endpoint, formData, {
        headers: { 'Authorization': `Bearer ${Auth.retriveToken()}` }
      });

      if (response.data.success) {
        const msg = this.state.editingQuestionId ? 'Question updated successfully' : 'Question added successfully';
        this.props.setAlert({ isAlert: true, type: 'success', title: 'Success', message: msg });
        
        this.setState({ submitting: false }, () => {
          this.fetchTestDetails();
        });
      } else {
        this.setState({ submitting: false });
        this.props.setAlert({ isAlert: true, type: 'error', title: 'Error', message: response.data.message });
      }
    } catch (err) {
      this.setState({ submitting: false });
      console.log("Error in save request:", err);
      let errMsg = err.message;
      if (err.response && err.response.data && err.response.data.message) {
        errMsg = err.response.data.message;
      }
      this.props.setAlert({ isAlert: true, type: 'error', title: 'Error', message: 'Failed: ' + errMsg });
    }
  }

  filterQuestionIndexesForSidebar = (total) => {
    const { sidebarTab, targetClassName } = this.state;
    const indexes = [];
    for (let i = 0; i < total; i++) {
      if (sidebarTab === 0) {
        indexes.push(i);
      } else if (targetClassName === 'JEE-Mains') {
        if (sidebarTab === 1 && i < 25) indexes.push(i);
        if (sidebarTab === 2 && i >= 25 && i < 50) indexes.push(i);
        if (sidebarTab === 3 && i >= 50 && i < 75) indexes.push(i);
      } else if (targetClassName === 'NEET') {
        if (sidebarTab === 1 && i < 45) indexes.push(i);
        if (sidebarTab === 2 && i >= 45 && i < 90) indexes.push(i);
        if (sidebarTab === 3 && i >= 90 && i < 180) indexes.push(i);
      } else {
        indexes.push(i);
      }
    }
    return indexes;
  }

  renderSidebarPalette = () => {
    const { classes } = this.props;
    const { targetClassName, sidebarTab, questions, selectedQIndex } = this.state;
    const totalCount = this.getTotalExamQuestionsCount();
    const filteredIndexes = this.filterQuestionIndexesForSidebar(totalCount);
    const pyqCount = questions.filter(q => q.isPyq).length;
    const questionGroups = this.getQuestionGroups();
    const questionSections = this.getQuestionSections();

    return (
      <Paper className={classes.sidebarPalette} elevation={0}>
        <Typography variant="h6" style={{ fontWeight: 'bold', color: '#1e293b', fontSize: '1rem' }}>
          Question Navigator
        </Typography>
        <Typography variant="caption" style={{ color: '#64748b', display: 'block', marginBottom: '8px' }}>
          Progress: {questions.length} / {totalCount} Questions Added &nbsp;|&nbsp; 🏷️ {pyqCount} PYQs
        </Typography>

        {(targetClassName === 'JEE-Mains' || targetClassName === 'NEET') && (
          <Tabs
            value={sidebarTab}
            onChange={(e, val) => this.setState({ sidebarTab: val })}
            indicatorColor="primary"
            textColor="primary"
            variant="scrollable"
            scrollButtons="auto"
            style={{ marginBottom: '12px', borderBottom: '1px solid #e2e8f0', minHeight: '36px' }}
          >
            <Tab label="All" style={{ minWidth: 60, minHeight: 36, fontSize: '0.75rem', fontWeight: 'bold' }} />
            <Tab label="Physics" style={{ minWidth: 70, minHeight: 36, fontSize: '0.75rem', fontWeight: 'bold' }} />
            <Tab label="Chemistry" style={{ minWidth: 75, minHeight: 36, fontSize: '0.75rem', fontWeight: 'bold' }} />
            <Tab label={targetClassName === 'JEE-Mains' ? 'Maths' : 'Biology'} style={{ minWidth: 70, minHeight: 36, fontSize: '0.75rem', fontWeight: 'bold' }} />
          </Tabs>
        )}

        <div className={classes.paletteGrid}>
          {filteredIndexes.map((idx) => {
            const questionGroup = questionGroups.find(group => idx >= group.startIndex && idx < group.endIndex);
            const firstVisibleInGroup = questionGroup && filteredIndexes.find(groupIndex => groupIndex >= questionGroup.startIndex && groupIndex < questionGroup.endIndex) === idx;
            const questionSection = questionSections.find(section => idx >= section.startIndex && idx < section.endIndex);
            const firstVisibleInSection = questionSection && filteredIndexes.find(sectionIndex => sectionIndex >= questionSection.startIndex && sectionIndex < questionSection.endIndex) === idx;
            const hasQ = !!questions[idx];
            const isPyq = hasQ && !!questions[idx].isPyq;
            const isSelected = idx === selectedQIndex;

            let bgColor = '#ffffff';
            let textColor = '#475569';
            let borderColor = '#cbd5e1';

            if (hasQ) {
              bgColor = '#dcfce7';
              textColor = '#14532d';
              borderColor = '#86efac';
            }

            if (isSelected) {
              borderColor = '#2563eb';
              bgColor = hasQ ? '#bbf7d0' : '#e0f2fe';
              textColor = '#1e40af';
            }

            return (
              <React.Fragment key={idx}>
                {questionGroup && firstVisibleInGroup && (
                  <div style={{ gridColumn: '1 / -1', padding: '8px 10px', marginTop: idx === 0 ? 0 : 6, borderTop: idx === 0 ? 'none' : '2px solid #cbd5e1', color: '#1e3a8a', fontSize: '0.78rem', fontWeight: 800 }}>
                    {questionGroup.label} <span style={{ color: '#64748b', fontWeight: 600 }}>· Questions {questionGroup.startIndex + 1}–{questionGroup.endIndex}</span>
                  </div>
                )}
                {questionSection && firstVisibleInSection && (
                  <div style={{ gridColumn: '1 / -1', padding: '5px 10px', marginTop: 2, borderBottom: '1px solid #dbe3ee', color: '#475569', fontSize: '0.7rem', fontWeight: 700 }}>
                    {questionSection.label} <span style={{ color: '#64748b', fontWeight: 600 }}>· Q{questionSection.startIndex + 1}–{questionSection.endIndex}</span>
                  </div>
                )}
                <Tooltip title={`Q${idx + 1}: ${hasQ ? (questions[idx].body.slice(0, 30) + '...') : 'Empty Slot'}`} placement="top">
                  <Button
                    className={classes.qBtn}
                    onClick={() => this.loadFormForIndex(idx)}
                    style={{
                      backgroundColor: bgColor,
                      color: textColor,
                      border: `2px solid ${borderColor}`,
                      boxShadow: isSelected ? '0 0 0 2px #3b82f6' : 'none'
                    }}
                  >
                    Q{idx + 1}
                    {isPyq && <span style={{ position: 'absolute', top: -2, right: 2, fontSize: '10px' }}>🏷️</span>}
                  </Button>
                </Tooltip>
              </React.Fragment>
            );
          })}
        </div>

        <div style={{ marginTop: '16px', paddingTop: '12px', borderTop: '1px solid #e2e8f0', fontSize: '0.75rem', color: '#64748b', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: '#dcfce7', border: '1px solid #86efac', display: 'inline-block' }}></span>
            <span>Green = Added Question</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: '#ffffff', border: '1px solid #cbd5e1', display: 'inline-block' }}></span>
            <span>White = Empty Slot</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>🏷️ = Tagged as Previous Year Question (PYQ)</span>
          </div>
        </div>
      </Paper>
    );
  }

  render() {
    const { classes } = this.props;
    const { selectedQIndex, editingQuestionId, targetClassName, questions } = this.state;
    const currentSubjectName = this.getSubjectForIndex(selectedQIndex);

    return (
      <Paper className={classes.root}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <Typography variant="h5" style={{ fontWeight: 'bold', color: '#0f172a' }}>Paper Setup</Typography>
            <Typography variant="subtitle2" style={{ color: '#64748b' }}>
              Add and configure questions specifically for this exam.
            </Typography>
          </div>
          {this.isFixedExam(targetClassName) && (
            <Button variant="outlined" color="primary" onClick={() => this.setState({ rulesDialogOpen: true })}>
              View Pattern & Rules
            </Button>
          )}
        </div>

        {/* Rules Dialog */}
        <Dialog open={this.state.rulesDialogOpen} onClose={() => this.setState({ rulesDialogOpen: false })} maxWidth="md" fullWidth>
          <DialogTitle style={{ backgroundColor: '#1e293b', color: '#fff' }}>
            Exam Structure & Rules: {targetClassName || 'Standard Exam'}
          </DialogTitle>
          <DialogContent dividers style={{ padding: '24px', backgroundColor: '#f8fafc' }}>
            <div style={{ backgroundColor: '#e0f2fe', borderLeft: '4px solid #0284c7', padding: '12px 16px', borderRadius: '4px', marginBottom: '20px' }}>
              <Typography variant="subtitle2" style={{ color: '#0369a1', fontWeight: 'bold' }}>
                Teacher Setup Guidance:
              </Typography>
              <Typography variant="body2" style={{ color: '#0c4a6e' }}>
                You are adding questions for <strong>{targetClassName}</strong>. Question type, section position and positive marks are preset by question number. Enter the official answer key and keep question order aligned with the section list below.
              </Typography>
            </div>

            {targetClassName === 'JEE-Advanced-Paper-1' || targetClassName === 'JEE-Advanced-Paper-2' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <Typography variant="h6" style={{ color: '#0f172a', fontWeight: 'bold' }}>
                  {targetClassName === 'JEE-Advanced-Paper-1' ? 'JEE Advanced Paper 1 · 48 Questions · 180 Marks' : 'JEE Advanced Paper 2 · 54 Questions · 180 Marks'}
                </Typography>

                <div style={{ background: '#fff', border: '1px solid #cbd5e1', borderRadius: 8, padding: 14 }}>
                  <Typography variant="subtitle2" style={{ fontWeight: 'bold', color: '#1e3a8a', marginBottom: 4 }}>
                    1. Subject Order &amp; Locked Question Slots
                  </Typography>
                  <Typography variant="body2" style={{ color: '#334155' }}>
                    Questions are strictly grouped by subject: <strong>Mathematics ({targetClassName.endsWith('1') ? 'Q1–16' : 'Q1–18'})</strong>, <strong>Physics ({targetClassName.endsWith('1') ? 'Q17–32' : 'Q19–36'})</strong>, and <strong>Chemistry ({targetClassName.endsWith('1') ? 'Q33–48' : 'Q37–54'})</strong>. Each subject carries <strong>60 marks</strong> and repeats the exact 4-section pattern below. Selecting any slot in the right palette automatically locks its Subject, Question Type, and Marks—you only add the question content, options (for choice questions), and official answer key.
                  </Typography>
                </div>

                <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 14 }}>
                  <Typography variant="subtitle2" style={{ fontWeight: 'bold', color: '#0f172a', marginBottom: 4 }}>
                    2. Within each subject · Section 1 · Q1–4 · Single Choice (+3 / −1 / 0)
                  </Typography>
                  <Typography variant="body2" style={{ color: '#334155' }}>
                    <strong>Marking:</strong> +3 for correct option, −1 for wrong option, 0 if left unanswered.<br />
                    <strong>Teacher Setup:</strong> Enter 4 options (text and/or images) and choose the 1 correct option in the Answer Key dropdown.
                  </Typography>
                </div>

                <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 14 }}>
                  <Typography variant="subtitle2" style={{ fontWeight: 'bold', color: '#0f172a', marginBottom: 4 }}>
                    3. Within each subject · Section 2 · {targetClassName.endsWith('1') ? 'Q5–8' : 'Q5–9'} · Multiple Select (+4 / +3 / +2 / +1 / −1 / 0)
                  </Typography>
                  <Typography variant="body2" style={{ color: '#334155' }}>
                    <strong>Teacher Setup:</strong> Enter all 4 options and tick <strong>all</strong> correct options in the multi-select Answer Key dropdown.<br />
                    <strong>Marking Rules:</strong><br />
                    • <strong>+4</strong>: All correct options selected and zero wrong options.<br />
                    • <strong>+3</strong>: All 4 options are correct in the key, and the student selects any 3.<br />
                    • <strong>+2</strong>: At least 3 options are correct in the key, and the student selects 2 correct options (no wrong options).<br />
                    • <strong>+1</strong>: At least 2 options are correct in the key, and the student selects 1 correct option (no wrong options).<br />
                    • <strong>0</strong>: Unanswered (no option selected).<br />
                    • <strong>−1</strong>: Any other attempted combination (selecting even 1 wrong option results in −1).
                  </Typography>
                </div>

                <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: 8, padding: 14 }}>
                  <Typography variant="subtitle2" style={{ fontWeight: 'bold', color: '#166534', marginBottom: 4 }}>
                    4. How Numerical Value Questions Work ({targetClassName.endsWith('1') ? 'Section 3 · Q9–12 · +4 / 0' : 'Section 3 (Q10–14 · +4 / 0) & Section 4 (Q15–18 · +2 / 0)'})
                  </Typography>
                  <Typography variant="body2" style={{ color: '#14532d' }}>
                    • <strong>Teacher Answer Key Entry:</strong> Enter a single numeric value (integer, negative, or decimal—for example <code>5</code>, <code>-12.5</code>, or <code>3.14</code>). Do <strong>not</strong> write units, commas, fractions, or words.<br />
                    • <strong>Student Input Interface:</strong> Direct keyboard typing is disabled during the exam; students enter digits (<code>0–9</code>), minus sign (<code>-</code>), and decimal point (<code>.</code>) via the <strong>on-screen numeric keypad</strong> (with <code>Del</code> and <code>Clear</code> buttons).<br />
                    • <strong>Auto-Evaluation Logic (2 Decimal Places):</strong> Both the student&apos;s response and your answer key are parsed as numbers and compared rounded to <strong>2 decimal places</strong> (e.g., <code>3</code>, <code>3.0</code>, and <code>3.00</code> all match <code>3</code>; <code>2.456</code> rounds to <code>2.46</code>).<br />
                    • <strong>Marking:</strong> {targetClassName.endsWith('1') ? 'Section 3 awards +4 if exact to 2 decimal places, and 0 otherwise (no negative marking; blank is unanswered).' : 'Section 3 (Q10–14) awards +4 and Section 4 (Q15–18, two shared-stem pairs) awards +2 if exact to 2 decimal places, and 0 otherwise (no negative marking; blank is unanswered).'}
                  </Typography>
                </div>

                {targetClassName.endsWith('1') ? (
                  <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 14 }}>
                    <Typography variant="subtitle2" style={{ fontWeight: 'bold', color: '#0f172a', marginBottom: 4 }}>
                      5. Within each subject · Section 4 · Q13–16 · Match-List Single Choice (+4 / −1 / 0)
                    </Typography>
                    <Typography variant="body2" style={{ color: '#334155' }}>
                      <strong>Marking:</strong> +4 for correct match combination, −1 for wrong option, 0 if unanswered.<br />
                      <strong>Teacher Setup:</strong> Present the List I / List II table in the question text or image, enter the 4 match combinations as Option 1–4 (e.g. <code>P-2, Q-1, R-4, S-3</code>), and select the 1 correct combination.
                    </Typography>
                  </div>
                ) : (
                  <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 14 }}>
                    <Typography variant="subtitle2" style={{ fontWeight: 'bold', color: '#0f172a', marginBottom: 4 }}>
                      5. Within each subject · Section 4 · Q15–18 · Shared-Stem Numerical Pairs (+2 / 0)
                    </Typography>
                    <Typography variant="body2" style={{ color: '#334155' }}>
                      <strong>Structure:</strong> Two shared-stem (paragraph/passage) pairs per subject: Q15–16 share one stem, and Q17–18 share a second stem. Include the stem in both questions (or upload the stem image on each) so students can see it on every screen.<br />
                      <strong>Marking:</strong> +2 for correct answer (evaluated to 2 decimal places), 0 if incorrect or unanswered (no negative marking).
                    </Typography>
                  </div>
                )}
              </div>
            ) : targetClassName === 'JEE-Mains' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <Typography variant="h6" style={{ color: '#0f172a', fontWeight: 'bold' }}>JEE-Mains Pattern (75 Questions · 300 Marks)</Typography>
                <div style={{ backgroundColor: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '12px 16px' }}>
                  <Typography variant="subtitle2" style={{ color: '#1e3a8a', fontWeight: 'bold', marginBottom: 4 }}>Subject &amp; Question Distribution</Typography>
                  <Typography variant="body2" style={{ color: '#334155' }}>• <strong>Physics (Q1–25):</strong> Q1–20 Single Choice (+4 / −1) · Q21–25 Numerical (+4 / −1)</Typography>
                  <Typography variant="body2" style={{ color: '#334155' }}>• <strong>Chemistry (Q26–50):</strong> Q26–45 Single Choice (+4 / −1) · Q46–50 Numerical (+4 / −1)</Typography>
                  <Typography variant="body2" style={{ color: '#334155' }}>• <strong>Mathematics (Q51–75):</strong> Q51–70 Single Choice (+4 / −1) · Q71–75 Numerical (+4 / −1)</Typography>
                </div>
                <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px', padding: '12px 16px' }}>
                  <Typography variant="subtitle2" style={{ color: '#166534', fontWeight: 'bold', marginBottom: 4 }}>How Numerical Answers Work (Q21–25, Q46–50, Q71–75)</Typography>
                  <Typography variant="body2" style={{ color: '#14532d' }}>
                    • <strong>Teacher Entry:</strong> Enter only a numeric value (integer, negative, or decimal—no units or text).<br />
                    • <strong>Student Keypad &amp; Grading:</strong> Students answer using the on-screen numeric keypad (<code>0–9</code>, <code>-</code>, <code>.</code>, <code>Del</code>, <code>Clear</code>). Values are compared rounded to <strong>2 decimal places</strong> (e.g. <code>5</code> matches <code>5.00</code>).<br />
                    • <strong>Marking:</strong> +4 for correct, −1 for wrong numeric attempt, 0 if left blank.
                  </Typography>
                </div>
              </div>
            ) : targetClassName === 'NEET' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <Typography variant="h6" style={{ color: '#0f172a', fontWeight: 'bold' }}>NEET Pattern (180 Questions Total)</Typography>
                <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px 16px' }}>
                  <Typography variant="subtitle2" style={{ color: '#2563eb', fontWeight: 'bold' }}>Physics (Q 1 - 45)</Typography>
                  <Typography variant="body2" style={{ color: '#475569' }}>• 45 Single Choice Questions (+4 / -1)</Typography>
                </div>
                <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px 16px' }}>
                  <Typography variant="subtitle2" style={{ color: '#059669', fontWeight: 'bold' }}>Chemistry (Q 46 - 90)</Typography>
                  <Typography variant="body2" style={{ color: '#475569' }}>• 45 Single Choice Questions (+4 / -1)</Typography>
                </div>
                <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px 16px' }}>
                  <Typography variant="subtitle2" style={{ color: '#d97706', fontWeight: 'bold' }}>Biology (Q 91 - 180)</Typography>
                  <Typography variant="body2" style={{ color: '#475569' }}>• 90 Single Choice Questions (+4 / -1)</Typography>
                </div>
              </div>
            ) : (
              <Typography variant="body1">
                Standard test setup mode. Configure question text, options, and marks manually.
              </Typography>
            )}
          </DialogContent>
          <DialogActions style={{ padding: '16px 24px', backgroundColor: '#f1f5f9' }}>
            <Button onClick={() => this.setState({ rulesDialogOpen: false })} color="primary" variant="contained">
              Got it, Start Setup
            </Button>
          </DialogActions>
        </Dialog>

        {/* Layout with Form & Sidebar */}
        <div className={classes.layoutContainer}>
          <div className={classes.mainFormArea}>
            <form onSubmit={this.handleSaveQuestion} className={classes.form}>
              <div className={classes.optionContainer}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <Typography variant="h6" style={{ fontWeight: 'bold', color: '#1e293b' }}>
                    Question {selectedQIndex + 1} {editingQuestionId ? '(Editing Existing)' : '(New Slot)'}
                  </Typography>
                  {currentSubjectName && (
                    <Chip 
                      label={`Subject: ${currentSubjectName}`} 
                      color="primary" 
                      variant="outlined"
                      style={{ fontWeight: 'bold' }}
                    />
                  )}
                </div>
                <TextField fullWidth multiline rows={3} label="Question Text" name="body" value={this.state.body} onChange={this.handleInputChange} margin="normal" variant="outlined" placeholder="Type the question content..." />
                {this.isAdvancedExam() && <FormControl variant="outlined" fullWidth required style={{ marginTop: 8 }}><InputLabel>Question Subject (Locked)</InputLabel><Select value={currentSubjectName} label="Question Subject (Locked)" disabled><MenuItem value="Mathematics">Mathematics</MenuItem><MenuItem value="Physics">Physics</MenuItem><MenuItem value="Chemistry">Chemistry</MenuItem></Select></FormControl>}
                {this.renderImageUpload('bodyImage', 'Question Image')}
              </div>
              
              {/* Question Type & PYQ Tag Box */}
              <div className={classes.optionContainer} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <FormControl variant="outlined" style={{ flex: 1, minWidth: 200 }}>
                    <InputLabel>Question Type</InputLabel>
                    <Select 
                      name="questionType" 
                      value={this.state.questionType} 
                      onChange={(e) => this.setState({ questionType: e.target.value, answer: e.target.value === 'MULTIPLE' ? [] : '' })} 
                      label="Question Type"
                      disabled={this.isFixedExam(targetClassName)}
                    >
                      <MenuItem value="SINGLE">Single Choice</MenuItem>
                      <MenuItem value="MULTIPLE">Multiple Choice</MenuItem>
                      <MenuItem value="NUMERICAL">Numerical Value</MenuItem>
                    </Select>
                  </FormControl>

                  <TextField 
                    label="Marks" 
                    name="marks" 
                    type="number" 
                    value={this.state.marks} 
                    onChange={this.handleInputChange} 
                    variant="outlined" 
                    style={{ width: 120 }}
                    disabled={this.isFixedExam(targetClassName)}
                  />
                </div>

                {/* PYQ Tagging */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap', paddingTop: '8px', borderTop: '1px solid #f1f5f9' }}>
                  <FormControlLabel
                    control={
                      <Checkbox 
                        checked={this.state.isPyq} 
                        onChange={(e) => this.setState({ isPyq: e.target.checked })} 
                        color="primary" 
                      />
                    }
                    label={<span style={{ fontWeight: 'bold', color: '#1e293b' }}>🏷️ Is Previous Year Question (PYQ)?</span>}
                  />

                  {this.state.isPyq && (
                    <TextField 
                      label="PYQ Tag / Exam Year" 
                      name="pyqTag" 
                      value={this.state.pyqTag} 
                      onChange={this.handleInputChange} 
                      variant="outlined" 
                      size="small"
                      placeholder="e.g. JEE Main 2023, NEET 2022" 
                      style={{ flex: 1, minWidth: 200 }}
                    />
                  )}
                </div>
              </div>

              {/* Options Section */}
              {this.state.questionType !== 'NUMERICAL' && [1, 2, 3, 4].map(num => (
                <div key={num} className={classes.optionContainer}>
                  <Typography variant="subtitle2" style={{ fontWeight: 'bold', color: '#334155' }}>Option {num}</Typography>
                  <TextField fullWidth label={`Option ${num} Text`} name={`option${num}`} value={this.state[`option${num}`]} onChange={this.handleInputChange} margin="normal" variant="outlined" />
                  {this.renderImageUpload(`optImg${num}`, `Option ${num} Image`)}
                </div>
              ))}

              {/* Correct Answer Section */}
              {this.state.questionType === 'NUMERICAL' ? (
                <TextField
                  label="Correct Answer (Numeric)"
                  name="answer"
                  type="number"
                  value={this.state.answer}
                  onChange={this.handleInputChange}
                  margin="normal"
                  variant="outlined"
                  inputProps={{ step: "any" }}
                  helperText="Enter a single number only (integer, negative, or decimal, e.g. 5, -12.5, 3.14). Do not include units. Compared to 2 decimal places."
                  fullWidth
                />
              ) : this.state.questionType === 'MULTIPLE' ? (
                <FormControl variant="outlined" margin="normal" fullWidth>
                  <InputLabel>Correct Answer</InputLabel>
                  <Select multiple name="answer" value={Array.isArray(this.state.answer) ? this.state.answer : []} onChange={this.handleInputChange} renderValue={(selected) => selected.join(', ')} label="Correct Answer">
                    {[1, 2, 3, 4].map(num => (
                      <MenuItem key={num} value={this.state[`option${num}`]}>
                        <Checkbox checked={Array.isArray(this.state.answer) && this.state.answer.indexOf(this.state[`option${num}`]) > -1} />
                        <ListItemText primary={`Option ${num}`} />
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              ) : (
                <FormControl variant="outlined" margin="normal" fullWidth>
                  <InputLabel>Correct Answer</InputLabel>
                  <Select name="answer" value={this.state.answer} onChange={this.handleInputChange} label="Correct Answer">
                    <MenuItem value={this.state.option1}>Option 1</MenuItem>
                    <MenuItem value={this.state.option2}>Option 2</MenuItem>
                    <MenuItem value={this.state.option3}>Option 3</MenuItem>
                    <MenuItem value={this.state.option4}>Option 4</MenuItem>
                  </Select>
                </FormControl>
              )}
              
              {/* Explanation Section */}
              <TextField 
                label="Explanation (Optional)" 
                name="explanation" 
                value={this.state.explanation} 
                onChange={this.handleInputChange} 
                margin="normal" 
                variant="outlined" 
                multiline 
                rows={3} 
                fullWidth
                placeholder="Explain why the answer is correct..."
              />
              {this.renderImageUpload('explanationImage', 'Explanation Image')}

              {/* Submit Controls */}
              <div className={classes.btnContainer}>
                <Button variant="contained" color="primary" type="submit" disabled={this.state.submitting} style={{ minWidth: '180px', fontWeight: 'bold' }}>
                  {this.state.submitting ? (
                    <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <CircularProgress size={20} color="inherit" />
                      Saving...
                    </span>
                  ) : editingQuestionId ? 'Update Question' : 'Save Question'}
                </Button>
                
                {!this.props.hideFinishButton && (
                  <Button
                    variant="outlined"
                    color="secondary"
                    onClick={this.handleFinishSetup}
                    style={{ fontWeight: 'bold' }}
                  >
                    FINISH SETUP
                  </Button>
                )}
              </div>
            </form>

            {/* Added Questions List */}
            <div className={classes.questionList}>
              <Typography variant="h6" style={{ fontWeight: 'bold', color: '#0f172a', marginBottom: '16px' }}>
                Added Questions ({questions.length})
              </Typography>

              {questions.map((q, i) => (
                <div key={q._id} className={classes.questionItem}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <Typography variant="subtitle1" style={{ fontWeight: 'bold', color: '#1e293b' }}>
                        Q{i+1}: <MathText text={q.body} />
                      </Typography>
                      {q.isPyq && (
                        <span className={classes.pyqBadge}>
                          🏷️ PYQ {q.pyqTag ? `: ${q.pyqTag}` : ''}
                        </span>
                      )}
                    </div>
                    <Button 
                      size="small" 
                      variant="outlined" 
                      color="primary"
                      startIcon={<EditIcon />}
                      onClick={() => this.loadFormForIndex(i)}
                    >
                      Edit
                    </Button>
                  </div>
                  
                  {q.bodyImage && (
                    <img src={q.bodyImage.startsWith('http') ? q.bodyImage : apis.BASE + q.bodyImage} alt="question" style={{ maxHeight: '150px', display: 'block', margin: '10px 0', borderRadius: '4px' }} />
                  )}
                  
                  {q.questionType !== 'NUMERICAL' && q.options && q.options.map((opt, optIdx) => {
                    const optImg = q.optionImages && q.optionImages[optIdx] ? q.optionImages[optIdx] : null;
                    if (!opt.trim() && !optImg) return null;
                    
                    let isCorrect = false;
                    if (q.questionType === 'MULTIPLE') {
                      let ansArr = typeof q.answer === 'string' ? q.answer.split(',') : (Array.isArray(q.answer) ? q.answer : []);
                      isCorrect = ansArr.includes(opt);
                    } else {
                      isCorrect = q.answer === opt;
                    }

                    return (
                      <div key={optIdx} style={{ display: 'flex', alignItems: 'center', margin: '5px 0', padding: '6px 12px', backgroundColor: isCorrect ? '#dcfce7' : '#f8fafc', borderRadius: '6px', border: isCorrect ? '1px solid #86efac' : '1px solid #f1f5f9' }}>
                        <Typography variant="body2" style={{ marginRight: '10px', fontWeight: 'bold', color: isCorrect ? '#166534' : '#475569' }}>
                          {String.fromCharCode(65 + optIdx)}.
                        </Typography>
                        {opt.trim() !== '' && <Typography variant="body2"><MathText text={opt} /></Typography>}
                        {optImg && (
                          <img src={optImg.startsWith('http') ? optImg : apis.BASE + optImg} alt="option" style={{ maxHeight: '50px', marginLeft: '10px', borderRadius: '4px' }} />
                        )}
                      </div>
                    );
                  })}
                  
                  <div style={{ marginTop: '10px', padding: '10px', backgroundColor: '#f1f5f9', borderRadius: '6px', borderLeft: '4px solid #2563eb' }}>
                    <Typography variant="body2" style={{ fontWeight: 'bold', color: '#1e40af' }}>
                      Correct Answer: <MathText text={String(q.answer)} />
                    </Typography>
                    {q.explanation && (
                      <Typography variant="body2" style={{ marginTop: '5px', color: '#334155' }}>
                        <strong>Explanation:</strong> <MathText text={q.explanation} />
                      </Typography>
                    )}
                    {q.explanationImage && q.explanationImage !== 'undefined' && q.explanationImage !== 'null' && String(q.explanationImage).trim() !== '' && (
                      <img src={String(q.explanationImage).startsWith('http') ? q.explanationImage : apis.BASE + q.explanationImage} alt="explanation" style={{ maxHeight: '100px', display: 'block', marginTop: '10px', borderRadius: '4px' }} />
                    )}
                    <Typography variant="body2" color="textSecondary" style={{ marginTop: '8px', fontSize: '0.8rem' }}>
                      Marks: {q.marks} &nbsp;|&nbsp; Type: {q.questionType}
                    </Typography>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Question Navigator Sidebar */}
          {this.renderSidebarPalette()}
        </div>
      </Paper>
    );
  }
}

export default connect(null, { setAlert })(withStyles(useStyles)(PaperSetup));
