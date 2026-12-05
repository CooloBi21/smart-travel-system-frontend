import API from './axios';

export const getPublicToursApi = async () => {
  const response = await API.get('/tours/public');

  return response.data;
};

export const getPublicTourApi = async (
  companySlug,
  tourSlug,
) => {
  const response = await API.get(
    `/tours/public/${companySlug}/${tourSlug}`,
  );

  return response.data;
};

export const getPublicDeparturesApi = async (
  companySlug,
  tourSlug,
) => {
  const response = await API.get(
    `/tours/public/${companySlug}/${tourSlug}/departures`,
  );

  return response.data;
};

export const getPublicTourItineraryApi = async (
  companySlug,
  tourSlug,
) => {
  const response = await API.get(
    `/tours/public/${companySlug}/${tourSlug}/itinerary`,
  );

  return response.data;
};

export const getPublicTourServicesApi = async (
  companySlug,
  tourSlug,
) => {
  const response = await API.get(
    `/tours/public/${companySlug}/${tourSlug}/services`,
  );

  return response.data;
};

export const getPublicTourImagesApi = async (companySlug, tourSlug) => {
  const response = await API.get(
    `/tours/public/${companySlug}/${tourSlug}/images`,
  );
  return response.data;
};

export const getMyToursApi = async () => {
  const response = await API.get('/tours/mine');

  return response.data;
};

export const getMyTourApi = async (tourId) => {
  const response = await API.get(
    `/tours/mine/${tourId}`,
  );

  return response.data;
};

export const getMyTourItineraryApi = async (tourId) => {
  const response = await API.get(
    `/tours/mine/${tourId}/itinerary`,
  );

  return response.data;
};

export const replaceMyTourItineraryApi = async (
  tourId,
  days,
) => {
  const response = await API.put(
    `/tours/mine/${tourId}/itinerary`,
    { days },
  );

  return response.data;
};

export const getMyTourServicesApi = async (tourId) => {
  const response = await API.get(
    `/tours/mine/${tourId}/services`,
  );

  return response.data;
};

export const replaceMyTourServicesApi = async (
  tourId,
  services,
) => {
  const response = await API.put(
    `/tours/mine/${tourId}/services`,
    { services },
  );

  return response.data;
};

export const getMyTourImagesApi = async (tourId) => {
  const response = await API.get(`/tours/mine/${tourId}/images`);
  return response.data;
};

export const replaceMyTourImagesApi = async (tourId, images) => {
  const response = await API.put(`/tours/mine/${tourId}/images`, { images });
  return response.data;
};

export const createTourApi = async (payload) => {
  const response = await API.post(
    '/tours',
    payload,
  );

  return response.data;
};

export const updateMyTourApi = async (
  tourId,
  payload,
) => {
  const response = await API.patch(
    `/tours/mine/${tourId}`,
    payload,
  );

  return response.data;
};

export const publishMyTourApi = async (tourId) => {
  const response = await API.patch(
    `/tours/mine/${tourId}/publish`,
  );

  return response.data;
};

export const pauseMyTourApi = async (tourId) => {
  const response = await API.patch(
    `/tours/mine/${tourId}/pause`,
  );

  return response.data;
};

export const archiveMyTourApi = async (tourId) => {
  const response = await API.patch(
    `/tours/mine/${tourId}/archive`,
  );

  return response.data;
};
