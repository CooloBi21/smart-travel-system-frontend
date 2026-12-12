import API from './axios';

export const recordBehaviorApi = (action, tourId) =>
  API.post('/behavior', tourId ? { action, tourId } : { action });
