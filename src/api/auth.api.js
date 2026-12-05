import API from './axios';

export const loginApi = async (email, password) => {
  const response = await API.post('/auth/login', {
    email,
    password,
  });

  return response.data;
};

export const registerApi = async (payload) => {
  const response = await API.post('/auth/register', payload);

  return response.data;
};

export const getMeApi = async () => {
  const response = await API.get('/auth/me');

  return response.data;
};

export const updateMyProfileApi = async (payload) => {
  const response = await API.patch('/auth/me', payload);
  return response.data;
};

export const changeMyPasswordApi = async (payload) => {
  const response = await API.patch('/auth/me/password', payload);
  return response.data;
};
