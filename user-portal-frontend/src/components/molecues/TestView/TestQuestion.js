import { withStyles } from "@material-ui/styles";
import { connect } from "react-redux";
import React from "react";
import { FormControl, FormControlLabel, RadioGroup, Radio, Typography, Box, Checkbox, FormGroup, Button, TextField } from "@material-ui/core";
import { selectedOptionAction } from "../../../redux/actions/takeTestAction";
import apis from "../../../helper/Apis";
import MathText from "../../atoms/MathText/MathText";

const parseMatchColumn = (bodyText) => {
  if (!bodyText) return null;
  const col1Match = /(?:Column|List)\s*[- ]?\s*I\s*:/i.exec(bodyText);
  const col2Match = /(?:Column|List)\s*[- ]?\s*II\s*:/i.exec(bodyText);
  const col1Index = col1Match ? col1Match.index : -1;
  const col2Index = col2Match ? col2Match.index : -1;
  if (col1Index === -1 || col2Index === -1) return null;
  
  const instruction = bodyText.substring(0, col1Index).trim();
  const col1Part = bodyText.substring(col1Index + col1Match[0].length, col2Index).trim();
  const col2Part = bodyText.substring(col2Index + col2Match[0].length).trim();
  
  const parseRows = (text) => {
    return text.split(/\n+/).map(line => line.trim()).filter(line => line.length > 0);
  };
  
  return {
    instruction,
    column1: parseRows(col1Part),
    column2: parseRows(col2Part)
  };
};

const getImageUrl = (path) => {
  if (!path || path === 'null' || path === 'undefined') return '';
  if (path.startsWith('http')) return path;
  return `${apis.BASE}${path}`;
};

const useStyles = (theme) => ({
  main: {
    display: "flex",
    flexDirection: "column",
    width: "100%",
    maxWidth: "100%",
  },
  headerInfo: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: "8px",
    borderBottom: "1px solid #e2e8f0",
    paddingBottom: "10px",
    marginBottom: "16px",
    [theme.breakpoints.down('xs')]: {
      paddingBottom: "8px",
      marginBottom: "12px",
    }
  },
  badgeRow: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    flexWrap: "wrap",
  },
  typeBadge: {
    backgroundColor: "#eef2ff",
    color: "#4338ca",
    fontWeight: 600,
    fontSize: "12px",
    padding: "3px 10px",
    borderRadius: "12px",
    [theme.breakpoints.down('xs')]: {
      fontSize: "11px",
      padding: "2px 8px",
    }
  },
  marksBadge: {
    backgroundColor: "#ecfdf5",
    color: "#047857",
    fontWeight: 700,
    fontSize: "12px",
    padding: "3px 10px",
    borderRadius: "12px",
    [theme.breakpoints.down('xs')]: {
      fontSize: "11px",
      padding: "2px 8px",
    }
  },
  questionNumberText: {
    fontWeight: "bold",
    fontSize: "18px",
    margin: 0,
    color: '#1e293b',
    [theme.breakpoints.down('xs')]: {
      fontSize: "16px",
    }
  },
  quebody: {
    marginBottom: "20px",
    fontSize: "17px",
    lineHeight: "1.6",
    color: "#1e293b",
    wordBreak: "break-word",
    overflowWrap: "anywhere",
    overflowX: "auto",
    '& img': {
      maxWidth: '100%',
      height: 'auto',
      borderRadius: '6px',
      marginTop: '8px',
    },
    '& svg': {
      maxWidth: '100%',
      height: 'auto',
    },
    [theme.breakpoints.down('xs')]: {
      marginBottom: "16px",
      fontSize: "15.5px",
      lineHeight: "1.55",
    }
  },
  options: {
    width: '100%'
  },
  optionLabel: {
    width: '100%',
    padding: '10px 14px',
    margin: 0,
    marginBottom: '10px',
    fontSize: "16px",
    border: '1px solid #e2e8f0',
    borderRadius: '10px',
    backgroundColor: '#ffffff',
    transition: 'all 0.15s ease',
    alignItems: 'flex-start',
    '& .MuiRadio-root, & .MuiCheckbox-root': {
      padding: '6px 9px',
      marginTop: '-2px',
    },
    '& .MuiFormControlLabel-label': {
      width: '100%',
      paddingTop: '4px',
      wordBreak: 'break-word',
      overflowWrap: 'anywhere',
    },
    '&:hover': {
      backgroundColor: '#f8fafc',
      borderColor: '#cbd5e1',
    },
    [theme.breakpoints.down('xs')]: {
      padding: '8px 10px',
      marginBottom: '8px',
      fontSize: "14.5px",
      borderRadius: '8px',
      '& .MuiRadio-root, & .MuiCheckbox-root': {
        padding: '4px 6px',
      },
      '& img': {
        maxHeight: '80px',
        maxWidth: '100%',
      }
    }
  },
  optionLabelSelected: {
    backgroundColor: '#eef2ff !important',
    borderColor: '#4338ca !important',
    boxShadow: '0 0 0 1px rgba(67, 56, 202, 0.25)',
  }
});

class TestQuestion extends React.Component {
  
  optionSelectHandler(event) {
    this.props.selectedOptionAction({
      index: this.props.question,
      ans: event.target.value
    });
  }

  handleMultipleSelect = (val) => {
    const { question, taketest } = this.props;
    let currentVal = taketest.answersheet.answers[parseInt(question)] || [];
    if (!Array.isArray(currentVal)) currentVal = [];
    
    if (currentVal.includes(val)) {
      currentVal = currentVal.filter(v => v !== val);
    } else {
      currentVal = [...currentVal, val];
    }
    this.props.selectedOptionAction({ index: question, ans: currentVal });
  }

  handleKeypad = (val) => {
    const { question, taketest } = this.props;
    let currentVal = taketest.answersheet.answers[parseInt(question)] || '';
    if (val === 'CLEAR') {
      currentVal = '';
    } else if (val === 'BACKSPACE') {
      currentVal = currentVal.toString().slice(0, -1);
    } else {
      currentVal = currentVal.toString() + val;
    }
    this.props.selectedOptionAction({ index: question, ans: currentVal });
  }

  render() {
    if(this.props.question !== undefined) {
      const { classes, taketest, question } = this.props;
      const que = taketest.questionid[question];
      if (!que) {
        return <div style={{ padding: '16px', color: '#64748b' }}>Loading question...</div>;
      }
      const rawValue = taketest.answersheet.answers[parseInt(question)];
      const selectValue = rawValue !== undefined ? rawValue : null;
      
      const marks = que.marks || 4;
      const totalQuestions = taketest.questionid ? taketest.questionid.length : 0;
      const typeLabel = que.questionType === 'NUMERICAL' ? 'Numerical' : que.questionType === 'MULTIPLE' ? 'Multiple Choice' : 'Single Choice';
      
      const renderLabel = (text, imgUrl, optionLabel) => (
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', width: '100%', flexWrap: 'wrap' }}>
          <strong style={{ marginRight: '4px', flexShrink: 0, color: '#334155' }}>{optionLabel}.</strong>
          <div style={{ flex: 1, minWidth: 0, wordBreak: 'break-word' }}>
            {typeof text === 'string' && text.trim() !== '' && <MathText text={text} />}
            {imgUrl && imgUrl !== 'null' && (
              <div style={{ marginTop: '6px' }}>
                <img src={getImageUrl(imgUrl)} alt="option" style={{ maxHeight: '100px', maxWidth: '100%', objectFit: 'contain' }} />
              </div>
            )}
          </div>
        </div>
      );

      const KeypadButton = ({ onClick, children }) => (
        <Button variant="outlined" style={{ minWidth: '56px', minHeight: '44px', margin: '4px', fontSize: '16px', fontWeight: 'bold' }} onClick={onClick}>
          {children}
        </Button>
      );

      const optionLetters = ['A', 'B', 'C', 'D'];

      return (
        <div className={classes.main}>
          <div className={classes.headerInfo}>
            <Typography variant="h6" className={classes.questionNumberText}>
              Question {parseInt(question) + 1}{totalQuestions > 0 ? ` / ${totalQuestions}` : ''}
            </Typography>
            <div className={classes.badgeRow}>
              <span className={classes.typeBadge}>{typeLabel}</span>
              <span className={classes.marksBadge}>+{marks} Marks</span>
            </div>
          </div>
          
          <div className={classes.quebody}>
            {(() => {
              if (que.body === ' ') return null;
              const matchData = parseMatchColumn(que.body);
              if (matchData) {
                return (
                  <div>
                    <p style={{ margin: 0, marginBottom: '12px' }}>
                      <MathText text={matchData.instruction} />
                    </p>
                    <div style={{ display: 'flex', gap: '12px', marginBottom: '16px', flexWrap: 'wrap', width: '100%' }}>
                      <div style={{ flex: 1, minWidth: '200px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px 14px' }}>
                        <div style={{ fontWeight: 'bold', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px', marginBottom: '8px', color: '#1e293b' }}>Column I</div>
                        {matchData.column1.map((item, idx) => (
                          <div key={idx} style={{ padding: '4px 0', fontSize: '14.5px', color: '#334155' }}>
                            <MathText text={item} />
                          </div>
                        ))}
                      </div>
                      <div style={{ flex: 1, minWidth: '200px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px 14px' }}>
                        <div style={{ fontWeight: 'bold', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px', marginBottom: '8px', color: '#1e293b' }}>Column II</div>
                        {matchData.column2.map((item, idx) => (
                          <div key={idx} style={{ padding: '4px 0', fontSize: '14.5px', color: '#334155' }}>
                            <MathText text={item} />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              }
              return <p style={{ margin: 0, marginBottom: '10px' }}><MathText text={que.body} /></p>;
            })()}
            {que.bodyImage && <img src={getImageUrl(que.bodyImage)} alt="Question" style={{ maxWidth: '100%', maxHeight: '300px', objectFit: 'contain' }} />}
          </div>
          
          {que.questionType === 'NUMERICAL' ? (
            <div style={{ marginTop: '12px' }}>
              <TextField 
                variant="outlined" 
                value={selectValue || ''} 
                disabled 
                style={{ marginBottom: '10px', backgroundColor: '#fff', width: '100%', maxWidth: '220px' }} 
                inputProps={{ style: { textAlign: 'center', fontSize: '20px', color: '#000', fontWeight: 'bold' } }}
              />
              <div style={{ display: 'flex', flexDirection: 'column', width: '100%', maxWidth: '220px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <KeypadButton onClick={() => this.handleKeypad('7')}>7</KeypadButton>
                  <KeypadButton onClick={() => this.handleKeypad('8')}>8</KeypadButton>
                  <KeypadButton onClick={() => this.handleKeypad('9')}>9</KeypadButton>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <KeypadButton onClick={() => this.handleKeypad('4')}>4</KeypadButton>
                  <KeypadButton onClick={() => this.handleKeypad('5')}>5</KeypadButton>
                  <KeypadButton onClick={() => this.handleKeypad('6')}>6</KeypadButton>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <KeypadButton onClick={() => this.handleKeypad('1')}>1</KeypadButton>
                  <KeypadButton onClick={() => this.handleKeypad('2')}>2</KeypadButton>
                  <KeypadButton onClick={() => this.handleKeypad('3')}>3</KeypadButton>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <KeypadButton onClick={() => this.handleKeypad('-')}>-</KeypadButton>
                  <KeypadButton onClick={() => this.handleKeypad('0')}>0</KeypadButton>
                  <KeypadButton onClick={() => this.handleKeypad('.')}>.</KeypadButton>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', gap: '8px' }}>
                  <Button variant="contained" color="secondary" style={{ flex: 1 }} onClick={() => this.handleKeypad('BACKSPACE')}>Del</Button>
                  <Button variant="contained" color="default" style={{ flex: 1 }} onClick={() => this.handleKeypad('CLEAR')}>Clear</Button>
                </div>
              </div>
            </div>
          ) : que.questionType === 'MULTIPLE' ? (
            <FormControl component="fieldset" className={classes.options}>
              <FormGroup>
                {optionLetters.map((letter, idx) => {
                  const optVal = que.options && que.options[idx];
                  const isChecked = Array.isArray(selectValue) && selectValue.includes(optVal);
                  return (
                    <FormControlLabel
                      key={idx}
                      className={`${classes.optionLabel} ${isChecked ? classes.optionLabelSelected : ''}`}
                      control={
                        <Checkbox
                          color="primary"
                          checked={isChecked}
                          onChange={() => this.handleMultipleSelect(optVal)}
                        />
                      }
                      label={renderLabel(optVal, que.optionImages && que.optionImages[idx], letter)}
                    />
                  );
                })}
              </FormGroup>
            </FormControl>
          ) : (
            <FormControl component="fieldset" className={classes.options}>
              <RadioGroup aria-label="answer" name="answer" value={selectValue !== null ? selectValue : ''} onChange={(event) => this.optionSelectHandler(event)}>
                {optionLetters.map((letter, idx) => {
                  const optVal = que.options && que.options[idx];
                  const isSelected = selectValue === optVal;
                  return (
                    <FormControlLabel
                      key={idx}
                      className={`${classes.optionLabel} ${isSelected ? classes.optionLabelSelected : ''}`}
                      value={optVal}
                      control={<Radio color="primary" />}
                      label={renderLabel(optVal, que.optionImages && que.optionImages[idx], letter)}
                    />
                  );
                })}
              </RadioGroup>
            </FormControl>
          )}
        </div>
      );
    } else {
      return <div>Question is undefined</div>;
    }
  }
}

const mapStatetoProps = state => ({
  taketest: state.takeTestDetails
});

export default withStyles(useStyles)(connect(mapStatetoProps, {
  selectedOptionAction
})(TestQuestion));
