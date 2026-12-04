import apis from "../../helper/Apis";
import { ActionTypes } from "../action-types";
import Auth from "../../helper/Auth";
import axios from "axios";


export const loginRequestAction = (details) => {
  return async(dispatch) => {
    try {
      const response = await axios.post(apis.BASE + apis.LOGIN, details, { timeout: 15000 });
      if (response.data.success) {
        Auth.storeToken(response.data.token);
        dispatch({
          type: ActionTypes.LOGIN,
          payload: {
            isLoggedIn: true,
            userDetails: response.data.user
          }
        });
        return true;
      }

      Auth.deleteToken();
      dispatch({
        type: ActionTypes.SET_ALERT,
        payload: {
          isAlert: true,
          title: "Login Failed",
          type: "error",
          message: response.data.message
        }
      });
      return false;
    } catch (error) {
      const message = error.code === "ECONNABORTED"
        ? "The login service took too long to respond. Please try again."
        : `Unable to connect to the login service at ${apis.BASE}. Make sure the backend server is running.`;
      dispatch({
        type: ActionTypes.SET_ALERT,
        payload: {
          isAlert: true,
          title: "Connection Failed",
          type: "error",
          message
        }
      });
      return false;
    }
  }
}


export const logoutUser = ()=> dispatch =>{
  Auth.deleteToken();
  dispatch({
     type : ActionTypes.LOGOUT,
     payload : 'Manual Logout'
  })
}

export const getUserDetails = () => {
  return async(dispatch) => {
    dispatch({ type: ActionTypes.GET_USER_DETAILS });
    try {
      const response = await axios.get(apis.BASE + apis.GET_USER_DETAILS, {
        headers: { 'Authorization': `Bearer ${Auth.retriveToken()}` }
      });
      if (response.data.success) {
        dispatch({
          type: ActionTypes.LOGIN,
          payload: { isLoggedIn: true, userDetails: response.data.user }
        });
      } else {
        Auth.deleteToken();
        dispatch({ type: ActionTypes.LOGOUT });
      }
    } catch (err) {
      Auth.deleteToken();
      dispatch({ type: ActionTypes.LOGOUT });
    }
  }
}
