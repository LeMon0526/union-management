PRAGMA foreign_keys = ON;

BEGIN TRANSACTION;

CREATE TABLE department (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  code TEXT,
  status TEXT NOT NULL DEFAULT 'enabled',
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE role (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'enabled',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE user (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  mobile TEXT,
  identity_card TEXT,
  employee_no TEXT,
  department_id INTEGER,
  avatar_url TEXT,
  status TEXT NOT NULL DEFAULT 'enabled',
  last_login_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (department_id) REFERENCES department(id)
);

CREATE INDEX idx_user_mobile ON user(mobile);
CREATE INDEX idx_user_identity_card ON user(identity_card);
CREATE INDEX idx_user_employee_no ON user(employee_no);
CREATE INDEX idx_user_department_id ON user(department_id);

CREATE TABLE user_role (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  role_id INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, role_id),
  FOREIGN KEY (user_id) REFERENCES user(id),
  FOREIGN KEY (role_id) REFERENCES role(id)
);

CREATE TABLE auth_identity (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  provider TEXT NOT NULL,
  provider_user_id TEXT NOT NULL,
  union_id TEXT,
  extra_payload TEXT,
  bound_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (provider, provider_user_id),
  FOREIGN KEY (user_id) REFERENCES user(id)
);

CREATE TABLE login_session (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  token TEXT NOT NULL,
  expired_at TEXT NOT NULL,
  last_access_at TEXT,
  device_info TEXT,
  ip TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user(id)
);

CREATE INDEX idx_login_session_user_id ON login_session(user_id);
CREATE INDEX idx_login_session_token ON login_session(token);

CREATE TABLE operation_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  module TEXT NOT NULL,
  biz_id TEXT NOT NULL,
  action TEXT NOT NULL,
  operator_id INTEGER NOT NULL,
  detail TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (operator_id) REFERENCES user(id)
);

CREATE INDEX idx_operation_log_module_biz_id ON operation_log(module, biz_id);
CREATE INDEX idx_operation_log_operator_id ON operation_log(operator_id);

CREATE TABLE file_asset (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  storage_provider TEXT NOT NULL DEFAULT 'local',
  bucket TEXT,
  object_key TEXT NOT NULL,
  url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size INTEGER NOT NULL DEFAULT 0,
  width INTEGER,
  height INTEGER,
  duration INTEGER,
  status TEXT NOT NULL DEFAULT 'uploaded',
  uploaded_by INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (uploaded_by) REFERENCES user(id)
);

CREATE INDEX idx_file_asset_uploaded_by ON file_asset(uploaded_by);
CREATE INDEX idx_file_asset_status ON file_asset(status);

CREATE TABLE upload_task (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  biz_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  error_message TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TEXT,
  FOREIGN KEY (user_id) REFERENCES user(id)
);

CREATE INDEX idx_upload_task_user_id ON upload_task(user_id);
CREATE INDEX idx_upload_task_biz_type ON upload_task(biz_type);

CREATE TABLE activity (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  summary TEXT,
  content TEXT,
  location TEXT NOT NULL,
  cover_file_id INTEGER,
  start_at TEXT NOT NULL,
  end_at TEXT NOT NULL,
  signup_start_at TEXT NOT NULL,
  signup_end_at TEXT NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 0,
  registered_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  signup_status TEXT NOT NULL DEFAULT 'not_started',
  feedback_enabled INTEGER NOT NULL DEFAULT 1,
  feedback_start_at TEXT,
  feedback_end_at TEXT,
  created_by INTEGER,
  updated_by INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (cover_file_id) REFERENCES file_asset(id),
  FOREIGN KEY (created_by) REFERENCES user(id),
  FOREIGN KEY (updated_by) REFERENCES user(id)
);

CREATE INDEX idx_activity_status ON activity(status);
CREATE INDEX idx_activity_start_at ON activity(start_at);
CREATE INDEX idx_activity_signup_window ON activity(signup_start_at, signup_end_at);

CREATE TABLE activity_media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  activity_id INTEGER NOT NULL,
  file_id INTEGER NOT NULL,
  media_type TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT 'gallery',
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (activity_id) REFERENCES activity(id),
  FOREIGN KEY (file_id) REFERENCES file_asset(id)
);

CREATE INDEX idx_activity_media_activity_id ON activity_media(activity_id);

CREATE TABLE activity_registration (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  activity_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'registered',
  registered_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  cancelled_at TEXT,
  cancel_reason TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (activity_id, user_id),
  FOREIGN KEY (activity_id) REFERENCES activity(id),
  FOREIGN KEY (user_id) REFERENCES user(id)
);

CREATE INDEX idx_activity_registration_user_id ON activity_registration(user_id);
CREATE INDEX idx_activity_registration_activity_id ON activity_registration(activity_id);
CREATE INDEX idx_activity_registration_status ON activity_registration(status);

CREATE TABLE activity_signin_qr (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  activity_id INTEGER NOT NULL,
  code TEXT NOT NULL UNIQUE,
  valid_from TEXT NOT NULL,
  valid_to TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'enabled',
  created_by INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (activity_id) REFERENCES activity(id),
  FOREIGN KEY (created_by) REFERENCES user(id)
);

CREATE INDEX idx_activity_signin_qr_activity_id ON activity_signin_qr(activity_id);

CREATE TABLE activity_signin_record (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  activity_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  registration_id INTEGER NOT NULL,
  signin_method TEXT NOT NULL DEFAULT 'qr',
  signin_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  verified_by INTEGER,
  status TEXT NOT NULL DEFAULT 'success',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (activity_id, user_id),
  FOREIGN KEY (activity_id) REFERENCES activity(id),
  FOREIGN KEY (user_id) REFERENCES user(id),
  FOREIGN KEY (registration_id) REFERENCES activity_registration(id),
  FOREIGN KEY (verified_by) REFERENCES user(id)
);

CREATE INDEX idx_activity_signin_record_registration_id ON activity_signin_record(registration_id);

CREATE TABLE activity_feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  activity_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  registration_id INTEGER NOT NULL,
  signin_record_id INTEGER NOT NULL,
  content TEXT,
  review_status TEXT NOT NULL DEFAULT 'pending',
  visibility TEXT NOT NULL DEFAULT 'admin_only',
  publish_status TEXT NOT NULL DEFAULT 'unpublished',
  reject_reason TEXT,
  resubmit_from_id INTEGER,
  revision_no INTEGER NOT NULL DEFAULT 1,
  submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TEXT,
  FOREIGN KEY (activity_id) REFERENCES activity(id),
  FOREIGN KEY (user_id) REFERENCES user(id),
  FOREIGN KEY (registration_id) REFERENCES activity_registration(id),
  FOREIGN KEY (signin_record_id) REFERENCES activity_signin_record(id),
  FOREIGN KEY (resubmit_from_id) REFERENCES activity_feedback(id)
);

CREATE INDEX idx_activity_feedback_activity_id ON activity_feedback(activity_id);
CREATE INDEX idx_activity_feedback_user_id ON activity_feedback(user_id);
CREATE INDEX idx_activity_feedback_review_status ON activity_feedback(review_status);
CREATE INDEX idx_activity_feedback_submitted_at ON activity_feedback(submitted_at);

CREATE TABLE activity_feedback_media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  feedback_id INTEGER NOT NULL,
  file_id INTEGER NOT NULL,
  media_type TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  cover_flag INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (feedback_id) REFERENCES activity_feedback(id),
  FOREIGN KEY (file_id) REFERENCES file_asset(id)
);

CREATE INDEX idx_activity_feedback_media_feedback_id ON activity_feedback_media(feedback_id);

CREATE TABLE activity_feedback_review_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  feedback_id INTEGER NOT NULL,
  action_type TEXT NOT NULL,
  reason TEXT,
  operator_id INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (feedback_id) REFERENCES activity_feedback(id),
  FOREIGN KEY (operator_id) REFERENCES user(id)
);

CREATE INDEX idx_activity_feedback_review_log_feedback_id ON activity_feedback_review_log(feedback_id);

CREATE TABLE points_rule (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  rule_code TEXT NOT NULL UNIQUE,
  rule_name TEXT NOT NULL,
  points INTEGER NOT NULL,
  daily_limit INTEGER,
  status TEXT NOT NULL DEFAULT 'enabled',
  effective_from TEXT,
  effective_to TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE activity_points_rule (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  activity_id INTEGER NOT NULL,
  rule_code TEXT NOT NULL,
  points INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'enabled',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (activity_id, rule_code),
  FOREIGN KEY (activity_id) REFERENCES activity(id)
);

CREATE TABLE member_points_account (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL UNIQUE,
  available_points INTEGER NOT NULL DEFAULT 0,
  frozen_points INTEGER NOT NULL DEFAULT 0,
  earned_points INTEGER NOT NULL DEFAULT 0,
  spent_points INTEGER NOT NULL DEFAULT 0,
  reversed_points INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user(id)
);

CREATE TABLE member_points_ledger (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  change_type TEXT NOT NULL,
  biz_type TEXT NOT NULL,
  biz_id INTEGER NOT NULL,
  points_delta INTEGER NOT NULL,
  balance_after INTEGER NOT NULL,
  remark TEXT,
  created_by INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user(id),
  FOREIGN KEY (created_by) REFERENCES user(id)
);

CREATE INDEX idx_member_points_ledger_user_id ON member_points_ledger(user_id);
CREATE INDEX idx_member_points_ledger_biz ON member_points_ledger(biz_type, biz_id);
CREATE INDEX idx_member_points_ledger_created_at ON member_points_ledger(created_at);

CREATE TABLE member_points_grant_record (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  rule_code TEXT NOT NULL,
  biz_type TEXT NOT NULL,
  biz_id INTEGER NOT NULL,
  points INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'granted',
  granted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, rule_code, biz_type, biz_id),
  FOREIGN KEY (user_id) REFERENCES user(id)
);

CREATE TABLE reward_item (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT,
  level TEXT,
  points_cost INTEGER NOT NULL,
  stock INTEGER NOT NULL DEFAULT 0,
  reserved_stock INTEGER NOT NULL DEFAULT 0,
  available_stock INTEGER NOT NULL DEFAULT 0,
  cover_file_id INTEGER,
  exchange_start_at TEXT NOT NULL,
  exchange_end_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (cover_file_id) REFERENCES file_asset(id)
);

CREATE INDEX idx_reward_item_status ON reward_item(status);
CREATE INDEX idx_reward_item_exchange_window ON reward_item(exchange_start_at, exchange_end_at);

CREATE TABLE reward_item_media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reward_item_id INTEGER NOT NULL,
  file_id INTEGER NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (reward_item_id) REFERENCES reward_item(id),
  FOREIGN KEY (file_id) REFERENCES file_asset(id)
);

CREATE INDEX idx_reward_item_media_reward_item_id ON reward_item_media(reward_item_id);

CREATE TABLE reward_redemption (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  redeem_no TEXT NOT NULL UNIQUE,
  user_id INTEGER NOT NULL,
  reward_item_id INTEGER NOT NULL,
  points_cost INTEGER NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'pending',
  receiver_name TEXT NOT NULL,
  receiver_mobile TEXT NOT NULL,
  receiver_province TEXT NOT NULL,
  receiver_city TEXT NOT NULL,
  receiver_district TEXT NOT NULL,
  receiver_address TEXT NOT NULL,
  remark TEXT,
  applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  approved_at TEXT,
  shipped_at TEXT,
  completed_at TEXT,
  rejected_at TEXT,
  rejection_reason TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user(id),
  FOREIGN KEY (reward_item_id) REFERENCES reward_item(id)
);

CREATE INDEX idx_reward_redemption_user_id ON reward_redemption(user_id);
CREATE INDEX idx_reward_redemption_reward_item_id ON reward_redemption(reward_item_id);
CREATE INDEX idx_reward_redemption_status ON reward_redemption(status);
CREATE INDEX idx_reward_redemption_applied_at ON reward_redemption(applied_at);

CREATE TABLE reward_redemption_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  redemption_id INTEGER NOT NULL,
  status TEXT NOT NULL,
  message TEXT,
  operator_id INTEGER,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (redemption_id) REFERENCES reward_redemption(id),
  FOREIGN KEY (operator_id) REFERENCES user(id)
);

CREATE INDEX idx_reward_redemption_log_redemption_id ON reward_redemption_log(redemption_id);

CREATE TABLE reward_inventory_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reward_item_id INTEGER NOT NULL,
  change_type TEXT NOT NULL,
  quantity_delta INTEGER NOT NULL,
  biz_type TEXT NOT NULL,
  biz_id INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (reward_item_id) REFERENCES reward_item(id)
);

CREATE INDEX idx_reward_inventory_log_reward_item_id ON reward_inventory_log(reward_item_id);

CREATE TABLE reward_shipping (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  redemption_id INTEGER NOT NULL UNIQUE,
  company TEXT NOT NULL,
  tracking_no TEXT NOT NULL,
  shipped_at TEXT NOT NULL,
  confirmed_at TEXT,
  status TEXT NOT NULL DEFAULT 'shipped',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (redemption_id) REFERENCES reward_redemption(id)
);

CREATE TABLE system_config (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  config_key TEXT NOT NULL UNIQUE,
  config_value TEXT NOT NULL,
  description TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE notification_message (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  read_status TEXT NOT NULL DEFAULT 'unread',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user(id)
);

CREATE INDEX idx_notification_message_user_id ON notification_message(user_id);
CREATE INDEX idx_notification_message_read_status ON notification_message(read_status);

INSERT INTO role (code, name, status) VALUES
  ('member', '会员', 'enabled'),
  ('admin', '管理员', 'enabled');

INSERT INTO points_rule (rule_code, rule_name, points, daily_limit, status) VALUES
  ('activity_register', '活动报名积分', 5, 1, 'enabled'),
  ('activity_signin', '活动签到积分', 10, 1, 'enabled'),
  ('activity_feedback', '活动反馈积分', 15, 1, 'enabled');

INSERT INTO system_config (config_key, config_value, description) VALUES
  ('points_exchange_enabled', 'false', '是否开启积分兑换'),
  ('feedback_image_max_count', '9', '活动反馈图片最大数量'),
  ('feedback_video_max_count', '3', '活动反馈视频最大数量'),
  ('feedback_text_max_length', '1000', '活动反馈文本最大长度'),
  ('reward_exchange_annual_start', '2026-12-01 00:00:00', '年度积分兑换开始时间'),
  ('reward_exchange_annual_end', '2026-12-31 23:59:59', '年度积分兑换结束时间');

COMMIT;
