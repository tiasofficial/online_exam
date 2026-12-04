import React from "react";
import { connect } from "react-redux";
import LogoutButton from "../../atoms/LogoutButton/LogoutButton";
import Auth from "../../../helper/Auth";
import { Navigate } from "react-router-dom";
import { getUserDetails} from "../../../redux/actions/loginAction";
import AlertBox from '../../atoms/Alertbox/AlertBox';
import { Drawer, Typography, withStyles, AppBar, Toolbar, List, ListItem, ListItemText, IconButton } from "@material-ui/core";
import MenuIcon from "@material-ui/icons/Menu";
import QuestionDetails from "../../templates/QuestionDetails/questionDetails";
import CreateTestForm from "../../templates/CreateTestForm/CreateTestForm";
import TestDetails from "../../templates/TestDetails/TestDetails";
import ClassManagement from "../../templates/ClassManagement/ClassManagement";
import TeacherDashboard from "../../templates/TeacherDashboard/TeacherDashboard";
import SessionLoading from "../../atoms/SessionLoading/SessionLoading";

import './teacherPortal.css';

const drawerWidth = 248
const appbarHeight = 64

const useStyles = (theme)=>({
  drawer : {
    width : drawerWidth,
    flexShrink: 0
  },
  drawerPaper : {
    width : drawerWidth,
    boxSizing: 'border-box'
  },
  flex : {
    display : 'flex'
  },
  content : {
    flexGrow: 1,
    minWidth: 0,
    width: `calc(100% - ${drawerWidth}px)`,
    padding: theme.spacing(3)
  },
  addHeight : theme.mixins.toolbar,
  title : {
    flexGrow : 1
  },
  appbar : {
    minHeight : appbarHeight
  }
})

class TeacherHomepage extends React.Component{
  constructor(props) {
    super(props);
    this.state = {
      content: <TeacherDashboard/>,
      selectedMenu: 0,
      mobileMenuOpen: false,
      isMobile: typeof window !== 'undefined' && window.innerWidth <= 820,
      menuList : [{
        title:'Home',
        content: <TeacherDashboard/>
      },{
        title: 'Questions',
        content:<QuestionDetails/>
      },{
        title: 'Create Test',
        content: <CreateTestForm/>
      },{
        title : 'View Tests',
        content : <TestDetails/>
      },{
        title: 'Class Management',
        content: <ClassManagement/>
      }]
    }
  }

  componentDidMount() {
    window.addEventListener('resize', this.handleResize);
    const token = Auth.retriveToken();
    if (token && token !== 'undefined' && !this.props.user.isLoggedIn && !this.props.user.authLoading) {
      this.props.getUserDetails();
    }
  }

  componentWillUnmount() {
    window.removeEventListener('resize', this.handleResize);
  }

  handleResize = () => {
    const isMobile = window.innerWidth <= 820;
    this.setState({ isMobile, mobileMenuOpen: isMobile ? this.state.mobileMenuOpen : false });
  }

  onMenuItemClick(content, selectedMenu) {
    this.setState({ content, selectedMenu, mobileMenuOpen: false });
  }

  render(){
    if(!Auth.retriveToken() || Auth.retriveToken()==='undefined'){
      return (<Navigate to='/'/>);
    } else if(!this.props.user.isLoggedIn) {
      return (<SessionLoading/>);
    } else if(this.props.user.userDetails.type !== 'TEACHER') {
      return (<Navigate to='/'/>);
    }
    return(
      <div className="teacher-portal">
        <div className="teacher-portal-main">
            <AppBar
              elevation={0}
              className={`${this.props.classes.appbar} teacher-portal-appbar`}
            >
              <Toolbar>
                {this.state.isMobile && (
                  <IconButton className="teacher-mobile-menu-button" color="inherit" aria-label="Open navigation" onClick={() => this.setState({ mobileMenuOpen: true })}>
                    <MenuIcon />
                  </IconButton>
                )}
                <Typography variant='h6' className={this.props.classes.title}>Teacher Portal</Typography>
                <Typography className="teacher-portal-welcome">Welcome, {this.props.user.userDetails.username}</Typography>
              </Toolbar>
            </AppBar>
            <div className={`${this.props.classes.addHeight} teacher-portal-spacer`}></div>
            <Drawer
              className={`${this.props.classes.drawer} teacher-portal-drawer`}
              variant={this.state.isMobile ? "temporary" : "permanent"}
              open={this.state.isMobile ? this.state.mobileMenuOpen : true}
              onClose={() => this.setState({ mobileMenuOpen: false })}
              anchor="left"
              classes={{ paper: `${this.props.classes.drawerPaper} teacher-portal-nav` }}
            >
              <div className="teacher-nav-brand"><span className="teacher-nav-mark">T</span><div><strong>TIAS Exam Portal</strong><small>Teacher workspace</small></div></div>
              <Typography className="teacher-nav-label">WORKSPACE</Typography>
              <List>
                {this.state.menuList.map((item,index)=>(
                  <ListItem button key={index} selected={this.state.selectedMenu === index} className="teacher-nav-item" onClick={()=>(this.onMenuItemClick(item.content, index))}>
                    <ListItemText primary={item.title}/>
                  </ListItem>
                ))}
                <ListItem>
                <LogoutButton/>
                </ListItem>
              </List>
            </Drawer>
            <main className={`${this.props.classes.content} teacher-portal-content`}>
              
              <AlertBox></AlertBox>
              {this.state.content}
              
            </main>
        </div>
        <div className="teacher-portal-footer">
          Designed and developed by <a href="https://www.tiastech.in/" target="_blank" rel="noopener noreferrer">TIAS</a>
        </div>
      </div>
    )
  }
}

const mapStatetoProps = state => ({
  user:state.user
})

export default withStyles(useStyles) (connect(mapStatetoProps,{
  getUserDetails
})(TeacherHomepage));
