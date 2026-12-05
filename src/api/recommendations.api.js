import API from './axios';

export const getRecommendationsApi = async (limit = 10) => {
  const response = await API.get('/recommendations', { params: { limit } });

  return response.data;
};

export const getPreferencesApi = async () =>
  (await API.get('/recommendations/preferences')).data;

export const updatePreferencesApi = async (payload) =>
  (await API.patch('/recommendations/preferences', payload)).data;
