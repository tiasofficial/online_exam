import React from 'react';
import '../studentHomepage/studentPortal.css';
import AlertBox from '../../atoms/Alertbox/AlertBox';
import StudentRegisterForm from '../../templates/studentRegisterForm/studentRegisterForm';
import { Button } from '@material-ui/core';
import { AppBar, Toolbar, Typography, withStyles } from '@material-ui/core';
import { Navigate } from 'react-router-dom';

const useStyles = (theme) => ({
  addHeight : theme.mixins.toolbar,
  title : {
    flexGrow : 1
  },
  main : {
    textAlign : 'center',
    paddingTop : '5%'
  }
})

class StudentRegisterPage extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      gotoHome: false
    }
  }

  onHomeClick() {
    this.setState({
      ...this.state,
      gotoHome : true
    })
  }

  render() {
    if(this.state.gotoHome) {
      return (<Navigate to='/'/>)
    }
    return(
      <div className="student-portal student-register-portal">
          <AppBar
          elevation={0}
          className={`${this.props.classes.appbar} student-appbar`}
          >
            <Toolbar className="student-toolbar">
                  <div className="student-brand">
                    <div className="student-brand-mark">EP</div>
                    <Typography variant='h5' className="student-brand-title">Student registration</Typography>
                  </div>
                  <Typography variant='h6'>
                    <Button variant="contained" className={this.props.classes.endtestbtn} onClick={()=>(this.onHomeClick())}>Back to sign in</Button>
                  </Typography>
            </Toolbar>
          </AppBar>
          <div className={`${this.props.classes.addHeight} student-toolbar-spacer`}></div>
          <div className={`${this.props.classes.main} student-register-content`}>
          <AlertBox/>
          <StudentRegisterForm/>
          </div>
        </div>
    )
  }
}


export default withStyles(useStyles)(StudentRegisterPage);

