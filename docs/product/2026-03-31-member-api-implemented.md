# 会员端已实现接口联调文档

## 1. 文档目的

本文档只覆盖当前仓库里已经实际落地并通过测试的会员端接口，用于本地联调和前后端对接。

设计稿仍以以下文档为准：

- `docs/product/2026-03-31-api-design.md`
- `docs/product/2026-03-31-frontend-page-flow.md`

本文档强调的是“当前可调通的实际接口”，不是完整规划稿。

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

当前会员接口仍处于骨架阶段，临时通过请求头 `x-user-id` 注入会员身份。

示例：

```bash
curl -H "x-user-id: 2" "http://localhost:3000/api/member/activities"
```

若未传或传入非法值，返回：

- `401 Missing or invalid x-user-id header`

### 2.3 演示用户

当前 seed 内常用会员账号：

- `x-user-id: 2` 张三
- `x-user-id: 3` 李四
- `x-user-id: 4` 王五
- `x-user-id: 5` 赵六

### 2.4 当前 seed 限制

本地 seed 初始化后，`points_exchange_enabled` 默认是 `false`。

这意味着：

- 奖品列表和奖品详情接口可以正常查看
- 兑换申请接口默认会因为“未开放兑换”而失败

如果需要联调兑换申请成功链路，可在本地执行：

```sql
UPDATE system_config
SET config_value = 'true'
WHERE config_key = 'points_exchange_enabled';
```

## 3. 当前已实现接口清单

### 3.1 活动相关

- `GET /api/member/activities`
- `GET /api/member/my-activities`
- `GET /api/member/activities/:activityId`
- `POST /api/member/activities/:activityId/registrations`
- `POST /api/member/activities/:activityId/signins`
- `GET /api/member/activities/:activityId/feedback`
- `POST /api/member/activities/:activityId/feedback`
- `POST /api/member/activities/:activityId/feedback/resubmit`

### 3.2 积分相关

- `GET /api/member/points/account`
- `GET /api/member/points/ledger`

### 3.3 奖品与兑换相关

- `GET /api/member/rewards`
- `GET /api/member/rewards/:rewardId`
- `POST /api/member/reward-redemptions`
- `GET /api/member/reward-redemptions`
- `GET /api/member/reward-redemptions/:id`

## 4. 活动接口

### 4.1 获取活动列表

`GET /api/member/activities`

查询参数：

- `status`
  - 当前支持：`signup_open`、`upcoming`、`finished`
- `page`
- `pageSize`

示例：

```bash
curl -H "x-user-id: 2" "http://localhost:3000/api/member/activities?status=signup_open"
```

返回示例：

```json
{
  "items": [
    {
      "activityId": 3,
      "title": "职工读书分享会",
      "coverUrl": "/uploads/activity/reading-cover.jpg",
      "summary": "围绕年度主题书单进行阅读分享。",
      "location": "职工书屋",
      "startAt": "2026-04-08 19:00:00",
      "endAt": "2026-04-08 21:00:00",
      "signupStatus": "open",
      "capacity": 50,
      "registeredCount": 1,
      "currentUserRegistrationStatus": "registered"
    }
  ],
  "page": 1,
  "pageSize": 10,
  "total": 1
}
```

### 4.2 获取我的活动列表

`GET /api/member/my-activities`

查询参数：

- `status`
  - 当前支持：`registered`、`signed_in`、`feedback_pending`、`feedback_submitted`、`feedback_rejected`、`feedback_approved`
- `page`
- `pageSize`

示例：

```bash
curl -H "x-user-id: 4" "http://localhost:3000/api/member/my-activities?status=feedback_pending"
```

返回重点字段：

- `registrationStatus`
- `signinStatus`
- `feedbackStatus`
- `feedbackReviewStatus`
- `actionCode`

### 4.3 获取活动详情

`GET /api/member/activities/:activityId`

示例：

```bash
curl -H "x-user-id: 4" "http://localhost:3000/api/member/activities/1"
```

返回重点字段：

- 活动基础信息
- `registrationStatus`
- `signinStatus`
- `feedbackStatus`
- `feedbackReviewStatus`
- `canRegister`
- `canCancelRegistration`
- `canSignin`
- `canSubmitFeedback`
- `canResubmitFeedback`

### 4.4 活动报名

`POST /api/member/activities/:activityId/registrations`

示例：

```bash
curl -X POST -H "x-user-id: 3" \
  "http://localhost:3000/api/member/activities/3/registrations"
```

成功返回示例：

```json
{
  "activityId": 3,
  "registrationId": 8,
  "userId": 3,
  "registrationStatus": "registered",
  "pointsGranted": 5
}
```

当前已实现校验：

- 活动存在
- 报名状态为 `open`
- 活动未满员
- 当前用户未重复报名

### 4.5 活动签到

`POST /api/member/activities/:activityId/signins`

请求体：

```json
{
  "qrCode": "SAFETY_TRAINING_SIGNIN"
}
```

示例：

```bash
curl -X POST -H "x-user-id: 4" -H "Content-Type: application/json" \
  -d '{"qrCode":"SAFETY_TRAINING_SIGNIN"}' \
  "http://localhost:3000/api/member/activities/2/signins"
```

成功返回示例：

```json
{
  "activityId": 2,
  "signinRecordId": 4,
  "userId": 4,
  "registrationStatus": "signed_in",
  "signinMethod": "qr",
  "pointsGranted": 10
}
```

当前已实现校验：

- 活动存在
- 已报名
- 未重复签到
- 签到码必填
- 签到码存在且启用
- 当前时间在签到码有效期内

### 4.6 查询当前活动反馈

`GET /api/member/activities/:activityId/feedback`

示例：

```bash
curl -H "x-user-id: 2" "http://localhost:3000/api/member/activities/1/feedback"
```

返回示例：

```json
{
  "feedbackId": 1,
  "content": "活动组织得很顺畅，路线安排合理，现场氛围很好。",
  "reviewStatus": "approved",
  "rejectReason": null,
  "submittedAt": "2026-03-10 13:00:00",
  "images": [
    {
      "fileId": 4,
      "url": "/uploads/feedback/member01-photo-1.jpg"
    }
  ],
  "videos": [
    {
      "fileId": 5,
      "url": "/uploads/feedback/member01-video-1.mp4"
    }
  ],
  "pointsGrantAmount": 15,
  "pointsReversalAmount": 0
}
```

### 4.7 首次提交活动反馈

`POST /api/member/activities/:activityId/feedback`

请求体：

```json
{
  "content": "活动组织紧凑，互动环节设计得很好。",
  "imageFileIds": [4],
  "videoFileIds": [5]
}
```

示例：

```bash
curl -X POST -H "x-user-id: 4" -H "Content-Type: application/json" \
  -d '{"content":"活动组织紧凑，互动环节设计得很好。","imageFileIds":[4],"videoFileIds":[5]}' \
  "http://localhost:3000/api/member/activities/1/feedback"
```

成功返回示例：

```json
{
  "activityId": 1,
  "feedbackId": 4,
  "userId": 4,
  "reviewStatus": "pending",
  "pointsGranted": 15
}
```

当前已实现校验：

- 活动存在
- 已报名
- 已签到
- 活动允许反馈
- 当前不存在未驳回反馈

### 4.8 驳回后重新提交反馈

`POST /api/member/activities/:activityId/feedback/resubmit`

请求体：

```json
{
  "content": "重新补充真实活动感受。",
  "imageFileIds": [6, 7],
  "videoFileIds": [11]
}
```

成功返回结构与首次提交一致。

当前已实现校验：

- 活动存在
- 已报名
- 已签到
- 活动允许反馈
- 最近一条反馈状态必须为 `rejected`

## 5. 积分接口

### 5.1 查询积分账户

`GET /api/member/points/account`

示例：

```bash
curl -H "x-user-id: 3" "http://localhost:3000/api/member/points/account"
```

返回示例：

```json
{
  "availablePoints": 15,
  "frozenPoints": 0,
  "earnedPoints": 35,
  "spentPoints": 0,
  "reversedPoints": 20
}
```

### 5.2 查询积分明细

`GET /api/member/points/ledger`

查询参数：

- `bizType`
- `page`
- `pageSize`

示例：

```bash
curl -H "x-user-id: 3" \
  "http://localhost:3000/api/member/points/ledger?bizType=activity_feedback_grant"
```

返回示例：

```json
{
  "items": [
    {
      "ledgerId": 9,
      "changeType": "earn",
      "bizType": "activity_feedback_grant",
      "bizId": 3,
      "pointsDelta": 15,
      "balanceAfter": 30,
      "remark": "重新提交反馈积分",
      "createdAt": "2026-03-11 09:00:00"
    }
  ],
  "page": 1,
  "pageSize": 10,
  "total": 2
}
```

## 6. 奖品与兑换接口

### 6.1 查询奖品列表

`GET /api/member/rewards`

查询参数：

- `status`
  - 当前支持：`exchangeable`、`insufficient_points`、`out_of_stock`、`not_started`、`ended`
- `page`
- `pageSize`

示例：

```bash
curl -H "x-user-id: 2" "http://localhost:3000/api/member/rewards"
```

返回重点字段：

- `rewardId`
- `name`
- `coverUrl`
- `pointsCost`
- `availableStock`
- `exchangeStatus`
- `exchangeStatusText`

说明：

- 当前状态口径同时受全局兑换开关、奖品时间窗、库存和当前积分影响

### 6.2 查询奖品详情

`GET /api/member/rewards/:rewardId`

示例：

```bash
curl -H "x-user-id: 2" "http://localhost:3000/api/member/rewards/1"
```

返回重点字段：

- 奖品基础信息
- 图集 `media`
- `canRedeem`
- `redeemDisabledReason`

### 6.3 提交兑换申请

`POST /api/member/reward-redemptions`

请求体：

```json
{
  "rewardItemId": 1,
  "quantity": 1,
  "receiverName": "张三",
  "receiverMobile": "13900000002",
  "receiverProvince": "上海市",
  "receiverCity": "上海市",
  "receiverDistrict": "浦东新区",
  "receiverAddress": "世纪大道100号",
  "remark": "工作日收件"
}
```

示例：

```bash
curl -X POST -H "x-user-id: 2" -H "Content-Type: application/json" \
  -d '{"rewardItemId":1,"quantity":1,"receiverName":"张三","receiverMobile":"13900000002","receiverProvince":"上海市","receiverCity":"上海市","receiverDistrict":"浦东新区","receiverAddress":"世纪大道100号","remark":"工作日收件"}' \
  "http://localhost:3000/api/member/reward-redemptions"
```

成功返回示例：

```json
{
  "redemptionId": 4,
  "redeemNo": "RD20261215020004",
  "userId": 2,
  "rewardItemId": 1,
  "status": "pending",
  "pointsCost": 20
}
```

当前已实现校验：

- 奖品存在
- 兑换数量合法
- 兑换开关已开启
- 在兑换时间窗内
- 库存充足
- 用户积分充足

### 6.4 查询兑换记录列表

`GET /api/member/reward-redemptions`

查询参数：

- `status`
- `page`
- `pageSize`

示例：

```bash
curl -H "x-user-id: 4" "http://localhost:3000/api/member/reward-redemptions?status=shipped"
```

返回重点字段：

- `redemptionId`
- `redeemNo`
- `rewardName`
- `coverUrl`
- `pointsCost`
- `status`
- `statusText`
- `appliedAt`

### 6.5 查询兑换记录详情

`GET /api/member/reward-redemptions/:id`

示例：

```bash
curl -H "x-user-id: 4" "http://localhost:3000/api/member/reward-redemptions/3"
```

返回重点字段：

- 兑换单基础信息
- 奖品信息 `reward`
- 收货信息 `receiver`
- 物流信息 `shipping`
- 流转日志 `logs`
- 驳回原因 `rejectionReason`

## 7. 当前未实现接口

截至当前版本，以下会员端能力仍未落地：

- 取消报名
- 兑换申请列表之外的筛选增强
- 前台上传接口
- 管理员端全部接口
- 反馈驳回处理后台接口
- 兑换审核、发货、驳回后台接口

## 8. 验证结果

当前会员端已实现接口相关后端测试已全部通过。

本地验证命令：

```bash
npm run db:reset
npm test
```
