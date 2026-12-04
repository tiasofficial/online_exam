import { ActionTypes } from "../action-types";

const initialState = {
  isLoggedIn : false,
  userDetails : {},
  authLoading: false
}

export const loginUserReducer = (state = initialState,{type,payload})=>{
  switch(type) {
    case ActionTypes.LOGIN:
      return {...state,isLoggedIn:payload.isLoggedIn,userDetails:payload.userDetails,authLoading:false};
    case ActionTypes.GET_USER_DETAILS:
      return {...state,authLoading:true};
    case ActionTypes.LOGOUT:
      return initialState;
    default :
      return state;
  }
}
