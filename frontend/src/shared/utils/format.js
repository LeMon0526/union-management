const dateTimeFormatter = new Intl.DateTimeFormat('zh-CN', {
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  month: 'numeric'
});

const signupStatusLabels = {
  closed: '报名关闭',
  open: '报名中'
};

const registrationStatusLabels = {
  null: '未报名',
  not_registered: '未报名',
  registered: '已报名',
  signed_in: '已签到'
};

const feedbackReviewStatusLabels = {
  approved: '已通过',
  pending: '待审核',
  rejected: '已驳回'
};

const feedbackStatusLabels = {
  not_submitted: '待反馈',
  submitted: '已反馈'
};

const rewardExchangeStatusLabels = {
  ended: '已结束',
  exchangeable: '可兑换',
  insufficient_points: '积分不足',
  not_started: '未开始',
  out_of_stock: '库存不足'
};

const redemptionStatusLabels = {
  approved: '待发货',
  completed: '已完成',
  pending: '待审核',
  rejected: '已驳回',
  shipped: '已发货'
};

const adminRewardStatusLabels = {
  disabled: '已下架',
  enabled: '上架中'
};

const pointsBizTypeLabels = {
  activity_feedback_grant: '活动反馈奖励',
  activity_feedback_reversal: '活动反馈冲减',
  activity_register: '活动报名',
  activity_signin: '活动签到',
  reward_redemption: '积分兑换'
};

export const pointsBizTypeOptions = Object.entries(pointsBizTypeLabels).map(([value, label]) => ({
  label,
  value
}));

const participationStatusLabels = {
  registered: '待签到',
  signed_in: '已签到'
};

const actionLabels = {
  resubmit_feedback: '重新填报',
  submit_feedback: '去反馈',
  view_activity: '查看详情',
  view_feedback: '查看反馈',
  view_registration: '查看报名'
};

const signinMethodLabels = {
  manual: '人工核销',
  qr: '扫码签到'
};

function parseDateTime(value) {
  if (!value) {
    return null;
  }

  return new Date(String(value).replace(' ', 'T'));
}

export function formatDateTime(value) {
  const date = parseDateTime(value);

  if (!date || Number.isNaN(date.getTime())) {
    return value ?? '';
  }

  return dateTimeFormatter.format(date);
}

export function formatSignupStatus(value) {
  return signupStatusLabels[value] ?? value ?? '';
}

export function formatRegistrationStatus(value) {
  return registrationStatusLabels[value] ?? value ?? '';
}

export function formatFeedbackReviewStatus(value) {
  return feedbackReviewStatusLabels[value] ?? value ?? '';
}

export function formatSigninMethod(value) {
  return signinMethodLabels[value] ?? value ?? '';
}

export function formatRewardExchangeStatus(value, fallback = '') {
  return rewardExchangeStatusLabels[value] ?? (fallback || value || '');
}

export function formatRewardRedemptionStatus(value, fallback = '') {
  return redemptionStatusLabels[value] ?? (fallback || value || '');
}

export function formatAdminRewardStatus(value, fallback = '') {
  return adminRewardStatusLabels[value] ?? (fallback || value || '');
}

export function formatPointsBizType(value) {
  return pointsBizTypeLabels[value] ?? value ?? '';
}

export function formatPointsDelta(value) {
  const numericValue = Number(value ?? 0);
  const safeValue = Number.isFinite(numericValue) ? numericValue : 0;
  return safeValue > 0 ? `+${safeValue}` : String(safeValue);
}

export function formatFeedbackMode({
  canResubmitFeedback,
  canSubmitFeedback,
  feedbackReviewStatus
} = {}) {
  if (canResubmitFeedback || feedbackReviewStatus === 'rejected') {
    return '重新填报';
  }

  if (canSubmitFeedback) {
    return '首次提交';
  }

  return '查看反馈';
}

export function formatCapacity(registeredCount, capacity) {
  return `${registeredCount ?? 0}/${capacity ?? 0}`;
}

export function formatMyActivityStatus({
  feedbackReviewStatus,
  feedbackStatus,
  registrationStatus,
  signinStatus
} = {}) {
  if (feedbackReviewStatus) {
    return formatFeedbackReviewStatus(feedbackReviewStatus);
  }

  if (signinStatus === 'signed_in' && feedbackStatus === 'not_submitted') {
    return '待反馈';
  }

  if (feedbackStatus) {
    return feedbackStatusLabels[feedbackStatus] ?? feedbackStatus;
  }

  if (registrationStatus) {
    return participationStatusLabels[registrationStatus] ?? registrationStatus;
  }

  return '';
}

export function formatActionLabel(value) {
  return actionLabels[value] ?? '查看详情';
}
