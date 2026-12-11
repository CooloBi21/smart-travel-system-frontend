import API from './axios';

export const getTravelStyleDisplay = async () => (await API.get('/travel-styles/display')).data;
export const getAdminTravelStyles = async () => (await API.get('/travel-styles/admin')).data;
export const createTravelStyle = async (body) => (await API.post('/travel-styles/admin', body)).data;
export const updateTravelStyle = async (code, body) => (await API.patch(`/travel-styles/admin/${encodeURIComponent(code)}`, body)).data;
export const deleteTravelStyle = async (code) => (await API.delete(`/travel-styles/admin/${encodeURIComponent(code)}`)).data;
