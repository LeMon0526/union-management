# 工会活动管理 H5 接口设计文档

## 1. 文档目的

本文档用于整理第一期产品范围内的接口设计，覆盖会员端与管理员端的主要接口、接口职责、关键入参、核心返回字段、状态约束与业务校验规则。

本文件与其他文档的关系如下：

- `CONTEXT.md`：维护总体需求、业务范围、核心规则、数据对象
- `docs/product/2026-03-31-frontend-page-flow.md`：维护前端页面状态机与跳转关系
- 本文档：维护接口设计

## 2. 接口设计原则

### 2.1 基本原则

- 统一采用 REST 风格接口
- 前后端接口按会员端和管理员端分域
- 上传接口与业务提交接口分离
- 所有关键状态变更都必须可审计

### 2.2 鉴权原则

- 会员端接口统一使用会员登录态访问
- 管理员端接口统一要求管理员角色
- 管理员接口即使在同一套 H5 中，也必须做服务端权限校验

### 2.3 上传原则

- 文件先通过上传接口获取 `fileId`
- 业务提交接口只接收 `fileId` 列表
- 反馈、活动图片、奖品图片统一走文件资源中心

### 2.4 积分原则

- 所有积分变化必须写入积分明细
- 反馈提交发分与驳回冲减都必须可追溯
- 同一业务动作必须支持幂等控制，避免重复发分或重复冲减

### 2.5 兑换原则

- 兑换申请提交时立即扣减可用积分并占用库存
- 若管理员驳回或兑换失败，必须自动回滚积分与库存
- 积分扣减与库存占用必须放在同一事务内

## 3. 通用约定

### 3.1 接口前缀

- 会员端：`/api/member`
- 管理员端：`/api/admin`
- 通用能力：`/api/common`

### 3.2 通用分页参数

- `page`
- `pageSize`

### 3.3 通用列表返回结构

```json
{
  "list": [],
  "page": 1,
  "pageSize": 10,
  "total": 0
}
```

### 3.4 通用错误语义

建议统一错误语义：

- `400`：参数错误
- `401`：未登录或登录失效
- `403`：无权限
- `404`：资源不存在
- `409`：状态冲突或重复操作
- `422`：业务校验不通过

## 4. 通用能力接口

### 4.1 文件上传

#### `POST /api/common/uploads`

用途：

- 上传图片或视频文件

请求方式：

- `multipart/form-data`

请求参数：

- `file`
- `bizType`
  - 可选值建议包括：
    - `activity_cover`
    - `activity_gallery`
    - `feedback_image`
    - `feedback_video`
    - `reward_image`

返回重点字段：

```json
{
  "fileId": 101,
  "url": "https://example.com/file.jpg",
  "mimeType": "image/jpeg",
  "fileSize": 123456,
  "width": 1080,
  "height": 720,
  "duration": 0
}
```

关键校验：

- 文件类型必须符合业务限制
- 文件大小必须符合平台配置
- 视频时长必须符合短视频限制

## 5. 会员端接口

## 5.1 活动相关

### `GET /api/member/activities`

用途：

- 获取活动列表

查询参数：

- `status`
  - 建议值：
    - `signup_open`
    - `upcoming`
    - `finished`
- `page`
- `pageSize`

返回重点字段：

- `activityId`
- `title`
- `coverUrl`
- `summary`
- `location`
- `startAt`
- `endAt`
- `signupStatus`
- `capacity`
- `registeredCount`
- `currentUserRegistrationStatus`

### `GET /api/member/activities/:activityId`

用途：

- 获取活动详情

返回重点字段：

- 活动基础信息
- 图文详情
- 报名时间
- 活动时间
- 地点
- 报名状态
- 当前用户状态：
  - `registrationStatus`
  - `signinStatus`
  - `feedbackStatus`
  - `feedbackReviewStatus`
- 前端按钮控制字段：
  - `canRegister`
  - `canCancelRegistration`
  - `canSignin`
  - `canSubmitFeedback`
  - `canResubmitFeedback`

### `POST /api/member/activities/:activityId/registrations`

用途：

- 活动报名

请求体：

```json
{}
```

成功后动作：

- 创建报名记录
- 占用活动名额
- 发放报名积分

关键校验：

- 活动存在
- 在报名时间内
- 活动未满员
- 当前用户未重复报名

### `DELETE /api/member/activities/:activityId/registrations`

用途：

- 取消报名

关键校验：

- 已存在有效报名记录
- 未超过允许取消的时间点
- 未签到

### `POST /api/member/activities/:activityId/signins`

用途：

- 会员扫码签到

请求体：

```json
{
  "qrCode": "SIGNIN_CODE_123"
}
```

成功后动作：

- 写入签到记录
- 更新报名状态
- 发放签到积分

关键校验：

- 当前用户已报名
- 未重复签到
- 签到码有效
- 当前时间在签到有效期内

## 5.2 我的活动与反馈

### `GET /api/member/my-activities`

用途：

- 获取我的活动列表

查询参数：

- `status`
  - 建议值：
    - `registered`
    - `signed_in`
    - `feedback_pending`
    - `feedback_submitted`
    - `feedback_rejected`
    - `feedback_approved`
- `page`
- `pageSize`

返回重点字段：

- `activityId`
- `title`
- `coverUrl`
- `startAt`
- `location`
- `registrationStatus`
- `signinStatus`
- `feedbackStatus`
- `feedbackReviewStatus`
- `actionCode`

### `GET /api/member/activities/:activityId/feedback`

用途：

- 获取当前会员在某活动下的最新反馈记录

返回重点字段：

- `feedbackId`
- `content`
- `images`
- `videos`
- `reviewStatus`
- `rejectReason`
- `submittedAt`
- `pointsGrantAmount`
- `pointsReversalAmount`

### `POST /api/member/activities/:activityId/feedback`

用途：

- 首次提交反馈

请求体：

```json
{
  "content": "活动组织得很顺畅，现场氛围很好。",
  "imageFileIds": [101, 102],
  "videoFileIds": [201]
}
```

成功后动作：

- 创建反馈记录
- 关联反馈媒体
- 发放反馈积分
- 写入积分流水

关键校验：

- 当前用户已报名
- 当前用户已签到
- 活动允许反馈
- 当前不存在有效的未驳回反馈
- 图片和视频数量符合配置限制

### `POST /api/member/activities/:activityId/feedback/resubmit`

用途：

- 驳回后重新填报

请求体：

```json
{
  "content": "重新补充真实活动感受。",
  "imageFileIds": [103, 104],
  "videoFileIds": []
}
```

成功后动作：

- 创建新的反馈记录
- 关联上一条驳回记录
- 再次发放反馈积分
- 写入新一笔积分流水

关键校验：

- 最近一条反馈状态必须为 `rejected`
- 重新填报不覆盖旧记录

## 5.3 积分中心

### `GET /api/member/points/account`

用途：

- 查询积分账户汇总

返回重点字段：

```json
{
  "availablePoints": 120,
  "frozenPoints": 20,
  "earnedPoints": 180,
  "spentPoints": 40,
  "reversedPoints": 20
}
```

### `GET /api/member/points/ledger`

用途：

- 查询积分明细

查询参数：

- `bizType`
  - 建议值：
    - `activity_register`
    - `activity_signin`
    - `activity_feedback_grant`
    - `activity_feedback_reversal`
    - `reward_redemption_spend`
    - `reward_redemption_refund`
    - `manual_adjust`
- `page`
- `pageSize`

返回重点字段：

- `ledgerId`
- `changeType`
- `bizType`
- `bizId`
- `pointsDelta`
- `balanceAfter`
- `remark`
- `createdAt`

## 5.4 奖品与兑换

### `GET /api/member/rewards`

用途：

- 获取奖品列表

查询参数：

- `status`
  - 建议值：
    - `exchangeable`
    - `insufficient_points`
    - `out_of_stock`
    - `not_started`
    - `ended`
- `page`
- `pageSize`

返回重点字段：

- `rewardId`
- `name`
- `coverUrl`
- `pointsCost`
- `availableStock`
- `exchangeStatus`
- `exchangeStatusText`

### `GET /api/member/rewards/:rewardId`

用途：

- 获取奖品详情

返回重点字段：

- 奖品信息
- 图片列表
- 兑换规则
- 所需积分
- 库存信息
- 当前用户是否可兑换
- 不可兑换原因

### `POST /api/member/reward-redemptions`

用途：

- 提交兑换申请

请求体：

```json
{
  "rewardItemId": 1,
  "quantity": 1,
  "receiverName": "张三",
  "receiverMobile": "13800000000",
  "receiverProvince": "上海市",
  "receiverCity": "上海市",
  "receiverDistrict": "浦东新区",
  "receiverAddress": "XX路XX号",
  "remark": "工作日收件"
}
```

成功后动作：

- 校验兑换开放期
- 校验积分余额
- 校验库存
- 扣减可用积分
- 占用库存
- 创建兑换申请单
- 写入兑换日志

### `GET /api/member/reward-redemptions`

用途：

- 查询兑换记录列表

查询参数：

- `status`
  - 建议值：
    - `pending`
    - `approved`
    - `shipped`
    - `completed`
    - `rejected`
- `page`
- `pageSize`

返回重点字段：

- `redemptionId`
- `redeemNo`
- `rewardName`
- `coverUrl`
- `pointsCost`
- `status`
- `statusText`
- `appliedAt`

### `GET /api/member/reward-redemptions/:id`

用途：

- 查询兑换详情

返回重点字段：

- 兑换单信息
- 奖品信息
- 收货信息
- 状态
- 驳回原因
- 物流信息
- 流转日志

## 6. 管理员端接口

## 6.1 活动管理

### `GET /api/admin/activities`

用途：

- 获取活动管理列表

查询参数：

- `keyword`
- `status`
- `page`
- `pageSize`

### `POST /api/admin/activities`

用途：

- 创建活动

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

### `PUT /api/admin/activities/:activityId`

用途：

- 编辑活动

### `GET /api/admin/activities/:activityId/registrations`

用途：

- 查询报名名单

返回重点字段：

- `registrationId`
- `userId`
- `name`
- `mobile`
- `departmentName`
- `registrationStatus`
- `registeredAt`

### `GET /api/admin/activities/:activityId/signins`

用途：

- 查询签到记录

返回重点字段：

- `signinRecordId`
- `userId`
- `name`
- `signinAt`
- `signinMethod`
- `status`

## 6.2 反馈管理

### `GET /api/admin/activities/:activityId/feedbacks`

用途：

- 查询某活动下的反馈列表

查询参数：

- `reviewStatus`
- `keyword`
- `page`
- `pageSize`

返回重点字段：

- `feedbackId`
- `userId`
- `userName`
- `reviewStatus`
- `submittedAt`
- `pointsGrantStatus`
- `pointsReversalStatus`

### `GET /api/admin/feedbacks/:feedbackId`

用途：

- 查询反馈详情

返回重点字段：

- 会员信息
- 活动信息
- 反馈文本
- 图片列表
- 视频列表
- 审核状态
- 驳回原因
- 关联积分发放记录
- 关联积分冲减记录

### `POST /api/admin/feedbacks/:feedbackId/approve`

用途：

- 审核通过反馈

请求体：

```json
{}
```

成功后动作：

- 更新审核状态为 `approved`
- 记录审核日志

关键约束：

- 不重复发放反馈积分

### `POST /api/admin/feedbacks/:feedbackId/reject`

用途：

- 审核驳回反馈

请求体：

```json
{
  "reason": "内容与活动无关，请重新填报真实活动反馈。"
}
```

成功后动作：

- 更新审核状态为 `rejected`
- 写入驳回原因
- 冲减该记录已发放反馈积分
- 写入积分流水
- 记录审核日志

关键约束：

- 驳回原因必填
- 同一条反馈只能冲减一次

## 6.3 积分规则与积分查询

### `GET /api/admin/points/rules`

用途：

- 查询平台默认积分规则

返回重点字段：

- `ruleCode`
- `ruleName`
- `points`
- `dailyLimit`
- `status`

### `PUT /api/admin/points/rules/:ruleCode`

用途：

- 更新平台默认积分规则

请求体：

```json
{
  "points": 10,
  "dailyLimit": 1,
  "status": "enabled"
}
```

### `GET /api/admin/activities/:activityId/points-rules`

用途：

- 查询活动级积分覆盖规则

### `PUT /api/admin/activities/:activityId/points-rules/:ruleCode`

用途：

- 更新活动级积分覆盖规则

请求体：

```json
{
  "points": 20,
  "status": "enabled"
}
```

### `GET /api/admin/points/ledger`

用途：

- 后台查询积分流水

查询参数：

- `userId`
- `activityId`
- `bizType`
- `dateFrom`
- `dateTo`
- `page`
- `pageSize`

### `POST /api/admin/points/adjustments`

用途：

- 管理员人工调分

请求体：

```json
{
  "userId": 1,
  "adjustType": "increase",
  "points": 10,
  "reason": "线下补录积分"
}
```

## 6.4 奖品与兑换管理

### `GET /api/admin/rewards`

用途：

- 查询奖品列表

### `POST /api/admin/rewards`

用途：

- 创建奖品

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

### `PUT /api/admin/rewards/:rewardId`

用途：

- 编辑奖品

### `GET /api/admin/reward-redemptions`

用途：

- 查询兑换申请列表

查询参数：

- `status`
- `keyword`
- `page`
- `pageSize`

### `GET /api/admin/reward-redemptions/:id`

用途：

- 查询兑换申请详情

返回重点字段：

- 兑换单信息
- 会员信息
- 奖品信息
- 扣减积分记录
- 收货信息
- 状态日志
- 驳回原因
- 物流信息

### `POST /api/admin/reward-redemptions/:id/approve`

用途：

- 审核通过兑换申请

成功后动作：

- 更新状态为 `approved`
- 写入状态日志

### `POST /api/admin/reward-redemptions/:id/ship`

用途：

- 发货

请求体：

```json
{
  "company": "顺丰",
  "trackingNo": "SF1234567890"
}
```

成功后动作：

- 更新状态为 `shipped`
- 写入物流信息
- 写入状态日志

### `POST /api/admin/reward-redemptions/:id/reject`

用途：

- 驳回兑换申请

请求体：

```json
{
  "reason": "库存异常，兑换申请驳回。"
}
```

成功后动作：

- 更新状态为 `rejected`
- 退回兑换扣减积分
- 释放库存占用
- 写入状态日志

关键约束：

- 驳回原因必填
- 积分退回与库存释放必须同时成功

## 7. 关键业务校验清单

## 7.1 报名

- 活动必须存在
- 活动必须处于可报名状态
- 用户不可重复报名
- 活动人数不可超限

## 7.2 签到

- 必须先报名
- 同一用户不可重复签到
- 签到码必须有效

## 7.3 反馈提交

- 必须先报名且已签到
- 同一活动同一用户同一时刻只能存在一条有效反馈链路
- 提交后会员不可直接编辑
- 驳回后只能重新填报，不覆盖历史记录

## 7.4 反馈审核

- 审核通过不重复发分
- 审核驳回必须冲减已发放反馈积分
- 同一条反馈不能重复冲减

## 7.5 兑换

- 奖品必须处于开放期
- 用户可用积分必须充足
- 奖品库存必须充足
- 兑换提交必须同时完成积分扣减和库存占用
- 驳回必须同时完成积分退回和库存释放

## 8. 推荐的下一步文档

在当前三份文档基础上，建议继续补齐以下文档：

- 数据库表结构设计文档
- 接口字段级详细文档
- 前端页面原型清单
- 管理后台操作说明

## 9. 当前确认结论

- 会员端、管理员端接口分域设计
- 上传接口与业务提交接口分离
- 反馈提交即发放积分
- 管理员驳回反馈时自动冲减积分
- 会员重新填报创建新记录，不覆盖旧记录
- 兑换申请提交时即扣减积分并占用库存
- 管理员驳回兑换时自动退回积分并释放库存
