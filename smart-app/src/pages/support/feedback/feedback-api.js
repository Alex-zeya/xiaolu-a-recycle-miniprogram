import { postRequest } from '@/lib/smart-request';

export const feedbackApi = {
  addFeedback: (params) => postRequest('/xhg/customer-app/feedback-add', params),
  listFeedback: (params) => postRequest('/xhg/customer-app/feedback-list', params),
};
