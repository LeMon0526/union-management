# 工会活动管理 H5 数据库表结构设计文档

## 1. 文档目的

本文档用于将已确认的业务对象进一步落到数据库建模层，明确第一期建议建设的核心数据表、表职责、关键字段、主外键关系、索引建议、状态约束与扩展预留。

本文件与其他文档的关系如下：

- `CONTEXT.md`：维护总体需求、业务范围、数据对象清单
- `docs/product/2026-03-31-frontend-page-flow.md`：维护前端页面状态机与跳转关系
- `docs/product/2026-03-31-api-design.md`：维护接口设计
- 本文档：维护数据库表结构设计

## 2. 设计原则

### 2.1 总体原则

- 生产环境推荐采用 MySQL
- 本地开发环境先采用 SQLite 过渡
- 所有核心业务对象使用自增主键 `id`
- 全部表统一包含基础审计字段
- 关键业务状态采用明确枚举值，不使用语义不清的数字魔法值

### 2.1.1 数据库选型口径

当前确认的数据库策略如下：

- 生产环境目标数据库：`MySQL`
- 本地开发过渡数据库：`SQLite`

采用该策略的原因：

- 当前业务本质上是事务型系统，长期更适合使用 `MySQL`
- 当前本机环境未必具备 `MySQL` 安装条件，开发初期先用 `SQLite` 可以降低启动成本
- 在前期做页面、接口、基础链路联调时，`SQLite` 足以支撑开发验证

过渡阶段需要注意：

- 建表设计尽量采用通用 SQL 语义，避免过早依赖 `MySQL` 特有能力
- `json`、复杂索引、时间函数、严格事务隔离等能力在 `SQLite` 与 `MySQL` 上会有差异
- 正式切换到 `MySQL` 前，需要补一次兼容性检查和迁移脚本

### 2.2 审计字段原则

建议所有核心业务表统一包含：

- `id`
- `created_at`
- `updated_at`

需要软删除的业务表增加：

- `deleted_at`

需要记录操作人的表增加：

- `created_by`
- `updated_by`

### 2.3 状态设计原则

- 报名、签到、反馈、兑换等业务状态分别建模，不混用单一状态字段硬塞多个语义
- 需要后续运营扩展的内容对象，预留审核状态、发布状态、可见范围等字段

### 2.4 积分账本原则

- 积分必须采用“账户汇总 + 积分流水 + 幂等发放记录”设计
- 不允许只维护余额
- 所有正向发放、冲减、兑换扣减、退回都必须入账

### 2.5 文件资源原则

- 活动图片、反馈图片、反馈视频、奖品图片统一沉淀到 `file_asset`
- 业务表只保存 `file_id` 关联，不重复保存上传元数据

## 3. 第一期开发表清单

第一期建议至少建设以下 23 张表：

- `user`
- `role`
- `user_role`
- `department`
- `auth_identity`
- `login_session`
- `activity`
- `activity_media`
- `activity_registration`
- `activity_signin_qr`
- `activity_signin_record`
- `file_asset`
- `upload_task`
- `activity_feedback`
- `activity_feedback_media`
- `activity_feedback_review_log`
- `points_rule`
- `activity_points_rule`
- `member_points_account`
- `member_points_ledger`
- `member_points_grant_record`
- `reward_item`
- `reward_item_media`
- `reward_redemption`
- `reward_redemption_log`
- `reward_inventory_log`
- `reward_shipping`
- `system_config`
- `notification_message`

当前后端已实际补入统一管理员操作审计表：

- `operation_log`

用于承接以下后台动作的统一审计留痕：

- 活动创建、编辑
- 反馈通过、驳回
- 平台积分规则修改
- 活动积分规则修改
- 奖品创建、编辑
- 兑换通过、发货、驳回

如果要进一步压缩一期范围，可以将以下表延后：

- `upload_task`
- `login_session`
- `notification_message`
- `reward_item_media`

## 4. 用户与权限模型

## 4.1 `user`

用途：

- 系统用户主表，会员与管理员共用

关键字段建议：

- `id` bigint pk
- `name` varchar(50)
- `mobile` varchar(20)
- `employee_no` varchar(50)
- `department_id` bigint null
- `avatar_url` varchar(500)
- `status` varchar(20)
- `last_login_at` datetime null
- `created_at` datetime
- `updated_at` datetime

约束建议：

- `mobile` 建普通索引
- `employee_no` 建普通索引
- `department_id` 建索引

## 4.2 `role`

用途：

- 系统角色字典

关键字段建议：

- `id` bigint pk
- `code` varchar(30) unique
- `name` varchar(50)
- `status` varchar(20)

预置值建议：

- `member`
- `admin`

## 4.3 `user_role`

用途：

- 用户角色关联

关键字段建议：

- `id` bigint pk
- `user_id` bigint
- `role_id` bigint
- `created_at` datetime

唯一约束建议：

- `uniq_user_role(user_id, role_id)`

## 4.4 `department`

用途：

- 部门信息

关键字段建议：

- `id` bigint pk
- `name` varchar(100)
- `code` varchar(50)
- `status` varchar(20)
- `sort` int

## 5. 认证与登录模型

## 5.1 `auth_identity`

用途：

- 外部身份与内部用户映射

关键字段建议：

- `id` bigint pk
- `user_id` bigint
- `provider` varchar(30)
- `provider_user_id` varchar(100)
- `union_id` varchar(100) null
- `extra_payload` json null
- `bound_at` datetime

唯一约束建议：

- `uniq_provider_identity(provider, provider_user_id)`

## 5.2 `login_session`

用途：

- 登录会话记录

关键字段建议：

- `id` bigint pk
- `user_id` bigint
- `token` varchar(255)
- `expired_at` datetime
- `last_access_at` datetime
- `device_info` varchar(255) null
- `ip` varchar(50) null
- `status` varchar(20)
- `created_at` datetime

## 6. 活动模型

## 6.1 `activity`

用途：

- 活动主表

关键字段建议：

- `id` bigint pk
- `title` varchar(200)
- `summary` varchar(500)
- `content` text
- `location` varchar(255)
- `cover_file_id` bigint null
- `start_at` datetime
- `end_at` datetime
- `signup_start_at` datetime
- `signup_end_at` datetime
- `capacity` int
- `registered_count` int default 0
- `status` varchar(20)
- `signup_status` varchar(20)
- `feedback_enabled` tinyint
- `feedback_start_at` datetime null
- `feedback_end_at` datetime null
- `created_by` bigint
- `updated_by` bigint
- `created_at` datetime
- `updated_at` datetime

状态建议：

- `status`：
  - `draft`
  - `published`
  - `finished`
  - `cancelled`

- `signup_status`：
  - `not_started`
  - `open`
  - `closed`

索引建议：

- `idx_activity_status(status)`
- `idx_activity_start_at(start_at)`
- `idx_activity_signup_window(signup_start_at, signup_end_at)`

## 6.2 `activity_media`

用途：

- 活动封面外的图集与素材

关键字段建议：

- `id` bigint pk
- `activity_id` bigint
- `file_id` bigint
- `media_type` varchar(20)
- `purpose` varchar(20)
- `sort` int
- `created_at` datetime

索引建议：

- `idx_activity_media_activity(activity_id)`

## 6.3 `activity_registration`

用途：

- 活动报名记录

关键字段建议：

- `id` bigint pk
- `activity_id` bigint
- `user_id` bigint
- `status` varchar(20)
- `registered_at` datetime
- `cancelled_at` datetime null
- `cancel_reason` varchar(255) null
- `created_at` datetime
- `updated_at` datetime

状态建议：

- `registered`
- `cancelled`
- `signed_in`

唯一约束建议：

- `uniq_activity_user_registration(activity_id, user_id)`

说明：

- 该唯一约束意味着同一用户同一活动仅保留一条报名主记录，取消后仍复用该记录

索引建议：

- `idx_registration_user(user_id)`
- `idx_registration_activity(activity_id)`
- `idx_registration_status(status)`

## 6.4 `activity_signin_qr`

用途：

- 活动签到码配置

关键字段建议：

- `id` bigint pk
- `activity_id` bigint
- `code` varchar(100)
- `valid_from` datetime
- `valid_to` datetime
- `status` varchar(20)
- `created_by` bigint
- `created_at` datetime

唯一约束建议：

- `uniq_signin_code(code)`

## 6.5 `activity_signin_record`

用途：

- 会员签到记录

关键字段建议：

- `id` bigint pk
- `activity_id` bigint
- `user_id` bigint
- `registration_id` bigint
- `signin_method` varchar(20)
- `signin_at` datetime
- `verified_by` bigint null
- `status` varchar(20)
- `created_at` datetime

状态建议：

- `success`
- `invalid`

唯一约束建议：

- `uniq_activity_user_signin(activity_id, user_id)`

## 7. 文件与上传模型

## 7.1 `file_asset`

用途：

- 统一文件资源中心

关键字段建议：

- `id` bigint pk
- `storage_provider` varchar(30)
- `bucket` varchar(100)
- `object_key` varchar(255)
- `url` varchar(500)
- `file_name` varchar(255)
- `mime_type` varchar(100)
- `file_size` bigint
- `width` int null
- `height` int null
- `duration` int null
- `status` varchar(20)
- `uploaded_by` bigint
- `created_at` datetime

索引建议：

- `idx_file_asset_uploaded_by(uploaded_by)`
- `idx_file_asset_status(status)`

## 7.2 `upload_task`

用途：

- 上传过程记录，便于排障和后续异步处理

关键字段建议：

- `id` bigint pk
- `user_id` bigint
- `biz_type` varchar(30)
- `status` varchar(20)
- `error_message` varchar(500) null
- `created_at` datetime
- `completed_at` datetime null

## 8. 活动反馈模型

## 8.1 `activity_feedback`

用途：

- 会员活动反馈主记录

关键字段建议：

- `id` bigint pk
- `activity_id` bigint
- `user_id` bigint
- `registration_id` bigint
- `signin_record_id` bigint
- `content` text
- `review_status` varchar(20)
- `visibility` varchar(20)
- `publish_status` varchar(20)
- `reject_reason` varchar(500) null
- `resubmit_from_id` bigint null
- `revision_no` int default 1
- `submitted_at` datetime
- `created_at` datetime
- `updated_at` datetime
- `deleted_at` datetime null

状态建议：

- `review_status`
  - `pending`
  - `approved`
  - `rejected`

- `visibility`
  - `self_only`
  - `admin_only`
  - `public`

- `publish_status`
  - `unpublished`
  - `published`

设计说明：

- 第一期默认 `visibility` 可写为 `admin_only` 或 `self_only`，由产品最终定口径
- `resubmit_from_id` 用于串联驳回后的重新填报链路
- `revision_no` 用于标记当前活动下用户第几次提交

索引建议：

- `idx_feedback_activity(activity_id)`
- `idx_feedback_user(user_id)`
- `idx_feedback_review_status(review_status)`
- `idx_feedback_submitted_at(submitted_at)`

重要约束建议：

- 不对 `(activity_id, user_id)` 直接加唯一约束
- 因为驳回后需要允许用户创建新的反馈记录

推荐业务唯一性控制方式：

- 通过应用层保证“同一活动同一用户同时仅存在一条有效的未驳回反馈链路”

## 8.2 `activity_feedback_media`

用途：

- 反馈图片和视频子表

关键字段建议：

- `id` bigint pk
- `feedback_id` bigint
- `file_id` bigint
- `media_type` varchar(20)
- `sort` int
- `cover_flag` tinyint default 0
- `created_at` datetime

状态建议：

- `media_type`
  - `image`
  - `video`

索引建议：

- `idx_feedback_media_feedback(feedback_id)`

## 8.3 `activity_feedback_review_log`

用途：

- 反馈审核与处置日志

关键字段建议：

- `id` bigint pk
- `feedback_id` bigint
- `action_type` varchar(20)
- `reason` varchar(500) null
- `operator_id` bigint
- `created_at` datetime

状态建议：

- `approve`
- `reject`
- `hide`
- `delete`

## 9. 积分模型

## 9.1 `points_rule`

用途：

- 平台默认积分规则

关键字段建议：

- `id` bigint pk
- `rule_code` varchar(50)
- `rule_name` varchar(100)
- `points` int
- `daily_limit` int null
- `status` varchar(20)
- `effective_from` datetime null
- `effective_to` datetime null
- `created_at` datetime
- `updated_at` datetime

预置规则建议：

- `activity_register`
- `activity_signin`
- `activity_feedback`

唯一约束建议：

- `uniq_points_rule_code(rule_code)`

## 9.2 `activity_points_rule`

用途：

- 活动级积分覆盖规则

关键字段建议：

- `id` bigint pk
- `activity_id` bigint
- `rule_code` varchar(50)
- `points` int
- `status` varchar(20)
- `created_at` datetime
- `updated_at` datetime

唯一约束建议：

- `uniq_activity_rule(activity_id, rule_code)`

## 9.3 `member_points_account`

用途：

- 会员积分账户汇总

关键字段建议：

- `id` bigint pk
- `user_id` bigint
- `available_points` int default 0
- `frozen_points` int default 0
- `earned_points` int default 0
- `spent_points` int default 0
- `reversed_points` int default 0
- `updated_at` datetime

唯一约束建议：

- `uniq_points_account_user(user_id)`

## 9.4 `member_points_ledger`

用途：

- 积分流水明细

关键字段建议：

- `id` bigint pk
- `user_id` bigint
- `change_type` varchar(20)
- `biz_type` varchar(50)
- `biz_id` bigint
- `points_delta` int
- `balance_after` int
- `remark` varchar(255) null
- `created_by` bigint null
- `created_at` datetime

类型建议：

- `change_type`
  - `earn`
  - `spend`
  - `refund`
  - `reverse`
  - `adjust`

- `biz_type`
  - `activity_register`
  - `activity_signin`
  - `activity_feedback_grant`
  - `activity_feedback_reversal`
  - `reward_redemption_spend`
  - `reward_redemption_refund`
  - `manual_adjust`

索引建议：

- `idx_points_ledger_user(user_id)`
- `idx_points_ledger_biz(biz_type, biz_id)`
- `idx_points_ledger_created_at(created_at)`

## 9.5 `member_points_grant_record`

用途：

- 积分发放幂等记录

关键字段建议：

- `id` bigint pk
- `user_id` bigint
- `rule_code` varchar(50)
- `biz_type` varchar(50)
- `biz_id` bigint
- `points` int
- `status` varchar(20)
- `granted_at` datetime
- `created_at` datetime

唯一约束建议：

- `uniq_points_grant(user_id, rule_code, biz_type, biz_id)`

说明：

- 可用于防止报名、签到、反馈重复发分

## 10. 奖品与兑换模型

## 10.1 `reward_item`

用途：

- 奖品主表

关键字段建议：

- `id` bigint pk
- `name` varchar(100)
- `description` text
- `level` varchar(30)
- `points_cost` int
- `stock` int
- `reserved_stock` int default 0
- `available_stock` int default 0
- `cover_file_id` bigint null
- `exchange_start_at` datetime
- `exchange_end_at` datetime
- `status` varchar(20)
- `sort` int default 0
- `created_at` datetime
- `updated_at` datetime

状态建议：

- `draft`
- `enabled`
- `disabled`

索引建议：

- `idx_reward_status(status)`
- `idx_reward_exchange_window(exchange_start_at, exchange_end_at)`

## 10.2 `reward_item_media`

用途：

- 奖品图集

关键字段建议：

- `id` bigint pk
- `reward_item_id` bigint
- `file_id` bigint
- `sort` int
- `created_at` datetime

## 10.3 `reward_redemption`

用途：

- 奖品兑换申请单

关键字段建议：

- `id` bigint pk
- `redeem_no` varchar(50)
- `user_id` bigint
- `reward_item_id` bigint
- `points_cost` int
- `quantity` int
- `status` varchar(20)
- `receiver_name` varchar(50)
- `receiver_mobile` varchar(20)
- `receiver_province` varchar(50)
- `receiver_city` varchar(50)
- `receiver_district` varchar(50)
- `receiver_address` varchar(255)
- `remark` varchar(255) null
- `applied_at` datetime
- `approved_at` datetime null
- `shipped_at` datetime null
- `completed_at` datetime null
- `rejected_at` datetime null
- `rejection_reason` varchar(500) null
- `created_at` datetime
- `updated_at` datetime

状态建议：

- `pending`
- `approved`
- `shipped`
- `completed`
- `rejected`
- `cancelled`

唯一约束建议：

- `uniq_redeem_no(redeem_no)`

索引建议：

- `idx_redemption_user(user_id)`
- `idx_redemption_reward(reward_item_id)`
- `idx_redemption_status(status)`
- `idx_redemption_applied_at(applied_at)`

## 10.4 `reward_redemption_log`

用途：

- 兑换状态流转日志

关键字段建议：

- `id` bigint pk
- `redemption_id` bigint
- `status` varchar(20)
- `message` varchar(255) null
- `operator_id` bigint null
- `created_at` datetime

## 10.5 `reward_inventory_log`

用途：

- 奖品库存变动日志

关键字段建议：

- `id` bigint pk
- `reward_item_id` bigint
- `change_type` varchar(30)
- `quantity_delta` int
- `biz_type` varchar(50)
- `biz_id` bigint
- `created_at` datetime

类型建议：

- `reserve`
- `release`
- `deduct`
- `restore`

## 10.6 `reward_shipping`

用途：

- 发货信息

关键字段建议：

- `id` bigint pk
- `redemption_id` bigint
- `company` varchar(100)
- `tracking_no` varchar(100)
- `shipped_at` datetime
- `confirmed_at` datetime null
- `status` varchar(20)
- `created_at` datetime
- `updated_at` datetime

唯一约束建议：

- `uniq_shipping_redemption(redemption_id)`

## 11. 系统配置与通知模型

## 11.1 `system_config`

用途：

- 系统配置中心

关键字段建议：

- `id` bigint pk
- `config_key` varchar(100)
- `config_value` text
- `description` varchar(255) null
- `updated_at` datetime

唯一约束建议：

- `uniq_config_key(config_key)`

推荐配置项：

- `points_exchange_enabled`
- `feedback_image_max_count`
- `feedback_video_max_count`
- `feedback_text_max_length`
- `reward_exchange_annual_start`
- `reward_exchange_annual_end`

## 11.2 `notification_message`

用途：

- 站内通知

关键字段建议：

- `id` bigint pk
- `user_id` bigint
- `type` varchar(30)
- `title` varchar(100)
- `content` varchar(500)
- `read_status` varchar(20)
- `created_at` datetime

## 12. 关键关系总览

建议的主关系如下：

- `department` 1:N `user`
- `user` N:M `role` 通过 `user_role`
- `user` 1:N `auth_identity`
- `activity` 1:N `activity_media`
- `activity` 1:N `activity_registration`
- `activity_registration` 1:0..1 `activity_signin_record`
- `activity` 1:N `activity_feedback`
- `activity_feedback` 1:N `activity_feedback_media`
- `activity_feedback` 1:N `activity_feedback_review_log`
- `user` 1:1 `member_points_account`
- `user` 1:N `member_points_ledger`
- `activity` 1:N `activity_points_rule`
- `reward_item` 1:N `reward_item_media`
- `reward_item` 1:N `reward_redemption`
- `reward_redemption` 1:N `reward_redemption_log`
- `reward_redemption` 1:0..1 `reward_shipping`

## 13. 建表顺序建议

为了减少外键依赖冲突，建议按以下顺序建表：

1. `department`
2. `role`
3. `user`
4. `user_role`
5. `auth_identity`
6. `login_session`
7. `file_asset`
8. `activity`
9. `activity_media`
10. `activity_registration`
11. `activity_signin_qr`
12. `activity_signin_record`
13. `activity_feedback`
14. `activity_feedback_media`
15. `activity_feedback_review_log`
16. `points_rule`
17. `activity_points_rule`
18. `member_points_account`
19. `member_points_ledger`
20. `member_points_grant_record`
21. `reward_item`
22. `reward_item_media`
23. `reward_redemption`
24. `reward_redemption_log`
25. `reward_inventory_log`
26. `reward_shipping`
27. `system_config`
28. `notification_message`

## 14. 需要特别注意的实现点

### 14.1 反馈重复提交控制

- 由于驳回后允许重新填报，数据库层不宜直接对 `activity_feedback(activity_id, user_id)` 做唯一约束
- 建议通过应用层结合事务控制“同一时间仅存在一条有效反馈链路”

### 14.2 反馈积分冲减

- 管理员驳回反馈时，必须写一条负向积分流水
- 同时需要幂等控制，防止重复冲减

### 14.3 兑换库存与积分一致性

- 兑换申请提交时，需要同时完成：
  - 扣减用户可用积分
  - 占用奖品库存
  - 创建兑换申请单
  - 写入库存日志和积分流水

- 兑换驳回时，需要同时完成：
  - 退回用户积分
  - 释放奖品库存
  - 更新兑换单状态

### 14.4 内容运营化预留

虽然第一期不建设公开内容广场，但 `activity_feedback` 仍建议保留以下字段：

- `visibility`
- `publish_status`
- `review_status`

这样后续做公开展示、推荐、精选时不需要整体重构反馈表。

## 15. SQLite 过渡期注意事项

### 15.1 当前阶段建议

在本地开发阶段，建议按以下原则执行：

- 表结构设计继续以最终 `MySQL` 落地为目标
- 字段命名、主外键关系、业务约束不因 `SQLite` 过渡而改变
- 第一版先避免使用强依赖 `MySQL` 方言的 SQL 写法

### 15.2 需要特别留意的差异

- `json` 字段：
  - 设计上可以保留
  - 但本地 `SQLite` 实现时可先退化为 `text`

- 时间字段默认值与函数：
  - 避免直接写死特定数据库函数
  - 推荐更多在应用层生成时间

- 索引能力：
  - 本地 `SQLite` 可先保留核心索引
  - 生产切 `MySQL` 时再做完整索引调优

- 并发与锁：
  - `SQLite` 更适合单机开发和轻量联调
  - 不适合作为正式生产数据库

### 15.3 切换到 MySQL 前的补充工作

- 输出一版面向 `MySQL` 的正式建表 SQL
- 检查字段类型兼容性
- 检查唯一约束和索引是否完整
- 检查事务链路在 `MySQL` 下的实现方式
- 准备从 `SQLite` 迁移到 `MySQL` 的初始化脚本

## 16. 后续文档建议

在本文件基础上，下一步建议继续补齐：

- SQLite 过渡版建表 SQL 初稿
- MySQL 正式版建表 SQL 初稿
- 初始化字典与默认积分规则脚本
- 关键事务时序设计文档
- 后台运营字段说明文档

## 17. 当前确认结论

- 反馈采用“主表 + 媒体子表 + 审核日志”模型
- 反馈驳回后允许重新填报，重新填报创建新记录
- 积分采用“账户 + 流水 + 发放幂等记录”模型
- 兑换采用“申请单 + 状态日志 + 库存日志 + 发货信息”模型
- 文件统一沉淀到 `file_asset`
- 内容运营型能力通过反馈表扩展字段预留，不在第一期直接开放
- 生产数据库目标为 `MySQL`
- 本地开发阶段先使用 `SQLite` 过渡
