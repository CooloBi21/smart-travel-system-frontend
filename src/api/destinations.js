import API from './axios';

export const listAdminDestinations = () => API.get('/destinations/admin');
export const createDestination = (body) => API.post('/destinations/admin', body);
export const updateDestination = (id, body) => API.patch(`/destinations/admin/${id}`, body);
export const deleteDestination = (id) => API.delete(`/destinations/admin/${id}`);
