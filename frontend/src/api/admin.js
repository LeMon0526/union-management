import { createHttpClient } from './http.js';

function resolveRequest(source) {
  if (typeof source === 'function') {
    return source;
  }

  const { baseUrl = '', fetchImpl, getUserId, userId } = source ?? {};

  return createHttpClient({
    baseUrl,
    fetchImpl,
    getUserId: typeof getUserId === 'function' ? getUserId : () => userId
  });
}

export function createAdminApi(source = {}) {
  const request = resolveRequest(source);

  return {
    getActivities: (query = {}) => request('/api/admin/activities', { params: query }),
    getActivityDetail: (activityId) => request(`/api/admin/activities/${activityId}`),
    createActivity: (body) =>
      request('/api/admin/activities', {
        body,
        method: 'POST'
      }),
    updateActivity: (activityId, body) =>
      request(`/api/admin/activities/${activityId}`, {
        body,
        method: 'PUT'
      }),
    getActivityRegistrations: (activityId, query = {}) =>
      request(`/api/admin/activities/${activityId}/registrations`, { params: query }),
    exportActivityRegistrations: (activityId, query = {}) =>
      request(`/api/admin/activities/${activityId}/registrations/export`, {
        params: query,
        responseType: 'blobWithResponse'
      }),
    getActivitySignins: (activityId, query = {}) =>
      request(`/api/admin/activities/${activityId}/signins`, { params: query }),
    getPointsRules: () => request('/api/admin/points/rules'),
    updatePointsRule: (ruleCode, body) =>
      request(`/api/admin/points/rules/${ruleCode}`, {
        body,
        method: 'PUT'
      }),
    getPointsLedger: (query = {}) => request('/api/admin/points/ledger', { params: query }),
    getRewards: (query = {}) => request('/api/admin/rewards', { params: query }),
    getRewardDetail: (rewardId) => request(`/api/admin/rewards/${rewardId}`),
    createReward: (body) =>
      request('/api/admin/rewards', {
        body,
        method: 'POST'
      }),
    updateReward: (rewardId, body) =>
      request(`/api/admin/rewards/${rewardId}`, {
        body,
        method: 'PUT'
      }),
    getActivityFeedbacks: (activityId, query = {}) =>
      request(`/api/admin/activities/${activityId}/feedbacks`, { params: query }),
    getFeedbackDetail: (feedbackId) => request(`/api/admin/feedbacks/${feedbackId}`),
    approveFeedback: (feedbackId) =>
      request(`/api/admin/feedbacks/${feedbackId}/approve`, {
        method: 'POST'
      }),
    rejectFeedback: (feedbackId, body) =>
      request(`/api/admin/feedbacks/${feedbackId}/reject`, {
        body,
        method: 'POST'
      }),
    getRewardRedemptions: (query = {}) =>
      request('/api/admin/reward-redemptions', { params: query }),
    getRewardRedemptionDetail: (redemptionId) =>
      request(`/api/admin/reward-redemptions/${redemptionId}`),
    approveRewardRedemption: (redemptionId) =>
      request(`/api/admin/reward-redemptions/${redemptionId}/approve`, {
        method: 'POST'
      }),
    rejectRewardRedemption: (redemptionId, body) =>
      request(`/api/admin/reward-redemptions/${redemptionId}/reject`, {
        body,
        method: 'POST'
      }),
    shipRewardRedemption: (redemptionId, body) =>
      request(`/api/admin/reward-redemptions/${redemptionId}/ship`, {
        body,
        method: 'POST'
      })
  };
}
