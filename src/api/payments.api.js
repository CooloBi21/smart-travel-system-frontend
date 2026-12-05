import API from './axios';

export const createPaymentApi = async (payload) =>
  (await API.post('/payments', payload)).data;

export const simulatePaymentApi = async (paymentId, result) =>
  (
    await API.post(`/payments/${paymentId}/simulate`, {
      result,
    })
  ).data;

export const createVnpayPaymentApi = async (payload) =>
  (await API.post('/payments/vnpay/create', payload)).data;

export const reconcileVnpayPaymentApi = async (paymentId) =>
  (await API.post(`/payments/${paymentId}/vnpay/reconcile`)).data;
