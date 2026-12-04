import React from "react";
import "./studentPortal.css";
import { connect } from "react-redux";
import LogoutButton from "../../atoms/LogoutButton/LogoutButton";
import Auth from "../../../helper/Auth";
import { Navigate } from "react-router-dom";
import { getUserDetails } from "../../../redux/actions/loginAction";
import { Drawer, Typography, withStyles, AppBar, Toolbar, List, ListItem, ListItemText, ListItemIcon, Hidden, IconButton } from "@material-ui/core";
import MenuIcon from "@material-ui/icons/Menu";
import DashboardRoundedIcon from "@material-ui/icons/DashboardRounded";
import AssignmentRoundedIcon from "@material-ui/icons/AssignmentRounded";
import EventAvailableRoundedIcon from "@material-ui/icons/EventAvailableRounded";
import AssignmentTurnedInRoundedIcon from "@material-ui/icons/AssignmentTurnedInRounded";
import LockRoundedIcon from "@material-ui/icons/LockRounded";
import AlertBox from '../../atoms/Alertbox/AlertBox';
import TestDetailsStudent from "../../templates/TestDetails/TestDetailsStudent";
import UpcomingStudentTestsDetails from "../../templates/TestDetails/UpcomingStudentTestsDetails";
import CompletedTestsDetailsStudent from "../../templates/TestDetails/CompletedTestsDetailsStudent";
import StudentDashboard from "../../templates/StudentDashboard/StudentDashboard";
import ChangePassword from "../../templates/ChangePassword/ChangePassword";
import SessionLoading from "../../atoms/SessionLoading/SessionLoading";

const drawerWidth = 252
const appbarHeight = 72

const useStyles = (theme)=>({
  drawer : {
    width : drawerWidth,
    height : `calc(100% - ${appbarHeight}px)`,
    top : appbarHeight
  },
  drawerPaper : {
    width : drawerWidth,
    height : `calc(100% - ${appbarHeight}px)`,
    top : appbarHeight,
    overflowX: 'hidden'
  },
  flex : {
    display : 'flex'
  },
  content : {
    flexGrow: 1,
    padding: theme.spacing(3),
    width: '100%',
    [theme.breakpoints.up('md')]: {
      maxWidth: `calc(100% - ${drawerWidth}px)`
    },
    [theme.breakpoints.down('sm')]: {
      maxWidth: '100%',
      padding: theme.spacing(2),
    },
    [theme.breakpoints.down('xs')]: {
      padding: theme.spacing(1.5),
    }
  },
  addHeight : theme.mixins.toolbar,
  title : {
    flexGrow : 1
  },
  appbar : {
    height : appbarHeight,
    zIndex: theme.zIndex.drawer + 1,
    [theme.breakpoints.down('sm')]: {
      height: 64,
    },
    [theme.breakpoints.down('xs')]: {
      height: 58,
    }
  },
  menuButton: {
    marginRight: theme.spacing(1),
    color: '#fff',
  },
  nav: {
    [theme.breakpoints.up('md')]: {
      width: drawerWidth,
      flexShrink: 0,
    },
  }
})

class StudentHomepage extends React.Component{
  constructor(props) {
    super(props);
    this.state = {
      content:(<StudentDashboard/>),
      menuList:[{
        title:'Home Dashboard',
        icon: <DashboardRoundedIcon />,
        content:(<StudentDashboard/>)
      },{
        title : 'View All tests',
        icon: <AssignmentRoundedIcon />,
        content:<TestDetailsStudent/>
      },{
        title : 'Upcoming Tests',
        icon: <EventAvailableRoundedIcon />,
        content:<UpcomingStudentTestsDetails/>
      },{
        title : 'Completed Tests',
        icon: <AssignmentTurnedInRoundedIcon />,
        content : <CompletedTestsDetailsStudent/>
      },{
        title : 'Change Password',
        icon: <LockRoundedIcon />,
        content : <ChangePassword/>
      }],
      mobileOpen: false,
      activeMenuIndex: 0
    }
  }

  handleDrawerToggle = () => {
    this.setState({ mobileOpen: !this.state.mobileOpen });
  };

  componentDidMount() {
    const token = Auth.retriveToken();
    if (token && token !== 'undefined' && !this.props.user.isLoggedIn && !this.props.user.authLoading) {
      this.props.getUserDetails();
    }
  }

  onMenuItemClick(content, activeMenuIndex) {
    this.setState({
      ...this.state,
      content: content,
      activeMenuIndex,
      mobileOpen: false
    })
  }

  render(){
    if(!Auth.retriveToken() || Auth.retriveToken()==='undefined'){
      return (<Navigate to='/'/>);
    } else if(!this.props.user.isLoggedIn) {
      return (<SessionLoading/>);
    } else if(this.props.user.userDetails.type !== 'STUDENT') {
      return (<Navigate to='/'/>);
    }
    return(
      <div className="student-portal" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <div style={{ flex: 1 }}>
        <div>
          <AppBar
            elevation={0}
            className={`${this.props.classes.appbar} student-appbar`}
          >
            <Toolbar className="student-toolbar">
              <IconButton
                color="inherit"
                aria-label="open drawer"
                edge="start"
                onClick={this.handleDrawerToggle}
                className={`${this.props.classes.menuButton} student-menu-button`}
              >
                <MenuIcon />
              </IconButton>
              <div className="student-brand">
                <div className="student-brand-mark">EP</div>
                <Typography variant='h5' className="student-brand-title">Exam Portal</Typography>
              </div>
              <Hidden smDown>
                <div className="student-greeting">Welcome back, {this.props.user.userDetails.username}</div>
              </Hidden>
            </Toolbar>
          </AppBar>
          <div className={`${this.props.classes.addHeight} student-toolbar-spacer`}></div>
        </div>
        <div className={`${this.props.classes.flex} student-body`}>
          <nav className={this.props.classes.nav} aria-label="mailbox folders">
            <Hidden mdUp implementation="css">
              <Drawer
                variant="temporary"
                anchor="left"
                open={this.state.mobileOpen}
                onClose={this.handleDrawerToggle}
                classes={{ paper: `${this.props.classes.drawerPaper} student-drawer-paper` }}
                ModalProps={{ keepMounted: true }}
              >
                <List className="student-nav-list">
                  {this.state.menuList.map((item,index)=>(
                    <ListItem button key={index} selected={this.state.activeMenuIndex === index} className="student-nav-item" onClick={()=>(this.onMenuItemClick(item.content, index))}>
                      <ListItemIcon>{item.icon}</ListItemIcon>
                      <ListItemText primary={item.title}/>
                    </ListItem>
                  ))}
                  <div className="student-nav-spacer" />
                  <ListItem className="student-nav-item">
                  <LogoutButton/>
                  </ListItem>
                </List>
              </Drawer>
            </Hidden>
            <Hidden smDown implementation="css">
              <Drawer
                className={this.props.classes.drawer}
                variant="permanent"
                anchor="left"
                classes= { {paper:`${this.props.classes.drawerPaper} student-drawer-paper`}}
              >
                <List className="student-nav-list">
                  {this.state.menuList.map((item,index)=>(
                    <ListItem button key={index} selected={this.state.activeMenuIndex === index} className="student-nav-item" onClick={()=>(this.onMenuItemClick(item.content, index))}>
                      <ListItemIcon>{item.icon}</ListItemIcon>
                      <ListItemText primary={item.title}/>
                    </ListItem>
                  ))}
                  <div className="student-nav-spacer" />
                  <ListItem className="student-nav-item">
                  <LogoutButton/>
                  </ListItem>
                </List>
              </Drawer>
            </Hidden>
          </nav>
          <div className={`${this.props.classes.content} student-content`}>
            
          <AlertBox></AlertBox>
          {this.state.content}
            
          </div>
        </div>
        </div>
        <div className="student-footer" style={{ zIndex: 1201, position: 'relative' }}>
          Designed and developed by <a href="https://www.tiastech.in/" target="_blank" rel="noopener noreferrer" style={{textDecoration: 'none', color: '#007bff'}}>TIAS</a>
        </div>
      </div>
    )
  }
}

const mapStatetoProps = state => ({
  user:state.user
})

export default withStyles(useStyles)(connect(mapStatetoProps,{
  getUserDetails
})(StudentHomepage));
