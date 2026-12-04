import { withStyles } from "@material-ui/styles";
import React from "react";

const useStyles = (theme) => ({
  main: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    minHeight: 0,
    overflowY: "auto",
    backgroundColor: "#f8fafc",
  },
  legendContainer: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "10px 12px",
    padding: "14px 16px",
    fontSize: "13px",
    fontWeight: 600,
    color: "#334155",
    backgroundColor: "#ffffff",
    borderBottom: "1px solid #e2e8f0",
    [theme.breakpoints.down('sm')]: {
      padding: "12px",
      gap: "8px 10px",
      fontSize: "12px",
    }
  },
  legendItem: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    lineHeight: "1.25",
    minWidth: 0,
  },
  legendItemFull: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    lineHeight: "1.25",
    gridColumn: "1 / -1",
  },
  // Legend badge icons (compact & fixed size so they never squish)
  legendBadgeBase: {
    width: "26px",
    height: "26px",
    minWidth: "26px",
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "11px",
    fontWeight: "bold",
  },
  shapeNotVisited: {
    width: "40px", height: "40px", backgroundColor: "#e2e8f0", border: "1px solid #94a3b8", borderRadius: "6px",
    display: "flex", alignItems: "center", justifyContent: "center", color: '#1e293b', cursor: 'pointer', fontSize: "15px", fontWeight: "bold",
    userSelect: "none", transition: "transform 0.12s ease, box-shadow 0.12s ease",
    '&:hover': { transform: 'scale(1.05)' },
  },
  shapeNotAnswered: {
    width: "40px", height: "40px", backgroundColor: "#d32f2f",
    borderRadius: "6px 6px 20px 20px",
    display: "flex", alignItems: "center", justifyContent: "center", color: 'white', cursor: 'pointer', fontSize: "15px", fontWeight: "bold",
    userSelect: "none", transition: "transform 0.12s ease, box-shadow 0.12s ease",
    '&:hover': { transform: 'scale(1.05)' },
  },
  shapeAnswered: {
    width: "40px", height: "40px", backgroundColor: "#2e7d32",
    borderRadius: "20px 20px 6px 6px",
    display: "flex", alignItems: "center", justifyContent: "center", color: 'white', cursor: 'pointer', fontSize: "15px", fontWeight: "bold",
    userSelect: "none", transition: "transform 0.12s ease, box-shadow 0.12s ease",
    '&:hover': { transform: 'scale(1.05)' },
  },
  shapeMarked: {
    width: "40px", height: "40px", backgroundColor: "#7b1fa2", borderRadius: "50%",
    display: "flex", alignItems: "center", justifyContent: "center", color: 'white', cursor: 'pointer', fontSize: "15px", fontWeight: "bold",
    userSelect: "none", transition: "transform 0.12s ease, box-shadow 0.12s ease",
    '&:hover': { transform: 'scale(1.05)' },
  },
  shapeMarkedAnswered: {
    width: "40px", height: "40px", backgroundColor: "#7b1fa2", borderRadius: "50%",
    display: "flex", alignItems: "center", justifyContent: "center", color: 'white', cursor: 'pointer', fontSize: "15px", fontWeight: "bold",
    position: "relative", userSelect: "none", transition: "transform 0.12s ease, box-shadow 0.12s ease",
    '&:hover': { transform: 'scale(1.05)' },
    '&::after': {
      content: '""',
      position: 'absolute',
      bottom: '2px', right: '2px',
      width: '11px', height: '11px',
      backgroundColor: '#4caf50',
      borderRadius: '50%',
      border: '2px solid #fff'
    },
  },
  // Legend-specific mini shapes
  miniNotVisited: {
    backgroundColor: "#e2e8f0", border: "1px solid #94a3b8", borderRadius: "4px", color: "#1e293b",
  },
  miniNotAnswered: {
    backgroundColor: "#d32f2f", borderRadius: "4px 4px 12px 12px", color: "#fff",
  },
  miniAnswered: {
    backgroundColor: "#2e7d32", borderRadius: "12px 12px 4px 4px", color: "#fff",
  },
  miniMarked: {
    backgroundColor: "#7b1fa2", borderRadius: "50%", color: "#fff",
  },
  miniMarkedAnswered: {
    backgroundColor: "#7b1fa2", borderRadius: "50%", color: "#fff", position: "relative",
    '&::after': {
      content: '""',
      position: 'absolute',
      bottom: '0px', right: '0px',
      width: '8px', height: '8px',
      backgroundColor: '#4caf50',
      borderRadius: '50%',
      border: '1.5px solid #fff'
    },
  },
  subjectHeader: {
    backgroundColor: '#3b5998',
    color: '#fff',
    padding: '10px 16px',
    fontWeight: 'bold',
    fontSize: '15px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subjectGroupHeader: {
    gridColumn: '1 / -1',
    width: '100%',
    boxSizing: 'border-box',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '8px',
    marginTop: '4px',
    padding: '9px 11px',
    borderTop: '2px solid #cbd5e1',
    borderRadius: '8px',
    backgroundColor: '#dbeafe',
    color: '#1e3a8a',
    fontSize: '13px',
    fontWeight: 800,
    '&:first-child': { borderTop: 0, marginTop: 0 },
  },
  gridContainer: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(42px, 1fr))",
    gap: "10px",
    padding: "16px",
    backgroundColor: "#eaf3fa",
    flexGrow: 1,
    alignContent: 'flex-start',
    justifyItems: 'center',
    overflowY: 'auto',
    [theme.breakpoints.down('sm')]: {
      gap: "10px",
      padding: "14px",
    }
  }
});

class QuestionList extends React.Component {

  getShapeClass(status) {
    const { classes } = this.props;
    switch(status) {
      case 0: return classes.shapeNotVisited;
      case 1: return classes.shapeNotAnswered;
      case 2: return classes.shapeAnswered;
      case 3: return classes.shapeMarked;
      case 4: return classes.shapeMarkedAnswered;
      default: return classes.shapeNotVisited;
    }
  }

  render() {
    const { classes, answers, questionStatuses, callback, subject, curIndex, questionGroups, questionSections } = this.props;
    
    if (!answers || answers.length === 0) {
      return <div style={{ padding: 16 }}>No questions in test</div>;
    }

    const counts = { answered: 0, notAnswered: 0, notVisited: 0, marked: 0, markedAnswered: 0 };
    answers.forEach((_, idx) => {
      const s = questionStatuses ? questionStatuses[idx] : 0;
      if (s === 2) counts.answered++;
      else if (s === 1) counts.notAnswered++;
      else if (s === 3) counts.marked++;
      else if (s === 4) counts.markedAnswered++;
      else counts.notVisited++;
    });

    const renderQuestion = (index) => {
      const status = questionStatuses ? questionStatuses[index] : 0;
      const isCurrent = curIndex === index;
      return (
        <div
          key={index}
          className={this.getShapeClass(status)}
          onClick={() => callback(index)}
          style={{
            boxShadow: isCurrent ? '0 0 0 3px #1e293b' : undefined,
            transform: isCurrent ? 'scale(1.06)' : undefined
          }}
        >
          {index + 1}
        </div>
      );
    };

    return (
      <div className={classes.main}>
        {/* Legend */}
        <div className={classes.legendContainer}>
          <div className={classes.legendItem}>
            <div className={`${classes.legendBadgeBase} ${classes.miniAnswered}`}>{counts.answered}</div>
            <span>Answered</span>
          </div>
          <div className={classes.legendItem}>
            <div className={`${classes.legendBadgeBase} ${classes.miniNotAnswered}`}>{counts.notAnswered}</div>
            <span>Not Answered</span>
          </div>
          <div className={classes.legendItem}>
            <div className={`${classes.legendBadgeBase} ${classes.miniNotVisited}`}>{counts.notVisited}</div>
            <span>Not Visited</span>
          </div>
          <div className={classes.legendItem}>
            <div className={`${classes.legendBadgeBase} ${classes.miniMarked}`}>{counts.marked}</div>
            <span>Marked</span>
          </div>
          <div className={classes.legendItemFull}>
            <div className={`${classes.legendBadgeBase} ${classes.miniMarkedAnswered}`}>{counts.markedAnswered}</div>
            <span>Answered &amp; Marked for Review (considered for evaluation)</span>
          </div>
        </div>

        {/* Subject Header */}
        <div className={classes.subjectHeader}>
          <span>{questionGroups && questionGroups.length ? 'Questions by Subject' : (subject || 'Questions')}</span>
          <span style={{ fontSize: '12px', opacity: 0.9 }}>{answers.length} Qs</span>
        </div>

        {/* Grid */}
        <div className={classes.gridContainer}>
          {questionGroups && questionGroups.length ? questionGroups.map(group => (
            <React.Fragment key={group.label}>
              <div className={classes.subjectGroupHeader}>
                <span>{group.label}</span>
                <span style={{ color: '#475569', fontSize: '11px', fontWeight: 700 }}>Questions {group.startIdx + 1}–{group.endIdx}</span>
              </div>
              {questionSections && questionSections.length
                ? questionSections.filter(section => section.startIdx >= group.startIdx && section.startIdx < group.endIdx).map(section => (
                    <React.Fragment key={section.label}>
                      <div style={{ gridColumn: '1 / -1', width: '100%', boxSizing: 'border-box', padding: '5px 10px', borderBottom: '1px solid #cbd5e1', color: '#475569', fontSize: '11px', fontWeight: 700 }}>
                        {section.label} · Q{section.startIdx + 1}–{section.endIdx}
                      </div>
                      {answers.slice(section.startIdx, section.endIdx).map((_, offset) => renderQuestion(section.startIdx + offset))}
                    </React.Fragment>
                  ))
                : answers.slice(group.startIdx, group.endIdx).map((_, offset) => renderQuestion(group.startIdx + offset))}
            </React.Fragment>
          )) : answers.map((_, index) => renderQuestion(index))}
        </div>
      </div>
    );
  }
}

export default withStyles(useStyles)(QuestionList);
