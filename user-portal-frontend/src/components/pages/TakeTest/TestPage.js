import {
  Button, withStyles, Avatar, Box, Typography, Dialog, DialogTitle, DialogContent, DialogActions,
  Drawer, IconButton
} from "@material-ui/core";
import AppsIcon from "@material-ui/icons/Apps";
import CloseIcon from "@material-ui/icons/Close";
import ChevronLeftIcon from "@material-ui/icons/ChevronLeft";
import ChevronRightIcon from "@material-ui/icons/ChevronRight";
import React from "react";
import { connect } from "react-redux";
import { Navigate } from "react-router-dom";
import Timer from "../../molecues/TestView/Timer";
import QuestionList from "../../molecues/TestView/QuestionList";
import TestQuestion from "../../molecues/TestView/TestQuestion";
import AlertBox from '../../atoms/Alertbox/AlertBox';
import MathText from '../../atoms/MathText/MathText';
import { endTestAction, saveAnswerAction, selectedOptionAction } from "../../../redux/actions/takeTestAction";
import { setAlert } from "../../../redux/actions/alertAction";

const useStyles = (theme) => ({
  root: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    '@supports (height: 100dvh)': {
      height: '100dvh',
    },
    overflow: 'hidden',
    background: 'radial-gradient(circle at 8% 0%, rgba(125,211,252,.32), transparent 34%), radial-gradient(circle at 95% 8%, rgba(196,181,253,.30), transparent 36%), linear-gradient(140deg, #e9f5ff 0%, #f5f3ff 48%, #f4fbff 100%)',
  },
  topBar: {
    background: 'linear-gradient(115deg, rgba(30,64,175,.82), rgba(67,56,202,.78))',
    backdropFilter: 'blur(18px)',
    WebkitBackdropFilter: 'blur(18px)',
    borderBottom: '1px solid rgba(255,255,255,.28)',
    minHeight: '44px',
    padding: '0 14px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    color: 'white',
    flexShrink: 0,
    gap: '8px',
    [theme.breakpoints.down('xs')]: {
      minHeight: '42px',
      padding: '0 8px',
    }
  },
  topBarTitle: {
    fontWeight: 700,
    fontSize: '15px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    minWidth: 0,
    flex: 1,
    [theme.breakpoints.down('xs')]: {
      fontSize: '13.5px',
    }
  },
  topBarActions: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    flexShrink: 0,
  },
  topBarBtn: {
    color: 'white',
    textTransform: 'none',
    fontSize: '13px',
    padding: '4px 8px',
    minWidth: 'auto',
    [theme.breakpoints.down('xs')]: {
      fontSize: '12px',
      padding: '3px 6px',
    }
  },
  mobileTopSubmitBtn: {
    display: 'none',
    backgroundColor: '#16a34a',
    color: '#fff',
    fontWeight: 700,
    fontSize: '12px',
    padding: '4px 10px',
    borderRadius: '6px',
    textTransform: 'none',
    '&:hover': {
      backgroundColor: '#15803d',
    },
    [theme.breakpoints.down('sm')]: {
      display: 'inline-flex',
    }
  },
  subBar: {
    backgroundColor: 'rgba(255,255,255,.54)',
    backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)',
    borderBottom: '1px solid #cbd5e1',
    padding: '6px 14px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: '42px',
    flexShrink: 0,
    gap: '8px',
    [theme.breakpoints.down('xs')]: {
      padding: '5px 8px',
      minHeight: '38px',
    }
  },
  tabsStrip: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    overflowX: 'auto',
    minWidth: 0,
    scrollbarWidth: 'none',
    '&::-webkit-scrollbar': {
      display: 'none',
    }
  },
  activeTab: {
    backgroundColor: '#4a90e2',
    color: '#fff',
    padding: '5px 12px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 'bold',
    whiteSpace: 'nowrap',
    flexShrink: 0,
    [theme.breakpoints.down('xs')]: {
      padding: '4px 10px',
      fontSize: '12px',
    }
  },
  inactiveTab: {
    backgroundColor: '#e2e8f0',
    color: '#334155',
    padding: '5px 12px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 600,
    whiteSpace: 'nowrap',
    flexShrink: 0,
    '&:hover': {
      backgroundColor: '#cbd5e1',
    },
    [theme.breakpoints.down('xs')]: {
      padding: '4px 10px',
      fontSize: '12px',
    }
  },
  timerPill: {
    display: 'flex',
    alignItems: 'center',
    fontWeight: 'bold',
    fontSize: '14px',
    backgroundColor: '#fff',
    border: '1px solid #cbd5e1',
    borderRadius: '16px',
    padding: '3px 10px',
    color: '#0f172a',
    whiteSpace: 'nowrap',
    flexShrink: 0,
    [theme.breakpoints.down('xs')]: {
      fontSize: '12.5px',
      padding: '2px 8px',
    }
  },
  // Mobile horizontal question number slider
  mobilePaletteBar: {
    display: 'none',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,.56)',
    backdropFilter: 'blur(14px)',
    WebkitBackdropFilter: 'blur(14px)',
    borderBottom: '1px solid rgba(255,255,255,.78)',
    padding: '6px 8px',
    gap: '6px',
    flexShrink: 0,
    [theme.breakpoints.down('sm')]: {
      display: 'flex',
    }
  },
  sliderScroll: {
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    overflowX: 'auto',
    flex: 1,
    minWidth: 0,
    padding: '2px 2px',
    scrollBehavior: 'smooth',
    WebkitOverflowScrolling: 'touch',
    scrollbarWidth: 'none',
    '&::-webkit-scrollbar': {
      display: 'none',
    }
  },
  sliderNavBtn: {
    padding: '4px',
    backgroundColor: '#ffffff',
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    flexShrink: 0,
  },
  sliderPill: {
    minWidth: '34px',
    height: '34px',
    borderRadius: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '13px',
    fontWeight: 700,
    cursor: 'pointer',
    flexShrink: 0,
    userSelect: 'none',
    position: 'relative',
    transition: 'transform 0.12s ease',
  },
  drawerToggleBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    backgroundColor: '#ffffff',
    border: '1px solid #94a3b8',
    borderRadius: '8px',
    padding: '5px 8px',
    fontSize: '12px',
    fontWeight: 700,
    color: '#1e293b',
    flexShrink: 0,
    textTransform: 'none',
    minWidth: 'auto',
  },
  mainArea: {
    display: 'flex',
    flexGrow: 1,
    minHeight: 0,
    overflow: 'hidden',
  },
  leftPanel: {
    flexGrow: 1,
    flex: 1,
    minWidth: 0,
    minHeight: 0,
    display: 'flex',
    flexDirection: 'column',
    borderRight: '1px solid rgba(255,255,255,.75)',
    [theme.breakpoints.down('sm')]: {
      borderRight: 'none',
      width: '100%',
    }
  },
  rightPanel: {
    width: '360px',
    flexShrink: 0,
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'rgba(255,255,255,.42)',
    backdropFilter: 'blur(18px)',
    WebkitBackdropFilter: 'blur(18px)',
    minHeight: 0,
    [theme.breakpoints.up('lg')]: {
      width: '400px',
    },
    [theme.breakpoints.down('sm')]: {
      display: 'none',
    }
  },
  questionContent: {
    flexGrow: 1,
    minHeight: 0,
    overflowY: 'auto',
    overflowX: 'hidden',
    margin: '14px',
    border: '1px solid rgba(255,255,255,.82)',
    borderRadius: '20px',
    backgroundColor: 'rgba(255,255,255,.60)',
    boxShadow: '0 18px 48px rgba(49,46,129,.10)',
    backdropFilter: 'blur(18px)',
    WebkitBackdropFilter: 'blur(18px)',
    padding: '20px 24px',
    WebkitOverflowScrolling: 'touch',
    [theme.breakpoints.down('sm')]: {
      padding: '14px 14px',
      margin: '8px',
      borderRadius: '16px',
    },
    [theme.breakpoints.down('xs')]: {
      padding: '12px 12px',
    }
  },
  bottomActions: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '10px',
    padding: '10px 20px',
    borderTop: '1px solid #cbd5e1',
    backgroundColor: 'rgba(255,255,255,.66)',
    backdropFilter: 'blur(14px)',
    WebkitBackdropFilter: 'blur(14px)',
    flexShrink: 0,
    [theme.breakpoints.down('sm')]: {
      display: 'grid',
      gridTemplateColumns: '1fr 1fr',
      gap: '8px',
      padding: '8px 10px',
      paddingBottom: 'calc(8px + env(safe-area-inset-bottom))',
    }
  },
  actionBtnGroup: {
    display: 'flex',
    gap: '10px',
    flexWrap: 'wrap',
    [theme.breakpoints.down('sm')]: {
      display: 'contents',
    }
  },
  submitBtn: {
    backgroundColor: '#4a90e2',
    color: '#fff',
    width: '100%',
    borderRadius: 0,
    padding: '14px 0',
    fontSize: '16px',
    fontWeight: 'bold',
    flexShrink: 0,
    '&:hover': {
      backgroundColor: '#357abd',
    },
  },
  actionButton: {
    textTransform: 'none',
    fontWeight: 'bold',
    borderColor: '#cbd5e1',
    backgroundColor: '#fff',
    fontSize: '15px',
    padding: '8px 16px',
    [theme.breakpoints.down('sm')]: {
      fontSize: '12.5px',
      padding: '7px 6px',
      minHeight: '38px',
      width: '100%',
      lineHeight: 1.2,
    }
  },
  actionButtonPrimary: {
    textTransform: 'none',
    fontWeight: 'bold',
    fontSize: '15px',
    padding: '8px 16px',
    [theme.breakpoints.down('sm')]: {
      fontSize: '12.5px',
      padding: '7px 6px',
      minHeight: '38px',
      width: '100%',
      lineHeight: 1.2,
    }
  },
  userInfoBox: {
    display: 'flex',
    alignItems: 'center',
    padding: '12px 16px',
    backgroundColor: '#fff',
    borderBottom: '1px solid #e2e8f0',
    flexShrink: 0,
  },
  userAvatar: {
    width: 48,
    height: 48,
    marginRight: 12,
    backgroundColor: '#3b5998',
  },
  drawerPaper: {
    width: '86vw',
    maxWidth: '360px',
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
  }
});

class TestPage extends React.Component {
  constructor(props) {
    super(props);
    const { questionStatuses, timeSpent, revisitCounts } = this.initTrackingData(props);

    this.state = {
      curIndex: 0,
      questionStatuses: questionStatuses,
      timeSpent: timeSpent,
      revisitCounts: revisitCounts,
      lastSwitchTime: Date.now(),
      rulesDialogOpen: true,
      paletteDrawerOpen: false,
      questionPaperOpen: false,
      submitConfirmOpen: false
    };

    this.sliderRef = React.createRef();
    this.pillRefs = {};

    this.handleContextMenu = this.handleContextMenu.bind(this);
    this.handleCopy = this.handleCopy.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleVisibilityChange = this.handleVisibilityChange.bind(this);
    this.setCurIndex = this.setCurIndex.bind(this);
    this.handleSaveNext = this.handleSaveNext.bind(this);
    this.handleMarkForReview = this.handleMarkForReview.bind(this);
    this.handleClearResponse = this.handleClearResponse.bind(this);
  }

  initTrackingData(props) {
    const answers = props.taketest?.answersheet?.answers || [];
    const numQuestions = props.taketest?.questions?.length || props.taketest?.questionid?.length || answers.length || 0;
    const existingTime = props.taketest?.answersheet?.timeSpent || [];
    const existingRevisits = props.taketest?.answersheet?.revisitCounts || [];

    const questionStatuses = Array(numQuestions).fill(0);
    const timeSpent = Array(numQuestions).fill(0);
    const revisitCounts = Array(numQuestions).fill(0);

    for (let i = 0; i < numQuestions; i++) {
      if (answers[i] !== null && answers[i] !== undefined) {
        questionStatuses[i] = 2; // Answered
      }
      if (typeof existingTime[i] === 'number' && !isNaN(existingTime[i])) {
        timeSpent[i] = existingTime[i];
      }
      if (typeof existingRevisits[i] === 'number' && !isNaN(existingRevisits[i])) {
        revisitCounts[i] = existingRevisits[i];
      }
    }

    if (numQuestions > 0 && questionStatuses[0] === 0) {
      questionStatuses[0] = 1; // Mark first question visited
    }
    if (numQuestions > 0 && revisitCounts[0] === 0) {
      revisitCounts[0] = 1;
    }

    return { questionStatuses, timeSpent, revisitCounts };
  }

  getSafeTrackingArrays(targetCurIndex, nextIndex = -1) {
    const numQuestions = Math.max(
      this.props.taketest?.questions?.length || 0,
      this.props.taketest?.questionid?.length || 0,
      this.props.taketest?.answersheet?.answers?.length || 0,
      this.state.timeSpent.length,
      targetCurIndex + 1,
      nextIndex + 1
    );

    const safeTimeSpent = Array(numQuestions).fill(0);
    const safeRevisits = Array(numQuestions).fill(0);

    for (let i = 0; i < numQuestions; i++) {
      safeTimeSpent[i] = (typeof this.state.timeSpent[i] === 'number' && !isNaN(this.state.timeSpent[i])) ? this.state.timeSpent[i] : 0;
      safeRevisits[i] = (typeof this.state.revisitCounts[i] === 'number' && !isNaN(this.state.revisitCounts[i])) ? this.state.revisitCounts[i] : 0;
    }

    const elapsed = Math.max(0, Math.floor((Date.now() - (this.state.lastSwitchTime || Date.now())) / 1000));
    if (targetCurIndex >= 0 && targetCurIndex < numQuestions) {
      safeTimeSpent[targetCurIndex] += elapsed;
    }

    if (nextIndex >= 0 && nextIndex < numQuestions && nextIndex !== targetCurIndex) {
      safeRevisits[nextIndex] += 1;
    }

    return { safeTimeSpent, safeRevisits, numQuestions };
  }

  handleContextMenu = (e) => { e.preventDefault(); }

  handleKeyDown = (e) => {
    if (e.key === 'PrintScreen') {
      e.preventDefault(); 
      this.props.setAlert({
        isAlert: true,
        type: "error",
        title: "Copying or taking screenshots is disabled during the test."
      });
    }
  }

  handleCopy = (e) => {
    if (window.location.pathname === '/takeTestPage') {
      e.preventDefault();
      this.props.setAlert({
        isAlert: true,
        type: "error",
        title: "Copying or taking screenshots is disabled during the test."
      });
    }
  }

  handleVisibilityChange = () => {
    if (document.hidden) {
      this.props.setAlert({
        isAlert: true,
        type: "warning",
        title: "Warning: You have switched tabs or minimized the window during the test!"
      });
    }
  }

  componentDidMount() {
    document.addEventListener("contextmenu", this.handleContextMenu);
    document.addEventListener("copy", this.handleCopy);
    document.addEventListener("keydown", this.handleKeyDown);
    document.addEventListener("visibilitychange", this.handleVisibilityChange);

    const testClassName = this.props.taketest?.test?.targetClass?.examType || this.props.taketest?.test?.class?.name;
    if (['JEE-Mains', 'NEET', 'JEE-Advanced-Paper-1', 'JEE-Advanced-Paper-2'].includes(testClassName)) {
      this.setState({ rulesDialogOpen: true });
    }
  }

  componentDidUpdate(prevProps, prevState) {
    const prevQCount = prevProps.taketest?.questions?.length || prevProps.taketest?.questionid?.length || prevProps.taketest?.answersheet?.answers?.length || 0;
    const curQCount = this.props.taketest?.questions?.length || this.props.taketest?.questionid?.length || this.props.taketest?.answersheet?.answers?.length || 0;
    if (prevQCount === 0 && curQCount > 0 && this.state.timeSpent.length === 0) {
      const { questionStatuses, timeSpent, revisitCounts } = this.initTrackingData(this.props);
      this.setState({
        questionStatuses,
        timeSpent,
        revisitCounts,
        lastSwitchTime: Date.now()
      });
    }
    if (prevState.curIndex !== this.state.curIndex) {
      const pillEl = this.pillRefs[this.state.curIndex];
      if (pillEl && typeof pillEl.scrollIntoView === 'function') {
        pillEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    }
  }

  componentWillUnmount() {
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(err => console.log("Exit fullscreen failed:", err));
      }
    } catch (e) {
      console.log(e);
    }
    document.removeEventListener("contextmenu", this.handleContextMenu);
    document.removeEventListener("copy", this.handleCopy);
    document.removeEventListener("keydown", this.handleKeyDown);
    document.removeEventListener("visibilitychange", this.handleVisibilityChange);
  }

  updateCurrentStatusAndGoNext(newStatus) {
    const { curIndex } = this.state;
    let nextIndex = curIndex + 1;
    const totalAns = this.props.taketest?.answersheet?.answers?.length || this.props.taketest?.questions?.length || 1;
    if (nextIndex >= totalAns) {
      nextIndex = 0; // Wrap around
    }

    const { safeTimeSpent, safeRevisits, numQuestions } = this.getSafeTrackingArrays(curIndex, nextIndex);
    const newStatuses = Array(numQuestions).fill(0);
    for (let i = 0; i < numQuestions; i++) {
      newStatuses[i] = this.state.questionStatuses[i] !== undefined ? this.state.questionStatuses[i] : 0;
    }
    newStatuses[curIndex] = newStatus;
    if (newStatuses[nextIndex] === 0) {
      newStatuses[nextIndex] = 1; // Mark next as visited (Not Answered)
    }

    this.setState({
      questionStatuses: newStatuses,
      curIndex: nextIndex,
      timeSpent: safeTimeSpent,
      revisitCounts: safeRevisits,
      lastSwitchTime: Date.now()
    }, () => {
      this.props.saveAnswerAction(safeTimeSpent, safeRevisits); // Save answer to backend
    });
  }

  handleSaveNext() {
    const isAnswered = this.props.taketest.answersheet.answers[this.state.curIndex] !== null;
    this.updateCurrentStatusAndGoNext(isAnswered ? 2 : 1);
  }

  handleSaveAndMarkForReview = () => {
    const isAnswered = this.props.taketest.answersheet.answers[this.state.curIndex] !== null;
    if(!isAnswered) {
      this.props.setAlert({
        isAlert: true,
        type: "warning",
        title: "Please select an answer first to Save & Mark for Review. Otherwise use 'Mark for Review & Next'."
      });
      return;
    }
    this.updateCurrentStatusAndGoNext(4);
  }

  handleMarkForReview() {
    this.updateCurrentStatusAndGoNext(3);
  }

  handleClearResponse() {
    this.props.selectedOptionAction({ index: this.state.curIndex, ans: null });
    const newStatuses = [...this.state.questionStatuses];
    newStatuses[this.state.curIndex] = 1;
    this.setState({ questionStatuses: newStatuses });
  }

  setCurIndex(x) {
    if (x === this.state.curIndex) return;

    const { curIndex } = this.state;
    const { safeTimeSpent, safeRevisits, numQuestions } = this.getSafeTrackingArrays(curIndex, x);

    const newStatuses = Array(numQuestions).fill(0);
    for (let i = 0; i < numQuestions; i++) {
      newStatuses[i] = this.state.questionStatuses[i] !== undefined ? this.state.questionStatuses[i] : 0;
    }
    if (newStatuses[x] === 0) {
      newStatuses[x] = 1; // Mark as visited
    }

    this.setState({
      curIndex: x,
      questionStatuses: newStatuses,
      timeSpent: safeTimeSpent,
      revisitCounts: safeRevisits,
      lastSwitchTime: Date.now()
    }, () => {
      this.props.saveAnswerAction(safeTimeSpent, safeRevisits);
    });
  }

  endtest() {
    const { curIndex } = this.state;
    const { safeTimeSpent, safeRevisits } = this.getSafeTrackingArrays(curIndex);
    
    this.setState({ timeSpent: safeTimeSpent, lastSwitchTime: Date.now() }, () => {
      this.props.endTestAction(safeTimeSpent, safeRevisits);
    });
  }

  handleAutoSave = () => {
    const { curIndex } = this.state;
    const { safeTimeSpent, safeRevisits } = this.getSafeTrackingArrays(curIndex);
    
    this.setState({ timeSpent: safeTimeSpent, lastSwitchTime: Date.now() }, () => {
      this.props.saveAnswerAction(safeTimeSpent, safeRevisits);
    });
  }

  getSliderPillStyle(status, isCurrent) {
    let backgroundColor = '#e2e8f0';
    let color = '#1e293b';
    let border = '1px solid #94a3b8';
    if (status === 1) {
      backgroundColor = '#d32f2f';
      color = '#ffffff';
      border = '1px solid #b71c1c';
    } else if (status === 2) {
      backgroundColor = '#2e7d32';
      color = '#ffffff';
      border = '1px solid #1b5e20';
    } else if (status === 3 || status === 4) {
      backgroundColor = '#7b1fa2';
      color = '#ffffff';
      border = '1px solid #4a148c';
    }
    return {
      backgroundColor,
      color,
      border,
      boxShadow: isCurrent ? '0 0 0 2.5px #0f172a' : undefined,
      transform: isCurrent ? 'scale(1.06)' : undefined
    };
  }

  getSummaryCounts(answers, questionStatuses) {
    const counts = { answered: 0, notAnswered: 0, notVisited: 0, marked: 0, markedAnswered: 0 };
    if (!Array.isArray(answers)) return counts;
    answers.forEach((_, idx) => {
      const s = questionStatuses ? questionStatuses[idx] : 0;
      if (s === 2) counts.answered++;
      else if (s === 1) counts.notAnswered++;
      else if (s === 3) counts.marked++;
      else if (s === 4) counts.markedAnswered++;
      else counts.notVisited++;
    });
    return counts;
  }

  render() {
    const { classes, taketest, user } = this.props;
    if (taketest.isRetrived === false) {
      return (<Navigate to='/' />);
    }
    
    var timerTime = taketest.test.duration * 1000 - (Date.now() - Date.parse(taketest.answersheet.startTime));
    const targetClassName = (taketest.test?.class?.name || taketest.test?.targetClass?.name || taketest.test?.targetClassName || '').toLowerCase();
    const examType = (taketest.test?.targetClass?.examType || '').toLowerCase();
    const format = taketest.test?.examFormat || examType;
    const isJeeAdvanced = format.includes('advanced-paper-') || targetClassName.includes('jee advanced paper');
    const isJee = !isJeeAdvanced && (targetClassName.includes('jee') || examType.includes('jee'));
    const isNeet = targetClassName.includes('neet') || examType.includes('neet');
    const answersArr = taketest.answersheet?.answers || [];
    const totalQuestions = answersArr.length;
    const questionsList = taketest.questionid || taketest.questions || [];

    let testSubject = taketest.test.title;
    let subjectTabs = null;
    let questionGroups = null;
    let questionSections = null;
    if (isJeeAdvanced) {
      const paper1 = format.includes('paper-1') || targetClassName.includes('paper 1');
      const questionsPerSubject = paper1 ? 16 : 18;
      const advancedSubjects = ['Mathematics', 'Physics', 'Chemistry'];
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
      testSubject = advancedSubjects[Math.floor(this.state.curIndex / questionsPerSubject)] || 'Chemistry';
      questionGroups = advancedSubjects.map((label, subjectIndex) => ({
        label,
        startIdx: subjectIndex * questionsPerSubject,
        endIdx: (subjectIndex + 1) * questionsPerSubject
      }));
      questionSections = questionGroups.flatMap(group => sectionDefinitions.map(section => ({
        label: section.label,
        startIdx: group.startIdx + section.start,
        endIdx: group.startIdx + section.end
      })));
      subjectTabs = questionGroups.map(({ label, startIdx }) => ({ label, startIdx })).filter(tab => tab.startIdx < totalQuestions);
    } else if (isJee) {
      if (this.state.curIndex < 25) testSubject = 'Physics';
      else if (this.state.curIndex < 50) testSubject = 'Chemistry';
      else testSubject = 'Mathematics';
      questionGroups = [
        { label: 'Physics', startIdx: 0, endIdx: 25 },
        { label: 'Chemistry', startIdx: 25, endIdx: 50 },
        { label: 'Mathematics', startIdx: 50, endIdx: 75 }
      ].filter(t => t.startIdx < totalQuestions);
      subjectTabs = questionGroups.map(({ label, startIdx }) => ({ label: label === 'Mathematics' ? 'Maths' : label, startIdx }));
    } else if (isNeet) {
      if (this.state.curIndex < 45) testSubject = 'Physics';
      else if (this.state.curIndex < 90) testSubject = 'Chemistry';
      else testSubject = 'Biology';
      questionGroups = [
        { label: 'Physics', startIdx: 0, endIdx: 45 },
        { label: 'Chemistry', startIdx: 45, endIdx: 90 },
        { label: 'Biology', startIdx: 90, endIdx: 180 }
      ].filter(t => t.startIdx < totalQuestions);
      subjectTabs = questionGroups.map(({ label, startIdx }) => ({ label, startIdx }));
    }

    const summaryCounts = this.getSummaryCounts(answersArr, this.state.questionStatuses);

    return (
      <div className={classes.root} style={{ userSelect: 'none', WebkitUserSelect: 'none', MozUserSelect: 'none', msUserSelect: 'none' }}>
        {/* TOP BAR */}
        <div className={classes.topBar}>
          <div className={classes.topBarTitle} title={taketest.test.title}>
            {taketest.test.title || 'Online Test'}
          </div>
          <div className={classes.topBarActions}>
            <Button className={classes.topBarBtn} size="small" onClick={() => this.setState({ questionPaperOpen: true })}>
              Paper
            </Button>
            <Button className={classes.topBarBtn} size="small" onClick={() => this.setState({ rulesDialogOpen: true })}>
              Info
            </Button>
            <Button
              className={classes.mobileTopSubmitBtn}
              size="small"
              onClick={() => this.setState({ submitConfirmOpen: true })}
            >
              Submit
            </Button>
          </div>
        </div>

        {/* SUB BAR */}
        <div className={classes.subBar}>
          <div className={classes.tabsStrip}>
            {subjectTabs && subjectTabs.length > 0 ? (
              subjectTabs.map((tab) => {
                const isActive =
                  tab.label === testSubject ||
                  (tab.label === 'Maths' && testSubject === 'Mathematics');
                return (
                  <div
                    key={tab.label}
                    className={isActive ? classes.activeTab : classes.inactiveTab}
                    onClick={() => this.setCurIndex(tab.startIdx)}
                  >
                    {tab.label}
                  </div>
                );
              })
            ) : (
              <div className={classes.activeTab}>{testSubject}</div>
            )}
          </div>
          <div className={classes.timerPill}>
            <span style={{ marginRight: '5px', color: '#64748b', fontWeight: 600 }}>Time:</span>
            <Timer time={timerTime} onAutoSave={this.handleAutoSave} onTimeout={() => this.endtest()} />
          </div>
        </div>

        {/* MOBILE QUESTION NUMBER SLIDER + PALETTE DRAWER TRIGGER */}
        {totalQuestions > 0 && (
          <div className={classes.mobilePaletteBar}>
            <IconButton
              size="small"
              className={classes.sliderNavBtn}
              disabled={this.state.curIndex <= 0}
              onClick={() => this.setCurIndex(Math.max(0, this.state.curIndex - 1))}
              aria-label="Previous question"
            >
              <ChevronLeftIcon fontSize="small" />
            </IconButton>

            <div className={classes.sliderScroll} ref={this.sliderRef}>
              {answersArr.map((_, idx) => {
                const status = this.state.questionStatuses ? this.state.questionStatuses[idx] : 0;
                const isCurrent = this.state.curIndex === idx;
                return (
                  <div
                    key={idx}
                    ref={(el) => { this.pillRefs[idx] = el; }}
                    className={classes.sliderPill}
                    style={this.getSliderPillStyle(status, isCurrent)}
                    onClick={() => this.setCurIndex(idx)}
                  >
                    {idx + 1}
                    {status === 4 && (
                      <span
                        style={{
                          position: 'absolute',
                          bottom: '2px',
                          right: '2px',
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          backgroundColor: '#4caf50',
                          border: '1.5px solid #fff'
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            <IconButton
              size="small"
              className={classes.sliderNavBtn}
              disabled={this.state.curIndex >= totalQuestions - 1}
              onClick={() => this.setCurIndex(Math.min(totalQuestions - 1, this.state.curIndex + 1))}
              aria-label="Next question"
            >
              <ChevronRightIcon fontSize="small" />
            </IconButton>

            <Button
              className={classes.drawerToggleBtn}
              size="small"
              onClick={() => this.setState({ paletteDrawerOpen: true })}
              aria-label="Open question palette"
            >
              <AppsIcon style={{ fontSize: '18px', color: '#3b5998' }} />
              <span>{this.state.curIndex + 1}/{totalQuestions}</span>
            </Button>
          </div>
        )}

        {/* MOBILE SLIDE-OUT PALETTE DRAWER */}
        <Drawer
          anchor="right"
          open={this.state.paletteDrawerOpen}
          onClose={() => this.setState({ paletteDrawerOpen: false })}
          classes={{ paper: classes.drawerPaper }}
        >
          <Box display="flex" justifyContent="space-between" alignItems="center" style={{ padding: '12px 16px', backgroundColor: '#3b5998', color: '#fff' }}>
            <Box display="flex" alignItems="center" style={{ gap: '10px', minWidth: 0 }}>
              <Avatar style={{ width: 34, height: 34, backgroundColor: '#1e3a8a', fontSize: '15px' }}>
                {(user.username || 'S').charAt(0).toUpperCase()}
              </Avatar>
              <Typography variant="subtitle1" style={{ fontWeight: 'bold', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user.username}
              </Typography>
            </Box>
            <IconButton size="small" onClick={() => this.setState({ paletteDrawerOpen: false })} style={{ color: '#fff' }}>
              <CloseIcon />
            </IconButton>
          </Box>

          <QuestionList
            answers={answersArr}
            questionStatuses={this.state.questionStatuses}
            callback={(idx) => {
              this.setCurIndex(idx);
              this.setState({ paletteDrawerOpen: false });
            }}
            curIndex={this.state.curIndex}
            subject={testSubject}
            questionGroups={questionGroups}
            questionSections={questionSections}
          />

          <Button
            className={classes.submitBtn}
            onClick={() => this.setState({ paletteDrawerOpen: false, submitConfirmOpen: true })}
          >
            Submit Test
          </Button>
        </Drawer>

        {/* QUESTION PAPER OVERVIEW DIALOG */}
        <Dialog
          open={this.state.questionPaperOpen}
          onClose={() => this.setState({ questionPaperOpen: false })}
          maxWidth="md"
          fullWidth
        >
          <DialogTitle style={{ backgroundColor: '#1e293b', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Question Paper ({totalQuestions} Questions)</span>
          </DialogTitle>
          <DialogContent dividers style={{ padding: '14px', backgroundColor: '#f8fafc' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {questionsList.map((q, idx) => {
                const status = this.state.questionStatuses ? this.state.questionStatuses[idx] : 0;
                const isAnswered = status === 2 || status === 4;
                const questionGroup = questionGroups && questionGroups.find(group => group.startIdx === idx);
                const questionSection = questionSections && questionSections.find(section => section.startIdx === idx);
                return (
                  <React.Fragment key={q._id || idx}>
                    {questionGroup && (
                      <div style={{ marginTop: idx === 0 ? 0 : 8, padding: '10px 12px', borderTop: idx === 0 ? 'none' : '2px solid #cbd5e1', borderRadius: 8, background: '#dbeafe', color: '#1e3a8a', display: 'flex', justifyContent: 'space-between', gap: 8, fontWeight: 800 }}>
                        <span>{questionGroup.label}</span>
                        <span style={{ color: '#475569', fontSize: 12 }}>Questions {questionGroup.startIdx + 1}–{questionGroup.endIdx}</span>
                      </div>
                    )}
                    {questionSection && (
                      <div style={{ padding: '5px 10px', marginTop: 2, borderBottom: '1px solid #cbd5e1', color: '#475569', fontSize: 12, fontWeight: 700 }}>
                        {questionSection.label} · Q{questionSection.startIdx + 1}–{questionSection.endIdx}
                      </div>
                    )}
                    <div
                      onClick={() => {
                        this.setCurIndex(idx);
                        this.setState({ questionPaperOpen: false });
                      }}
                      style={{
                        backgroundColor: '#fff',
                        border: this.state.curIndex === idx ? '2px solid #3b5998' : '1px solid #e2e8f0',
                        borderRadius: '8px',
                        padding: '12px',
                        cursor: 'pointer'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', alignItems: 'center' }}>
                        <strong style={{ color: '#1e293b' }}>Question {idx + 1}</strong>
                        <span style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '10px',
                          backgroundColor: isAnswered ? '#dcfce7' : '#fee2e2',
                          color: isAnswered ? '#166534' : '#991b1b'
                        }}>
                          {isAnswered ? 'Answered' : 'Not Answered'}
                        </span>
                      </div>
                      <div style={{ fontSize: '14px', color: '#334155', wordBreak: 'break-word' }}>
                        {q.body && q.body.trim() !== '' ? <MathText text={q.body} /> : <em>Image Question</em>}
                      </div>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => this.setState({ questionPaperOpen: false })} color="primary" variant="contained">
              Close
            </Button>
          </DialogActions>
        </Dialog>

        {/* SUBMIT CONFIRMATION DIALOG */}
        <Dialog
          open={this.state.submitConfirmOpen}
          onClose={() => this.setState({ submitConfirmOpen: false })}
          maxWidth="xs"
          fullWidth
        >
          <DialogTitle style={{ fontWeight: 'bold' }}>Confirm Test Submission</DialogTitle>
          <DialogContent dividers>
            <Typography variant="body2" style={{ marginBottom: '12px', color: '#475569' }}>
              Are you sure you want to submit your test? You cannot change your answers after submission.
            </Typography>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '13px' }}>
              <div style={{ padding: '8px', backgroundColor: '#dcfce7', borderRadius: '6px', color: '#166534', fontWeight: 600 }}>
                Answered: {summaryCounts.answered + summaryCounts.markedAnswered}
              </div>
              <div style={{ padding: '8px', backgroundColor: '#fee2e2', borderRadius: '6px', color: '#991b1b', fontWeight: 600 }}>
                Not Answered: {summaryCounts.notAnswered}
              </div>
              <div style={{ padding: '8px', backgroundColor: '#f3e8ff', borderRadius: '6px', color: '#6b21a8', fontWeight: 600 }}>
                Marked: {summaryCounts.marked}
              </div>
              <div style={{ padding: '8px', backgroundColor: '#f1f5f9', borderRadius: '6px', color: '#334155', fontWeight: 600 }}>
                Not Visited: {summaryCounts.notVisited}
              </div>
            </div>
          </DialogContent>
          <DialogActions style={{ padding: '12px 16px' }}>
            <Button onClick={() => this.setState({ submitConfirmOpen: false })} variant="outlined">
              Cancel
            </Button>
            <Button
              onClick={() => {
                this.setState({ submitConfirmOpen: false });
                this.endtest();
              }}
              variant="contained"
              style={{ backgroundColor: '#16a34a', color: '#fff', fontWeight: 'bold' }}
            >
              Yes, Submit Test
            </Button>
          </DialogActions>
        </Dialog>

        {/* MAIN LAYOUT */}
        <div className={classes.mainArea} style={{ userSelect: 'none' }}>
          <Dialog open={this.state.rulesDialogOpen} onClose={() => this.setState({ rulesDialogOpen: false })} maxWidth="md" fullWidth>
            <DialogTitle style={{ backgroundColor: '#0f172a', color: '#fff' }}>
              Exam Instructions: {this.props.taketest?.test?.title || 'Online Test'}
            </DialogTitle>
            <DialogContent dividers style={{ padding: '24px', backgroundColor: '#f8fafc' }}>
              {(() => {
                const className = (this.props.taketest?.test?.class?.name || 
                                   this.props.taketest?.test?.targetClass?.name || 
                                   this.props.taketest?.test?.targetClassName || '').toLowerCase();
                const examTypeStr = (this.props.taketest?.test?.targetClass?.examType || '').toLowerCase();
                const format = (this.props.taketest?.test?.examFormat || examTypeStr).toLowerCase();
                const isJeeAdvancedModal = format.includes('advanced-paper-') || className.includes('jee advanced paper');
                const isJeeModal = !isJeeAdvancedModal && (className.includes('jee') || examTypeStr.includes('jee'));
                const isNeetModal = className.includes('neet') || examTypeStr.includes('neet');
                const totalQ = this.props.taketest?.test?.questionCount || this.props.taketest?.test?.questions?.length || 0;
                const durationMins = (this.props.taketest?.test?.duration || 0) / 60;

                if (isJeeAdvancedModal) {
                  const paper1 = format.includes('paper-1') || className.includes('paper 1');
                  const questionsPerSubject = paper1 ? 16 : 18;
                  const totalPaperQuestions = questionsPerSubject * 3;
                  const mathEnd = questionsPerSubject;
                  const physicsStart = mathEnd + 1;
                  const physicsEnd = questionsPerSubject * 2;
                  const chemistryStart = physicsEnd + 1;
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <Typography variant="h6" style={{ color: '#172554', fontWeight: 800 }}>JEE Advanced Paper {paper1 ? '1' : '2'} · Candidate instructions</Typography>
                      <Typography variant="body2">{totalPaperQuestions} questions · 180 marks · {durationMins} minutes. Subject blocks are Mathematics (Q1–{mathEnd}), Physics (Q{physicsStart}–{physicsEnd}), then Chemistry (Q{chemistryStart}–{totalPaperQuestions}). Move between questions using the subject tabs and question palette. Use the on-screen numeric keypad for numerical answers and review the palette before submission.</Typography>
                      <div style={{ padding: 14, borderRadius: 14, background: 'rgba(255,255,255,.72)', border: '1px solid rgba(255,255,255,.9)' }}><strong>Within each subject · Section 1 · Q1–4:</strong> Single choice, +3 correct, −1 incorrect, 0 unanswered.</div>
                      <div style={{ padding: 14, borderRadius: 14, background: 'rgba(255,255,255,.72)', border: '1px solid rgba(255,255,255,.9)' }}><strong>Within each subject · Section 2 · {paper1 ? 'Q5–8' : 'Q5–9'}:</strong> +4 for all correct options; +3 when all four are correct and you select exactly three; +2 when at least three are correct and you select two correct options; +1 when at least two are correct and you select one correct option; 0 unanswered; −1 for all other combinations.</div>
                      <div style={{ padding: 14, borderRadius: 14, background: 'rgba(255,255,255,.85)', border: '1px solid #cbd5e1' }}>
                        <strong>How Numerical Questions Work ({paper1 ? 'Section 3 · Q9–12' : 'Section 3 · Q10–14 & Section 4 · Q15–18'}):</strong><br />
                        • Use the <strong>on-screen numeric keypad</strong> (<code>0–9</code>, <code>-</code>, <code>.</code>, <code>Del</code>, <code>Clear</code>)—physical keyboard typing is disabled.<br />
                        • Put <code>-</code> only at the beginning for negative numbers, and use at most one decimal point (<code>.</code>).<br />
                        • Values are evaluated rounded to <strong>2 decimal places</strong> (e.g., <code>3</code>, <code>3.0</code>, and <code>3.00</code> are treated equally; <code>2.456</code> rounds to <code>2.46</code>).<br />
                        • {paper1 ? 'Marking: +4 for exact match, 0 if incorrect or left blank (no negative marking).' : 'Marking: +4 in Section 3 (Q10–14) and +2 in Section 4 (Q15–18, shared-stem pairs) for exact match; 0 if incorrect or left blank (no negative marking).'}
                      </div>
                      {paper1 && (
                        <div style={{ padding: 14, borderRadius: 14, background: 'rgba(255,255,255,.85)', border: '1px solid #cbd5e1' }}>
                          <strong>Within each subject · Section 4 · Q13–16 (Match List):</strong> Single choice—choose one listed combination; +4 correct, −1 incorrect, 0 unanswered.
                        </div>
                      )}
                      <div style={{ padding: 14, borderRadius: 14, background: 'rgba(224,231,255,.72)' }}><strong>Submission:</strong> Your saved responses are submitted when the timer ends. You can submit earlier using the Submit button.</div>
                    </div>
                  );
                } else if (isJeeModal) {
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <Typography variant="h6" style={{ color: '#0f172a', fontWeight: 'bold' }}>JEE-Mains Exam Pattern</Typography>
                      <div style={{ backgroundColor: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '16px' }}>
                        <Typography variant="subtitle2" style={{ color: '#2563eb', fontWeight: 'bold' }}>Physics (Q 1 - 25)</Typography>
                        <Typography variant="body2" style={{ color: '#475569' }}>• Q 1 - 20: Single Choice (+4 Correct / -1 Incorrect)</Typography>
                        <Typography variant="body2" style={{ color: '#475569' }}>• Q 21 - 25: Integer / Numerical Answer (+4 Correct / -1 Incorrect)</Typography>
                      </div>
                      <div style={{ backgroundColor: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '16px' }}>
                        <Typography variant="subtitle2" style={{ color: '#059669', fontWeight: 'bold' }}>Chemistry (Q 26 - 50)</Typography>
                        <Typography variant="body2" style={{ color: '#475569' }}>• Q 26 - 45: Single Choice (+4 Correct / -1 Incorrect)</Typography>
                        <Typography variant="body2" style={{ color: '#475569' }}>• Q 46 - 50: Integer / Numerical Answer (+4 Correct / -1 Incorrect)</Typography>
                      </div>
                      <div style={{ backgroundColor: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '16px' }}>
                        <Typography variant="subtitle2" style={{ color: '#d97706', fontWeight: 'bold' }}>Mathematics (Q 51 - 75)</Typography>
                        <Typography variant="body2" style={{ color: '#475569' }}>• Q 51 - 70: Single Choice (+4 Correct / -1 Incorrect)</Typography>
                        <Typography variant="body2" style={{ color: '#475569' }}>• Q 71 - 75: Integer / Numerical Answer (+4 Correct / -1 Incorrect)</Typography>
                      </div>
                      <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px', padding: '14px 16px' }}>
                        <Typography variant="subtitle2" style={{ color: '#166534', fontWeight: 'bold', marginBottom: 4 }}>How Numerical Answers Work (Q21–25, Q46–50, Q71–75)</Typography>
                        <Typography variant="body2" style={{ color: '#14532d' }}>
                          • Use the <strong>on-screen numeric keypad</strong> (<code>0–9</code>, <code>-</code>, <code>.</code>, <code>Del</code>, <code>Clear</code>)—direct keyboard input is disabled.<br />
                          • Enter only a valid number (put <code>-</code> only at the start if negative). Answers are compared rounded to <strong>2 decimal places</strong> (e.g. <code>5</code> = <code>5.00</code>).<br />
                          • Leaving the box empty counts as unanswered (0 marks). Wrong numeric answers carry <strong>-1</strong> negative mark.
                        </Typography>
                      </div>
                      <div style={{ backgroundColor: '#fef3c7', borderLeft: '4px solid #f59e0b', padding: '12px 16px', borderRadius: '4px' }}>
                        <Typography variant="body2" style={{ color: '#92400e', fontWeight: '500' }}>
                          <strong>Important Rules:</strong> Do not copy or switch tabs/windows. System warnings will be recorded. Click <strong>Submit Test</strong> when finished.
                        </Typography>
                      </div>
                    </div>
                  );
                } else if (isNeetModal) {
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <Typography variant="h6" style={{ color: '#0f172a', fontWeight: 'bold' }}>NEET Exam Pattern</Typography>
                      <div style={{ backgroundColor: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '16px' }}>
                        <Typography variant="subtitle2" style={{ color: '#2563eb', fontWeight: 'bold' }}>Physics (Q 1 - 45)</Typography>
                        <Typography variant="body2" style={{ color: '#475569' }}>• 45 Single Choice Questions (+4 Correct / -1 Incorrect)</Typography>
                      </div>
                      <div style={{ backgroundColor: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '16px' }}>
                        <Typography variant="subtitle2" style={{ color: '#059669', fontWeight: 'bold' }}>Chemistry (Q 46 - 90)</Typography>
                        <Typography variant="body2" style={{ color: '#475569' }}>• 45 Single Choice Questions (+4 Correct / -1 Incorrect)</Typography>
                      </div>
                      <div style={{ backgroundColor: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '16px' }}>
                        <Typography variant="subtitle2" style={{ color: '#d97706', fontWeight: 'bold' }}>Biology (Q 91 - 180)</Typography>
                        <Typography variant="body2" style={{ color: '#475569' }}>• 90 Single Choice Questions (+4 Correct / -1 Incorrect)</Typography>
                      </div>
                      <div style={{ backgroundColor: '#fef3c7', borderLeft: '4px solid #f59e0b', padding: '12px 16px', borderRadius: '4px' }}>
                        <Typography variant="body2" style={{ color: '#92400e', fontWeight: '500' }}>
                          <strong>Important Rules:</strong> Do not copy or switch tabs/windows. System warnings will be recorded. Click <strong>Submit Test</strong> when finished.
                        </Typography>
                      </div>
                    </div>
                  );
                } else {
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      <Typography variant="h6" style={{ color: '#0f172a', fontWeight: 'bold' }}>General Exam Instructions</Typography>
                      <div style={{ backgroundColor: '#fff', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '16px' }}>
                        <Typography variant="subtitle2" style={{ color: '#0369a1', fontWeight: 'bold' }}>Test Summary & Structure</Typography>
                        <Typography variant="body2" style={{ color: '#475569', marginTop: '4px' }}>• <strong>Total Questions:</strong> {totalQ || 'As displayed on screen'}</Typography>
                        {durationMins > 0 && <Typography variant="body2" style={{ color: '#475569' }}>• <strong>Duration:</strong> {durationMins} Minutes</Typography>}
                        <Typography variant="body2" style={{ color: '#475569' }}>• <strong>Marking Scheme:</strong> Each question carries marks as assigned. Read each question carefully before submitting.</Typography>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px 16px' }}>
                          <Typography variant="subtitle2" style={{ color: '#2563eb', fontWeight: 'bold' }}>Physics (Q 1 - 25)</Typography>
                          <Typography variant="body2" style={{ color: '#475569' }}>• Q 1 - 20: Single Choice (+4 / -1)</Typography>
                          <Typography variant="body2" style={{ color: '#475569' }}>• Q 21 - 25: Integer / Numerical (+4 / -1)</Typography>
                        </div>
                        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px 16px' }}>
                          <Typography variant="subtitle2" style={{ color: '#059669', fontWeight: 'bold' }}>Chemistry (Q 26 - 50)</Typography>
                          <Typography variant="body2" style={{ color: '#475569' }}>• Q 26 - 45: Single Choice (+4 / -1)</Typography>
                          <Typography variant="body2" style={{ color: '#475569' }}>• Q 46 - 50: Integer / Numerical (+4 / -1)</Typography>
                        </div>
                        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px 16px' }}>
                          <Typography variant="subtitle2" style={{ color: '#d97706', fontWeight: 'bold' }}>Mathematics (Q 51 - 75)</Typography>
                          <Typography variant="body2" style={{ color: '#475569' }}>• Q 51 - 70: Single Choice (+4 / -1)</Typography>
                          <Typography variant="body2" style={{ color: '#71717a' }}>• Q 71 - 75: Integer / Numerical (+4 / -1)</Typography>
                        </div>
                      </div>
                      <div style={{ backgroundColor: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px', padding: '14px 16px' }}>
                        <Typography variant="subtitle2" style={{ color: '#166534', fontWeight: 'bold', marginBottom: 4 }}>How Numerical Answers Work</Typography>
                        <Typography variant="body2" style={{ color: '#14532d' }}>
                          • Use the <strong>on-screen numeric keypad</strong> (<code>0–9</code>, <code>-</code>, <code>.</code>, <code>Del</code>, <code>Clear</code>)—direct keyboard input is disabled.<br />
                          • Enter only a valid number (put <code>-</code> only at the start if negative). Answers are compared rounded to <strong>2 decimal places</strong> (e.g. <code>5</code> = <code>5.00</code>).
                        </Typography>
                      </div>
                      <div style={{ backgroundColor: '#fef3c7', borderLeft: '4px solid #f59e0b', padding: '12px 16px', borderRadius: '4px' }}>
                        <Typography variant="body2" style={{ color: '#92400e', fontWeight: '500' }}>
                          <strong>Proctoring Notice:</strong> Do not leave full-screen mode or switch browser tabs. Warnings will be issued and logged automatically. Make sure to click <strong>Submit Test</strong> when you are done.
                        </Typography>
                      </div>
                    </div>
                  );
                }
              })()}
            </DialogContent>
            <DialogActions style={{ padding: '16px 24px', backgroundColor: '#f1f5f9' }}>
              <Button onClick={() => this.setState({ rulesDialogOpen: false })} color="primary" variant="contained" disableElevation>
                I am ready to begin
              </Button>
            </DialogActions>
          </Dialog>

          {/* LEFT PANEL (Full width on mobile) */}
          <div className={classes.leftPanel}>
            <div className={classes.questionContent}>
              <AlertBox />
              <TestQuestion 
                question={this.state.curIndex} 
                answer={answersArr[this.state.curIndex]}
              />
            </div>

            <div className={classes.bottomActions}>
              <div className={classes.actionBtnGroup}>
                <Button variant="outlined" onClick={this.handleMarkForReview} className={classes.actionButton}>
                  Mark &amp; Next
                </Button>
                <Button variant="outlined" onClick={this.handleClearResponse} className={classes.actionButton}>
                  Clear Response
                </Button>
              </div>
              <div className={classes.actionBtnGroup}>
                <Button variant="contained" style={{backgroundColor: '#7b1fa2', color: 'white'}} onClick={this.handleSaveAndMarkForReview} className={classes.actionButtonPrimary}>
                  Save &amp; Mark
                </Button>
                <Button variant="contained" style={{backgroundColor: '#2e7d32', color: 'white'}} onClick={this.handleSaveNext} className={classes.actionButtonPrimary}>
                  Save &amp; Next
                </Button>
              </div>
            </div>
          </div>

          {/* RIGHT PANEL (Desktop only; mobile uses slider + slide-out drawer) */}
          <div className={classes.rightPanel}>
            <Box className={classes.userInfoBox}>
              <Avatar className={classes.userAvatar}>
                {(user.username || 'S').charAt(0).toUpperCase()}
              </Avatar>
              <Typography variant="h6" style={{fontWeight: 'bold', color: '#1e293b', fontSize: '16px'}}>
                {user.username}
              </Typography>
            </Box>
            
            <QuestionList 
              answers={answersArr} 
              questionStatuses={this.state.questionStatuses}
              callback={this.setCurIndex} 
              curIndex={this.state.curIndex}
              subject={testSubject}
              questionGroups={questionGroups}
              questionSections={questionSections}
            />

            <Button className={classes.submitBtn} onClick={() => this.setState({ submitConfirmOpen: true })}>
              Submit Test
            </Button>
          </div>
        </div>
      </div>
    );
  }
}

const mapStatetoProps = state => ({
  user: state.user,
  taketest: state.takeTestDetails
})
export default withStyles(useStyles)(connect(mapStatetoProps, {
  endTestAction,
  saveAnswerAction,
  selectedOptionAction,
  setAlert
})(TestPage));
