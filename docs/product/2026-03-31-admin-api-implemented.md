# 管理员端已实现接口联调文档

## 1. 文档目的

本文档只覆盖当前仓库里已经实际落地并通过测试的管理员端接口，用于本地联调和后台页面对接。

设计稿仍以以下文档为准：

- `docs/product/2026-03-31-admin-api-design.md`
- `docs/product/2026-03-31-api-design.md`

本文档强调的是“当前已实现并可联调”的管理员端接口，不是完整规划稿。

## 2. 联调前提

### 2.1 本地启动

```bash
npm install
npm run db:reset
npm run dev:backend
```

默认服务地址：

- `http://localhost:3000`

健康检查：

- `GET /api/health`

### 2.2 当前鉴权方式

当前管理员接口仍处于骨架阶段，临时通过请求头 `x-user-id` 注入身份，并在服务端校验是否具备管理员角色。

示例：

```bash
curl -H "x-user-id: 1" "http://localhost:3000/api/admin/activities"
```

当前 seed 内：

- `x-user-id: 1` 为管理员

若未传或传入非法值，返回：

- `401 Missing or invalid x-user-id header`

若传入的是普通会员，返回：

- `403 Admin access required`

### 2.3 当前审计实现

当前后台所有已落地的管理员写接口，都会在同一事务内写入统一 `operation_log`。

当前已覆盖：

- 活动创建、编辑
- 反馈通过、驳回
- 平台积分规则修改
- 活动积分规则修改
- 奖品创建、编辑
- 兑换通过、发货、驳回

## 3. 当前已实现接口清单

### 3.1 活动管理

- `GET /api/admin/activities`
- `POST /api/admin/activities`
- `PUT /api/admin/activities/:activityId`
- `GET /api/admin/activities/:activityId/registrations`
- `GET /api/admin/activities/:activityId/signins`

### 3.2 反馈管理

- `GET /api/admin/activities/:activityId/feedbacks`
- `GET /api/admin/feedbacks/:feedbackId`
- `POST /api/admin/feedbacks/:feedbackId/approve`
- `POST /api/admin/feedbacks/:feedbackId/reject`

### 3.3 兑换处理

- `GET /api/admin/rewards`
- `POST /api/admin/rewards`
- `PUT /api/admin/rewards/:rewardId`
- `GET /api/admin/reward-redemptions`
- `GET /api/admin/reward-redemptions/:id`
- `POST /api/admin/reward-redemptions/:id/approve`
- `POST /api/admin/reward-redemptions/:id/ship`
- `POST /api/admin/reward-redemptions/:id/reject`

### 3.4 积分规则与积分查询

- `GET /api/admin/points/rules`
- `PUT /api/admin/points/rules/:ruleCode`
- `GET /api/admin/activities/:activityId/points-rules`
- `PUT /api/admin/activities/:activityId/points-rules/:ruleCode`
- `GET /api/admin/points/ledger`

### 3.5 操作日志审计

- `GET /api/admin/operation-logs`

## 4. 活动管理接口

### 4.1 获取活动管理列表

`GET /api/admin/activities`

查询参数：

- `keyword`
- `status`
- `signupStatus`
- `page`
- `pageSize`

示例：

```bash
curl -H "x-user-id: 1" \
  "http://localhost:3000/api/admin/activities?keyword=%E5%AE%89%E5%85%A8&page=1&pageSize=10"
```

返回重点字段：

- `activityId`
- `title`
- `location`
- `startAt`
- `endAt`
- `signupStartAt`
- `signupEndAt`
- `capacity`
- `registeredCount`
- `status`
- `signupStatus`
- `feedbackEnabled`

### 4.2 创建活动

`POST /api/admin/activities`

请求体重点字段：

- `title`
- `summary`
- `content`
- `location`
- `coverFileId`
- `galleryFileIds`
- `startAt`
- `endAt`
- `signupStartAt`
- `signupEndAt`
- `capacity`
- `feedbackEnabled`
- `feedbackStartAt`
- `feedbackEndAt`
- `publishNow`

示例：

```bash
curl -X POST -H "x-user-id: 1" -H "Content-Type: application/json" \
  -d '{"title":"职工羽毛球赛","summary":"春季羽毛球友谊赛。","content":"按部门分组进行友谊比赛。","location":"体育馆","coverFileId":2,"galleryFileIds":[],"startAt":"2026-04-18 09:00:00","endAt":"2026-04-18 12:00:00","signupStartAt":"2026-03-25 09:00:00","signupEndAt":"2026-04-10 18:00:00","capacity":64,"feedbackEnabled":true,"feedbackStartAt":"2026-04-18 12:00:00","feedbackEndAt":"2026-04-25 23:59:59","publishNow":true}' \
  "http://localhost:3000/api/admin/activities"
```

当前已实现行为：

- `publishNow=false` 时保存为 `draft`
- `publishNow=true` 时按当前时间自动推导 `status` 和 `signupStatus`
- 校验封面文件必须存在且为图片
- 校验反馈时间窗不能早于活动结束时间
- 创建时写入活动主表并初始化活动图集

成功返回重点字段：

- `activityId`
- `title`
- `status`
- `signupStatus`
- `feedbackEnabled`

## 8. 操作日志接口

### 8.1 获取操作日志列表

`GET /api/admin/operation-logs`

查询参数：

- `module`
- `action`
- `operatorId`
- `dateFrom`
- `dateTo`
- `page`
- `pageSize`

示例：

```bash
curl -H "x-user-id: 1" \
  "http://localhost:3000/api/admin/operation-logs?module=reward_redemption&action=reject&page=1&pageSize=10"
```

返回重点字段：

- `logId`
- `module`
- `bizId`
- `action`
- `operatorId`
- `operatorName`
- `detail`
- `createdAt`

当前已实现行为：

- 按 `createdAt` 倒序、`id` 倒序返回
- `detail` 已由 JSON 字符串解析为对象返回
- 支持按模块、动作、操作人、时间范围分页筛选
- `dateFrom` 不得晚于 `dateTo`

### 4.3 编辑活动

`PUT /api/admin/activities/:activityId`

请求体与创建活动一致。

示例：

```bash
curl -X PUT -H "x-user-id: 1" -H "Content-Type: application/json" \
  -d '{"title":"职工读书分享会升级版","summary":"围绕年度主题书单进行扩展交流。","content":"增加分组讨论和现场提问环节。","location":"职工书屋二层","coverFileId":3,"galleryFileIds":[2],"startAt":"2026-04-09 19:00:00","endAt":"2026-04-09 21:30:00","signupStartAt":"2026-03-25 09:00:00","signupEndAt":"2026-04-08 18:00:00","capacity":60,"feedbackEnabled":true,"feedbackStartAt":"2026-04-09 21:30:00","feedbackEndAt":"2026-04-21 23:59:59","publishNow":true}' \
  "http://localhost:3000/api/admin/activities/3"
```

当前已实现行为：

- 若不传 `publishNow`，沿用活动当前是否为草稿的发布模式
- 编辑时会整体替换活动图集
- 新容量不得小于当前已报名人数
- 已结束活动不允许修改核心时间字段

成功返回重点字段：

- `activityId`
- `title`
- `status`
- `signupStatus`
- `feedbackEnabled`

### 4.4 获取活动报名名单

`GET /api/admin/activities/:activityId/registrations`

查询参数：

- `status`
- `keyword`
- `page`
- `pageSize`

示例：

```bash
curl -H "x-user-id: 1" \
  "http://localhost:3000/api/admin/activities/1/registrations?page=1&pageSize=10"
```

返回重点字段：

- `registrationId`
- `userId`
- `userName`
- `mobile`
- `departmentName`
- `registrationStatus`
- `registeredAt`
- `signinRecordId`
- `signinStatus`
- `signinAt`
- `feedbackStatus`

当前约定：

- 未签到时 `signinStatus` 返回 `not_signed_in`
- 未提交反馈时 `feedbackStatus` 返回 `not_submitted`
- 已提交过多版反馈时，返回最新一版反馈状态

### 4.5 获取活动签到记录

`GET /api/admin/activities/:activityId/signins`

查询参数：

- `status`
- `keyword`
- `page`
- `pageSize`

示例：

```bash
curl -H "x-user-id: 1" \
  "http://localhost:3000/api/admin/activities/1/signins?page=1&pageSize=10"
```

返回重点字段：

- `signinRecordId`
- `registrationId`
- `userId`
- `userName`
- `mobile`
- `departmentName`
- `signinMethod`
- `signinStatus`
- `signinAt`
- `verifiedBy`
- `feedbackStatus`

当前约定：

- `feedbackStatus` 返回该签到记录关联会员在该活动下最新一版反馈状态
- 若尚未提交反馈，则返回 `not_submitted`

## 5. 反馈管理接口

### 5.1 获取活动反馈列表

`GET /api/admin/activities/:activityId/feedbacks`

查询参数：

- `reviewStatus`
- `keyword`
- `page`
- `pageSize`

示例：

```bash
curl -H "x-user-id: 1" \
  "http://localhost:3000/api/admin/activities/1/feedbacks?page=1&pageSize=10"
```

返回重点字段：

- `feedbackId`
- `userId`
- `userName`
- `departmentName`
- `revisionNo`
- `reviewStatus`
- `submittedAt`
- `rejectReason`
- `pointsGrantStatus`
- `pointsReversalStatus`

其中：

- `pointsGrantStatus` 当前会返回 `granted` 或 `not_granted`
- `pointsReversalStatus` 当前会返回 `reversed` 或 `not_reversed`

### 5.2 获取反馈详情

`GET /api/admin/feedbacks/:feedbackId`

示例：

```bash
curl -H "x-user-id: 1" \
  "http://localhost:3000/api/admin/feedbacks/3"
```

返回重点字段：

- `activity`
- `member`
- `content`
- `images`
- `videos`
- `reviewStatus`
- `rejectReason`
- `submittedAt`
- `resubmitFromId`
- `revisionNo`
- `pointsGrantRecord`
- `pointsReversalRecord`
- `reviewLogs`

### 5.3 审核通过反馈

`POST /api/admin/feedbacks/:feedbackId/approve`

示例：

```bash
curl -X POST -H "x-user-id: 1" \
  "http://localhost:3000/api/admin/feedbacks/3/approve"
```

当前已实现行为：

- 仅 `pending` 状态允许通过
- 更新反馈审核状态为 `approved`
- 写反馈审核日志
- 不重复发放积分

成功返回示例：

```json
{
  "feedbackId": 3,
  "reviewStatus": "approved"
}
```

### 5.4 驳回反馈

`POST /api/admin/feedbacks/:feedbackId/reject`

请求体：

```json
{
  "reason": "内容仍然偏泛，请补充更具体的现场反馈。"
}
```

示例：

```bash
curl -X POST -H "x-user-id: 1" -H "Content-Type: application/json" \
  -d '{"reason":"内容仍然偏泛，请补充更具体的现场反馈。"}' \
  "http://localhost:3000/api/admin/feedbacks/3/reject"
```

当前已实现行为：

- 仅 `pending` 状态允许驳回
- 驳回原因必填
- 在同一事务里完成：
  - 更新反馈为 `rejected`
  - 写驳回原因
  - 冲减该条反馈已发放积分
  - 写积分流水
  - 更新积分账户
  - 写审核日志

成功返回示例：

```json
{
  "feedbackId": 3,
  "reviewStatus": "rejected",
  "pointsReversed": 15
}
```

## 6. 奖品管理接口

### 6.1 获取奖品列表

`GET /api/admin/rewards`

查询参数：

- `keyword`
- `status`
- `page`
- `pageSize`

示例：

```bash
curl -H "x-user-id: 1" \
  "http://localhost:3000/api/admin/rewards?status=enabled&page=1&pageSize=10"
```

返回重点字段：

- `rewardId`
- `name`
- `description`
- `level`
- `pointsCost`
- `stock`
- `reservedStock`
- `availableStock`
- `coverUrl`
- `exchangeStartAt`
- `exchangeEndAt`
- `status`
- `sort`

### 6.2 创建奖品

`POST /api/admin/rewards`

请求体重点字段：

- `name`
- `description`
- `level`
- `pointsCost`
- `stock`
- `coverFileId`
- `galleryFileIds`
- `exchangeStartAt`
- `exchangeEndAt`
- `status`
- `sort`

示例：

```bash
curl -X POST -H "x-user-id: 1" -H "Content-Type: application/json" \
  -d '{"name":"工会运动毛巾","description":"适合活动纪念兑换。","level":"basic","pointsCost":15,"stock":80,"coverFileId":8,"galleryFileIds":[9,10],"exchangeStartAt":"2026-12-01 00:00:00","exchangeEndAt":"2026-12-31 23:59:59","status":"enabled","sort":4}' \
  "http://localhost:3000/api/admin/rewards"
```

当前已实现行为：

- 创建时初始化 `reservedStock=0`、`availableStock=stock`
- 封面文件必须为图片
- 图集文件当前只允许图片
- 兑换时间窗必须合法

### 6.3 编辑奖品

`PUT /api/admin/rewards/:rewardId`

请求体与创建奖品基本一致，但有一条额外限制：

- `pointsCost` 创建后不可修改

示例：

```bash
curl -X PUT -H "x-user-id: 1" -H "Content-Type: application/json" \
  -d '{"name":"工会保温杯升级版","description":"年度积分兑换奖品，升级款。","level":"standard","stock":60,"coverFileId":9,"galleryFileIds":[8],"exchangeStartAt":"2026-12-05 00:00:00","exchangeEndAt":"2026-12-31 23:59:59","status":"disabled","sort":6}' \
  "http://localhost:3000/api/admin/rewards/1"
```

当前已实现行为：

- 编辑时整体替换奖品图集
- 库存不能小于当前 `reservedStock`
- 关闭奖品会阻止新兑换，但不影响已有兑换单
- 若请求中试图修改 `pointsCost`，接口直接拒绝

## 7. 兑换处理接口

### 7.1 获取兑换申请列表

`GET /api/admin/reward-redemptions`

查询参数：

- `status`
- `keyword`
- `page`
- `pageSize`

示例：

```bash
curl -H "x-user-id: 1" \
  "http://localhost:3000/api/admin/reward-redemptions?status=pending&page=1&pageSize=10"
```

返回重点字段：

- `redemptionId`
- `redeemNo`
- `userId`
- `userName`
- `rewardItemId`
- `rewardName`
- `pointsCost`
- `quantity`
- `status`
- `appliedAt`

### 7.2 获取兑换申请详情

`GET /api/admin/reward-redemptions/:id`

示例：

```bash
curl -H "x-user-id: 1" \
  "http://localhost:3000/api/admin/reward-redemptions/2"
```

返回重点字段：

- `member`
- `reward`
- `receiver`
- `pointsSpendRecord`
- `pointsRefundRecord`
- `shipping`
- `statusLogs`
- `rejectReason`

### 7.3 审核通过兑换申请

`POST /api/admin/reward-redemptions/:id/approve`

示例：

```bash
curl -X POST -H "x-user-id: 1" \
  "http://localhost:3000/api/admin/reward-redemptions/1/approve"
```

当前已实现行为：

- 仅 `pending` 状态允许通过
- 更新兑换状态为 `approved`
- 写兑换状态日志

成功返回示例：

```json
{
  "redemptionId": 1,
  "status": "approved"
}
```

### 7.4 发货

`POST /api/admin/reward-redemptions/:id/ship`

请求体：

```json
{
  "company": "顺丰",
  "trackingNo": "SF999888777"
}
```

示例：

```bash
curl -X POST -H "x-user-id: 1" -H "Content-Type: application/json" \
  -d '{"company":"顺丰","trackingNo":"SF999888777"}' \
  "http://localhost:3000/api/admin/reward-redemptions/1/ship"
```

当前已实现行为：

- 仅 `approved` 状态允许发货
- 物流公司和单号必填
- 在同一事务里完成：
  - 更新兑换状态为 `shipped`
  - 写物流记录
  - 库存从“占用”转“实扣”
  - 写库存日志
  - 写兑换状态日志

成功返回示例：

```json
{
  "redemptionId": 1,
  "status": "shipped"
}
```

### 7.5 驳回兑换申请

`POST /api/admin/reward-redemptions/:id/reject`

请求体：

```json
{
  "reason": "库存异常，兑换申请驳回。"
}
```

示例：

```bash
curl -X POST -H "x-user-id: 1" -H "Content-Type: application/json" \
  -d '{"reason":"库存异常，兑换申请驳回。"}' \
  "http://localhost:3000/api/admin/reward-redemptions/1/reject"
```

当前已实现行为：

- 仅 `pending` 或 `approved` 状态允许驳回
- 驳回原因必填
- 在同一事务里完成：
  - 更新兑换状态为 `rejected`
  - 退回积分
  - 释放库存占用
  - 写积分流水
  - 写库存日志
  - 写兑换状态日志

成功返回示例：

```json
{
  "redemptionId": 1,
  "status": "rejected",
  "pointsRefunded": 20
}
```

## 7. 积分规则与积分查询接口

### 7.1 获取平台积分规则

`GET /api/admin/points/rules`

示例：

```bash
curl -H "x-user-id: 1" \
  "http://localhost:3000/api/admin/points/rules"
```

返回重点字段：

- `ruleCode`
- `ruleName`
- `points`
- `dailyLimit`
- `status`
- `effectiveFrom`
- `effectiveTo`

### 7.2 更新平台积分规则

`PUT /api/admin/points/rules/:ruleCode`

请求体：

```json
{
  "points": 20,
  "dailyLimit": 2,
  "status": "enabled",
  "effectiveFrom": "2026-04-01 00:00:00",
  "effectiveTo": null
}
```

示例：

```bash
curl -X PUT -H "x-user-id: 1" -H "Content-Type: application/json" \
  -d '{"points":20,"dailyLimit":2,"status":"enabled","effectiveFrom":"2026-04-01 00:00:00","effectiveTo":null}' \
  "http://localhost:3000/api/admin/points/rules/activity_feedback"
```

当前已实现行为：

- 校验分值必须为非负整数
- 校验每日上限必须为正整数或空
- 校验状态只能为 `enabled` 或 `disabled`
- 更新平台默认积分规则

### 7.3 获取活动积分覆盖规则

`GET /api/admin/activities/:activityId/points-rules`

示例：

```bash
curl -H "x-user-id: 1" \
  "http://localhost:3000/api/admin/activities/1/points-rules"
```

返回重点字段：

- `ruleCode`
- `ruleName`
- `defaultPoints`
- `overridePoints`
- `status`

### 7.4 更新活动积分覆盖规则

`PUT /api/admin/activities/:activityId/points-rules/:ruleCode`

请求体：

```json
{
  "points": 18,
  "status": "enabled"
}
```

示例：

```bash
curl -X PUT -H "x-user-id: 1" -H "Content-Type: application/json" \
  -d '{"points":18,"status":"enabled"}' \
  "http://localhost:3000/api/admin/activities/1/points-rules/activity_signin"
```

当前已实现行为：

- 活动级规则按 `activityId + ruleCode` 做 `upsert`
- 不会影响平台默认规则

### 7.5 获取积分流水

`GET /api/admin/points/ledger`

查询参数：

- `userId`
- `activityId`
- `bizType`
- `dateFrom`
- `dateTo`
- `page`
- `pageSize`

示例：

```bash
curl -H "x-user-id: 1" \
  "http://localhost:3000/api/admin/points/ledger?userId=3&bizType=activity_feedback_reversal&page=1&pageSize=10"
```

返回重点字段：

- `ledgerId`
- `userId`
- `userName`
- `bizType`
- `bizId`
- `changeType`
- `pointsDelta`
- `balanceAfter`
- `remark`
- `createdBy`
- `createdAt`
- `activityId`

## 8. 当前未实现范围

管理员端以下接口目前仍未落地：

- 活动创建、编辑
- 报名名单查询
- 签到记录查询
- 后台积分流水查询与人工调分
- 奖品列表、创建、编辑

## 9. 本地验证

当前管理员端已实现接口对应的自动化验证命令：

```bash
npm run db:reset
npm test
```

管理员端新增测试文件：

- `backend/tests/admin-feedback.test.js`
- `backend/tests/admin-redemptions.test.js`
- `backend/tests/admin-points.test.js`
