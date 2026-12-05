import API from './axios';

export const listFavorites = async () => (await API.get('/favorites')).data;
export const getFavorite = async (id) => (await API.get(`/favorites/${id}`)).data;
export const addFavorite = async (id) => (await API.post(`/favorites/${id}`)).data;
export const removeFavorite = async (id) => (await API.delete(`/favorites/${id}`)).data;
