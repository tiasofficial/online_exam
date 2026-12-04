import React from 'react';
import Alert from '@material-ui/lab/Alert';
import AlertTitle from '@material-ui/lab/AlertTitle';
import { connect } from 'react-redux';
import { clearAlert } from '../../../redux/actions/alertAction';


class AlertBox extends React.Component {
  componentDidMount() {
    this.scheduleDismissal();
  }

  componentDidUpdate(previousProps) {
    if (previousProps.alertDetails !== this.props.alertDetails) {
      this.scheduleDismissal();
    }
  }

  componentWillUnmount() {
    window.clearTimeout(this.dismissalTimer);
  }

  scheduleDismissal = () => {
    window.clearTimeout(this.dismissalTimer);
    if (!this.props.alertDetails.isAlert) return;

    const delay = this.props.alertDetails.type === 'error' ? 7000 : 5000;
    this.dismissalTimer = window.setTimeout(() => {
      this.props.clearAlert();
    }, delay);
  }

  render() {
    if(this.props.alertDetails.isAlert) {
      return(
        <div style={{ position: 'fixed', top: 20, left: '50%', transform: 'translateX(-50%)', zIndex: 9999, width: '80%', maxWidth: '600px' }}>
          <Alert severity={this.props.alertDetails.type} onClose={this.props.clearAlert}>
             <AlertTitle>{this.props.alertDetails.title}</AlertTitle>
          {this.props.alertDetails.message}
          </Alert>
        </div>)
    }
    else {

      return(<div></div>)
    }
  }
}

const mapStatetoProps = state => ({
  alertDetails : state.alertDetails
})

export default connect(mapStatetoProps,{
  clearAlert
})(AlertBox);
