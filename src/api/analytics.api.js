import API from './axios';

export const getPlatformAnalyticsApi = async () => {
  const response = await API.get('/analytics/platform');

  return response.data;
};

export const getCompanyAnalyticsApi = async () => {
  const response = await API.get('/analytics/company');

  return response.data;
};

export const getPlatformForecastApi = async () => {
  const response = await API.get('/analytics/platform/forecast');
  return response.data;
};

export const getCompanyForecastApi = async () => {
  const response = await API.get('/analytics/company/forecast');
  return response.data;
};
