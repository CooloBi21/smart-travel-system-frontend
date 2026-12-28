import API from './axios';
export const submitPartner = async data => (await API.post('/partners/applications',data)).data;
export const getMyPartnerApplication = async () => (await API.get('/partners/my-application')).data;
export const activateMyPartnerApplication = async data => (await API.post('/partners/activate-my-application',data)).data;
export const activatePartner = async data => (await API.post('/partners/activate',data)).data;
export const listPartnerApplications = async (status,before) => (await API.get('/partners/applications',{params:{status:status||undefined,before:before||undefined}})).data;
export const getApplicationEvents = async id => (await API.get('/partners/applications/'+id+'/events')).data;
export const decidePartner = async (id,data) => (await API.post('/partners/applications/'+id+'/decision',data)).data;
export const resendPartner = async id => (await API.post('/partners/applications/'+id+'/resend')).data;
export const getPartnerContacts = async id => (await API.get('/partners/companies/'+id+'/contact')).data;
export const sendPartnerContact = async (id,data) => (await API.post('/partners/companies/'+id+'/contact',data)).data;
export const getMyPartnerContacts = async () => (await API.get('/partners/my-contact')).data;
export const partnerError = error => {
  const message=error.response?.data?.message || error.message || 'Không thể thực hiện yêu cầu.';
  return Array.isArray(message)?message.join(', '):String(message);
};
