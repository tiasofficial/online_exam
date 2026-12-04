import { notification } from 'antd';

export default function Alert(s='warning',h,b) {
  const options = {
    message: h,
    description: <div>{b}</div>,
    duration: s === 'error' || s === 'warning' ? 7 : 5,
    placement: 'topRight'
  };

  if (s === 'success') return notification.success(options);
  if (s === 'error') return notification.error(options);
  if (s === 'warning') return notification.warning(options);
  return notification.info(options);
}
