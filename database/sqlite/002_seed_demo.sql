PRAGMA foreign_keys = ON;

BEGIN TRANSACTION;

INSERT INTO department (id, name, code, status, sort) VALUES
  (1, '综合办公室', 'office', 'enabled', 1),
  (2, '生产保障部', 'production', 'enabled', 2);

INSERT INTO user (id, name, mobile, identity_card, employee_no, department_id, avatar_url, status, last_login_at) VALUES
  (1, '系统管理员', '13900000001', '310101198001010011', 'admin01', 1, '/avatars/admin.png', 'enabled', '2026-03-31 09:00:00'),
  (2, '张三', '13900000002', '310101199001010022', 'member01', 1, '/avatars/member01.png', 'enabled', '2026-03-31 09:10:00'),
  (3, '李四', '13900000003', '310101199102020033', 'member02', 2, '/avatars/member02.png', 'enabled', '2026-03-31 09:20:00'),
  (4, '王五', '13900000004', '310101199203030044', 'member03', 2, '/avatars/member03.png', 'enabled', '2026-03-31 09:30:00'),
  (5, '赵六', '13900000005', '310101199304040055', 'member04', 1, '/avatars/member04.png', 'enabled', '2026-03-31 09:40:00');

INSERT INTO user_role (user_id, role_id) VALUES
  (1, 2),
  (2, 1),
  (3, 1),
  (4, 1),
  (5, 1);

INSERT INTO auth_identity (user_id, provider, provider_user_id, union_id, extra_payload, bound_at) VALUES
  (1, 'mock', 'admin01', 'union-admin01', '{}', '2026-03-01 08:00:00'),
  (2, 'mock', 'member01', 'union-member01', '{}', '2026-03-01 08:05:00'),
  (3, 'mock', 'member02', 'union-member02', '{}', '2026-03-01 08:10:00'),
  (4, 'mock', 'member03', 'union-member03', '{}', '2026-03-01 08:15:00'),
  (5, 'mock', 'member04', 'union-member04', '{}', '2026-03-01 08:20:00');

INSERT INTO member_points_account (user_id, available_points, frozen_points, earned_points, spent_points, reversed_points, updated_at) VALUES
  (2, 10, 0, 30, 20, 0, '2026-03-31 10:00:00'),
  (3, 15, 0, 35, 0, 20, '2026-03-31 10:05:00'),
  (4, 15, 0, 55, 40, 0, '2026-03-31 10:10:00'),
  (5, 5, 0, 5, 0, 0, '2026-03-31 10:15:00');

INSERT INTO file_asset (id, storage_provider, bucket, object_key, url, file_name, mime_type, file_size, width, height, duration, status, uploaded_by) VALUES
  (1, 'local', 'default', 'activity/spring-walk-cover.jpg', '/uploads/activity/spring-walk-cover.jpg', 'spring-walk-cover.jpg', 'image/jpeg', 120345, 1080, 720, NULL, 'uploaded', 1),
  (2, 'local', 'default', 'activity/safety-cover.jpg', '/uploads/activity/safety-cover.jpg', 'safety-cover.jpg', 'image/jpeg', 110234, 1080, 720, NULL, 'uploaded', 1),
  (3, 'local', 'default', 'activity/reading-cover.jpg', '/uploads/activity/reading-cover.jpg', 'reading-cover.jpg', 'image/jpeg', 118765, 1080, 720, NULL, 'uploaded', 1),
  (4, 'local', 'default', 'feedback/member01-photo-1.jpg', '/uploads/feedback/member01-photo-1.jpg', 'member01-photo-1.jpg', 'image/jpeg', 210345, 1280, 960, NULL, 'uploaded', 2),
  (5, 'local', 'default', 'feedback/member01-video-1.mp4', '/uploads/feedback/member01-video-1.mp4', 'member01-video-1.mp4', 'video/mp4', 5020345, NULL, NULL, 18, 'uploaded', 2),
  (6, 'local', 'default', 'feedback/member02-photo-1.jpg', '/uploads/feedback/member02-photo-1.jpg', 'member02-photo-1.jpg', 'image/jpeg', 190456, 1280, 960, NULL, 'uploaded', 3),
  (7, 'local', 'default', 'feedback/member02-photo-2.jpg', '/uploads/feedback/member02-photo-2.jpg', 'member02-photo-2.jpg', 'image/jpeg', 175123, 1280, 960, NULL, 'uploaded', 3),
  (8, 'local', 'default', 'reward/cup.jpg', '/uploads/reward/cup.jpg', 'cup.jpg', 'image/jpeg', 100245, 800, 800, NULL, 'uploaded', 1),
  (9, 'local', 'default', 'reward/bag.jpg', '/uploads/reward/bag.jpg', 'bag.jpg', 'image/jpeg', 106789, 800, 800, NULL, 'uploaded', 1),
  (10, 'local', 'default', 'reward/earphone.jpg', '/uploads/reward/earphone.jpg', 'earphone.jpg', 'image/jpeg', 109876, 800, 800, NULL, 'uploaded', 1),
  (11, 'local', 'default', 'feedback/member02-resubmit-video-1.mp4', '/uploads/feedback/member02-resubmit-video-1.mp4', 'member02-resubmit-video-1.mp4', 'video/mp4', 4024567, NULL, NULL, 12, 'uploaded', 3);

INSERT INTO activity (id, title, summary, content, location, cover_file_id, start_at, end_at, signup_start_at, signup_end_at, capacity, registered_count, status, signup_status, feedback_enabled, feedback_start_at, feedback_end_at, created_by, updated_by) VALUES
  (1, '春季健步行', '春季户外健步活动，倡导健康生活。', '组织会员参加春季健步行活动，现场签到并完成活动反馈。', '滨江公园', 1, '2026-03-10 09:00:00', '2026-03-10 12:00:00', '2026-03-01 09:00:00', '2026-03-09 18:00:00', 100, 4, 'finished', 'closed', 1, '2026-03-10 12:00:00', '2026-03-20 23:59:59', 1, 1),
  (2, '安全生产培训', '安全生产知识集中培训。', '围绕安全生产责任与现场应急流程开展培训。', '工会会议室', 2, '2026-03-31 14:00:00', '2026-03-31 17:00:00', '2026-03-20 09:00:00', '2026-03-31 12:00:00', 80, 2, 'published', 'closed', 1, '2026-03-31 17:00:00', '2026-04-07 23:59:59', 1, 1),
  (3, '职工读书分享会', '围绕年度主题书单进行阅读分享。', '会员围绕指定书目进行读书心得交流。', '职工书屋', 3, '2026-04-08 19:00:00', '2026-04-08 21:00:00', '2026-03-25 09:00:00', '2026-04-07 18:00:00', 50, 1, 'published', 'open', 1, '2026-04-08 21:00:00', '2026-04-20 23:59:59', 1, 1);

INSERT INTO activity_registration (id, activity_id, user_id, status, registered_at, cancelled_at, cancel_reason) VALUES
  (1, 1, 2, 'signed_in', '2026-03-02 10:00:00', NULL, NULL),
  (2, 1, 3, 'signed_in', '2026-03-02 10:10:00', NULL, NULL),
  (3, 1, 4, 'signed_in', '2026-03-02 10:20:00', NULL, NULL),
  (4, 1, 5, 'registered', '2026-03-02 10:30:00', NULL, NULL),
  (5, 2, 4, 'registered', '2026-03-25 09:00:00', NULL, NULL),
  (6, 2, 5, 'registered', '2026-03-25 09:10:00', NULL, NULL),
  (7, 3, 2, 'registered', '2026-03-30 11:00:00', NULL, NULL);

INSERT INTO activity_signin_qr (id, activity_id, code, valid_from, valid_to, status, created_by) VALUES
  (1, 1, 'SPRING_WALK_SIGNIN', '2026-03-10 08:30:00', '2026-03-10 12:30:00', 'enabled', 1),
  (2, 2, 'SAFETY_TRAINING_SIGNIN', '2026-03-31 13:30:00', '2026-03-31 17:30:00', 'enabled', 1);

INSERT INTO activity_signin_record (id, activity_id, user_id, registration_id, signin_method, signin_at, verified_by, status) VALUES
  (1, 1, 2, 1, 'qr', '2026-03-10 08:50:00', 1, 'success'),
  (2, 1, 3, 2, 'qr', '2026-03-10 08:55:00', 1, 'success'),
  (3, 1, 4, 3, 'qr', '2026-03-10 09:02:00', 1, 'success');

INSERT INTO activity_feedback (id, activity_id, user_id, registration_id, signin_record_id, content, review_status, visibility, publish_status, reject_reason, resubmit_from_id, revision_no, submitted_at) VALUES
  (1, 1, 2, 1, 1, '活动组织得很顺畅，路线安排合理，现场氛围很好。', 'approved', 'admin_only', 'unpublished', NULL, NULL, 1, '2026-03-10 13:00:00'),
  (2, 1, 3, 2, 2, '很好。', 'rejected', 'admin_only', 'unpublished', '内容过于简单，请补充真实活动感受和现场情况。', NULL, 1, '2026-03-10 13:15:00'),
  (3, 1, 3, 2, 2, '重新补充：现场组织有序，签到流程清晰，健步路线安排合理，大家参与度很高。', 'pending', 'admin_only', 'unpublished', NULL, 2, 2, '2026-03-11 09:00:00');

INSERT INTO activity_feedback_media (feedback_id, file_id, media_type, sort, cover_flag) VALUES
  (1, 4, 'image', 1, 1),
  (1, 5, 'video', 2, 0),
  (2, 6, 'image', 1, 1),
  (3, 7, 'image', 1, 1),
  (3, 11, 'video', 2, 0);

INSERT INTO activity_feedback_review_log (feedback_id, action_type, reason, operator_id, created_at) VALUES
  (1, 'approve', '内容完整，审核通过。', 1, '2026-03-10 15:00:00'),
  (2, 'reject', '内容过于简单，请补充真实活动感受和现场情况。', 1, '2026-03-10 15:10:00');

INSERT INTO reward_item (id, name, description, level, points_cost, stock, reserved_stock, available_stock, cover_file_id, exchange_start_at, exchange_end_at, status, sort) VALUES
  (1, '工会保温杯', '日常通勤保温杯。', 'basic', 20, 50, 1, 49, 8, '2026-12-01 00:00:00', '2026-12-31 23:59:59', 'enabled', 1),
  (2, '工会双肩包', '通勤与活动使用双肩包。', 'standard', 30, 30, 0, 30, 9, '2026-12-01 00:00:00', '2026-12-31 23:59:59', 'enabled', 2),
  (3, '蓝牙耳机', '年度高积分兑换奖品。', 'premium', 40, 10, 1, 9, 10, '2026-12-01 00:00:00', '2026-12-31 23:59:59', 'enabled', 3);

INSERT INTO reward_redemption (id, redeem_no, user_id, reward_item_id, points_cost, quantity, status, receiver_name, receiver_mobile, receiver_province, receiver_city, receiver_district, receiver_address, remark, applied_at, approved_at, shipped_at, completed_at, rejected_at, rejection_reason) VALUES
  (1, 'RD202603310001', 2, 1, 20, 1, 'pending', '张三', '13900000002', '上海市', '上海市', '浦东新区', '世纪大道100号', '工作日收件', '2026-03-31 10:20:00', NULL, NULL, NULL, NULL, NULL),
  (2, 'RD202603310002', 3, 2, 30, 1, 'rejected', '李四', '13900000003', '上海市', '上海市', '杨浦区', '长阳路200号', '请放前台', '2026-03-30 15:00:00', NULL, NULL, NULL, '2026-03-30 16:00:00', '库存盘点异常，兑换申请驳回。'),
  (3, 'RD202603310003', 4, 3, 40, 1, 'shipped', '王五', '13900000004', '上海市', '上海市', '徐汇区', '漕溪北路300号', '电话联系', '2026-03-29 11:00:00', '2026-03-29 12:00:00', '2026-03-30 09:00:00', NULL, NULL, NULL);

INSERT INTO reward_redemption_log (redemption_id, status, message, operator_id, created_at) VALUES
  (1, 'pending', '兑换申请已提交，等待管理员处理。', NULL, '2026-03-31 10:20:00'),
  (2, 'pending', '兑换申请已提交。', NULL, '2026-03-30 15:00:00'),
  (2, 'rejected', '库存盘点异常，兑换申请驳回。', 1, '2026-03-30 16:00:00'),
  (3, 'pending', '兑换申请已提交。', NULL, '2026-03-29 11:00:00'),
  (3, 'approved', '兑换申请审核通过。', 1, '2026-03-29 12:00:00'),
  (3, 'shipped', '奖品已发货。', 1, '2026-03-30 09:00:00');

INSERT INTO reward_inventory_log (reward_item_id, change_type, quantity_delta, biz_type, biz_id, created_at) VALUES
  (1, 'reserve', 1, 'reward_redemption', 1, '2026-03-31 10:20:00'),
  (2, 'reserve', 1, 'reward_redemption', 2, '2026-03-30 15:00:00'),
  (2, 'release', 1, 'reward_redemption', 2, '2026-03-30 16:00:00'),
  (3, 'reserve', 1, 'reward_redemption', 3, '2026-03-29 11:00:00'),
  (3, 'deduct', 1, 'reward_shipping', 3, '2026-03-30 09:00:00');

INSERT INTO reward_shipping (redemption_id, company, tracking_no, shipped_at, confirmed_at, status) VALUES
  (3, '顺丰', 'SF1234567890', '2026-03-30 09:00:00', NULL, 'shipped');

INSERT INTO member_points_grant_record (id, user_id, rule_code, biz_type, biz_id, points, status, granted_at, created_at) VALUES
  (1, 2, 'activity_register', 'activity_register', 1, 5, 'granted', '2026-03-02 10:00:00', '2026-03-02 10:00:00'),
  (2, 2, 'activity_signin', 'activity_signin', 1, 10, 'granted', '2026-03-10 08:50:00', '2026-03-10 08:50:00'),
  (3, 2, 'activity_feedback', 'activity_feedback_grant', 1, 15, 'granted', '2026-03-10 13:00:00', '2026-03-10 13:00:00'),
  (4, 3, 'activity_register', 'activity_register', 2, 5, 'granted', '2026-03-02 10:10:00', '2026-03-02 10:10:00'),
  (5, 3, 'activity_signin', 'activity_signin', 2, 10, 'granted', '2026-03-10 08:55:00', '2026-03-10 08:55:00'),
  (6, 3, 'activity_feedback', 'activity_feedback_grant', 2, 15, 'granted', '2026-03-10 13:15:00', '2026-03-10 13:15:00'),
  (7, 3, 'activity_feedback', 'activity_feedback_grant', 3, 15, 'granted', '2026-03-11 09:00:00', '2026-03-11 09:00:00'),
  (8, 4, 'activity_register', 'activity_register', 3, 5, 'granted', '2026-03-02 10:20:00', '2026-03-02 10:20:00'),
  (9, 4, 'activity_signin', 'activity_signin', 3, 10, 'granted', '2026-03-10 09:02:00', '2026-03-10 09:02:00'),
  (10, 5, 'activity_register', 'activity_register', 4, 5, 'granted', '2026-03-02 10:30:00', '2026-03-02 10:30:00');

INSERT INTO member_points_ledger (user_id, change_type, biz_type, biz_id, points_delta, balance_after, remark, created_by, created_at) VALUES
  (2, 'earn', 'activity_register', 1, 5, 5, '春季健步行报名积分', NULL, '2026-03-02 10:00:00'),
  (2, 'earn', 'activity_signin', 1, 10, 15, '春季健步行签到积分', NULL, '2026-03-10 08:50:00'),
  (2, 'earn', 'activity_feedback_grant', 1, 15, 30, '春季健步行反馈积分', NULL, '2026-03-10 13:00:00'),
  (2, 'spend', 'reward_redemption_spend', 1, -20, 10, '兑换工会保温杯扣减积分', NULL, '2026-03-31 10:20:00'),

  (3, 'earn', 'activity_register', 2, 5, 5, '春季健步行报名积分', NULL, '2026-03-02 10:10:00'),
  (3, 'earn', 'activity_signin', 2, 10, 15, '春季健步行签到积分', NULL, '2026-03-10 08:55:00'),
  (3, 'earn', 'activity_feedback_grant', 2, 15, 30, '春季健步行首次反馈积分', NULL, '2026-03-10 13:15:00'),
  (3, 'reverse', 'activity_feedback_reversal', 2, -15, 15, '反馈驳回，冲减首次反馈积分', 1, '2026-03-10 15:10:00'),
  (3, 'earn', 'activity_feedback_grant', 3, 15, 30, '重新提交反馈积分', NULL, '2026-03-11 09:00:00'),
  (3, 'spend', 'reward_redemption_spend', 2, -30, 0, '兑换工会双肩包扣减积分', NULL, '2026-03-30 15:00:00'),
  (3, 'refund', 'reward_redemption_refund', 2, 30, 30, '兑换驳回，退回积分', 1, '2026-03-30 16:00:00'),

  (4, 'earn', 'activity_register', 3, 5, 5, '春季健步行报名积分', NULL, '2026-03-02 10:20:00'),
  (4, 'earn', 'activity_signin', 3, 10, 15, '春季健步行签到积分', NULL, '2026-03-10 09:02:00'),
  (4, 'adjust', 'manual_adjust', 1, 40, 55, '管理员补录历史活动积分', 1, '2026-03-28 10:00:00'),
  (4, 'spend', 'reward_redemption_spend', 3, -40, 15, '兑换蓝牙耳机扣减积分', NULL, '2026-03-29 11:00:00'),

  (5, 'earn', 'activity_register', 4, 5, 5, '春季健步行报名积分', NULL, '2026-03-02 10:30:00');

INSERT INTO system_config (config_key, config_value, description) VALUES
  ('seed_profile', 'demo', '当前数据库内置演示型联调数据')
ON CONFLICT(config_key) DO UPDATE SET
  config_value = excluded.config_value,
  description = excluded.description,
  updated_at = CURRENT_TIMESTAMP;

COMMIT;
