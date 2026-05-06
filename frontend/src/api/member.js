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

export function createMemberApi(source = {}) {
  const request = resolveRequest(source);

  return {
    getActivities: (query = {}) => request('/api/member/activities', { params: query }),
    getMyActivities: (query = {}) => request('/api/member/my-activities', { params: query }),
    getActivityDetail: (activityId) => request(`/api/member/activities/${activityId}`),
    getActivityFeedback: (activityId) => request(`/api/member/activities/${activityId}/feedback`),
    registerActivity: (activityId) =>
      request(`/api/member/activities/${activityId}/registrations`, { method: 'POST' }),
    cancelActivityRegistration: (activityId) =>
      request(`/api/member/activities/${activityId}/registrations`, { method: 'DELETE' }),
    signinActivity: (activityId, body) =>
      request(`/api/member/activities/${activityId}/signins`, {
        body,
        method: 'POST'
      }),
    submitActivityFeedback: (activityId, body) =>
      request(`/api/member/activities/${activityId}/feedback`, {
        body,
        method: 'POST'
      }),
    resubmitActivityFeedback: (activityId, body) =>
      request(`/api/member/activities/${activityId}/feedback/resubmit`, {
        body,
        method: 'POST'
    }),
    getPointsAccount: () => request('/api/member/points/account'),
    getPointsLedger: (query = {}) => request('/api/member/points/ledger', { params: query }),
    getRewards: (query = {}) => request('/api/member/rewards', { params: query }),
    getRewardDetail: (rewardId) => request(`/api/member/rewards/${rewardId}`),
    createRewardRedemption: (body) =>
      request('/api/member/reward-redemptions', {
        body,
        method: 'POST'
      }),
    getRewardRedemptions: (query = {}) =>
      request('/api/member/reward-redemptions', { params: query }),
    getRewardRedemptionDetail: (redemptionId) =>
      request(`/api/member/reward-redemptions/${redemptionId}`)
  };
}
