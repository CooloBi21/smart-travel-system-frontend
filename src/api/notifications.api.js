import API from './axios';

export const getNotifications = async (page = 1) =>
  (await API.get('/notifications', { params: { page } })).data;
export const markNotificationRead = async (id) =>
  (await API.patch(`/notifications/${id}/read`)).data;
export const markAllNotificationsRead = async () =>
  (await API.patch('/notifications/read-all')).data;
