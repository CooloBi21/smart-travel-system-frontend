import API from './axios';

export const getEmailSummaryApi = async () => (await API.get('/platform/email-notifications/summary')).data;
export const getEmailNotificationsApi = async (params) => (await API.get('/platform/email-notifications', { params })).data;
export const getEmailNotificationApi = async (id) => (await API.get(`/platform/email-notifications/${id}`)).data;
export const retryEmailNotificationApi = async (id) => (await API.post(`/platform/email-notifications/${id}/retry`)).data;
