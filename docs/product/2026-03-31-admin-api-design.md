# 管理员端接口设计文档

## 1. 文档目的

本文档用于单独整理管理员端接口，避免继续依赖对话历史或从综合接口设计稿里拆读管理员范围。

本文档覆盖的是：

- 管理员端页面对应的接口清单
- 每条接口的职责、主要入参、关键返回字段
- 关键状态流转与业务校验
- 当前一期优先实现范围

相关文档：

- `CONTEXT.md`：总体需求、业务规则、数据对象
- `docs/product/2026-03-31-frontend-page-flow.md`：管理员页面与状态流转
- `docs/product/2026-03-31-api-design.md`：会员端 + 管理员端综合设计稿
- 本文档：管理员端独立接口设计稿

## 2. 当前口径

- 本文档描述的是管理员端规划接口，不等同于“当前已实现接口”
- 当前仓库已经落地的是会员端一期主链路
- 管理员端接口后续落地时，建议再新增一份 `admin-api-implemented` 联调文档，与会员端文档保持一致的维护方式

## 3. 管理员端通用约定

### 3.1 接口前缀

- `/api/admin`

### 3.2 鉴权原则

- 所有接口都要求管理员登录态
- 服务端必须校验管理员角色，不能只依赖前端路由守卫
- 后续如接入企业微信或正式登录体系，管理员身份判断应由统一鉴权中间件完成

### 3.3 通用分页结构

```json
{
  "items": [],
  "page": 1,
  "pageSize": 10,
  "total": 0
}
```

### 3.4 通用错误语义

- `400`：参数错误
- `401`：未登录或登录失效
- `403`：无管理员权限
- `404`：资源不存在
- `409`：状态冲突或重复操作
- `422`：业务校验不通过

### 3.5 审计要求

- 活动创建、编辑、驳回反馈、积分调整、奖品编辑、兑换审核等关键动作都必须写后台操作日志
- 所有积分变化必须可追溯到业务单据或管理员操作
- 所有兑换状态变更必须可回查责任人和时间

## 4. 一期管理员端模块范围

建议按 5 个模块拆接口：

- 活动管理
- 反馈管理
- 积分规则与积分查询
- 奖品管理
- 兑换处理

一期优先级建议：

1. 活动管理
2. 反馈审核
3. 兑换处理
4. 积分查询与规则维护
5. 奖品管理

## 5. 活动管理接口

### 5.1 获取活动管理列表

`GET /api/admin/activities`

用途：

- 后台分页查看活动列表
- 支持按活动状态、报名状态、关键字筛选

查询参数：

- `keyword`
- `status`
  - 建议值：`draft`、`published`、`ongoing`、`finished`、`closed`
- `signupStatus`
  - 建议值：`not_started`、`open`、`ended`
- `page`
- `pageSize`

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
- `createdAt`

### 5.2 创建活动

`POST /api/admin/activities`

用途：

- 新建活动及其基础配置

请求体示例：

```json
{
  "title": "职工健步行活动",
  "summary": "组织会员开展春季健步行。",
  "content": "活动安排、注意事项、集合时间等图文详情。",
  "location": "世纪公园一号门",
  "coverFileId": 11,
  "galleryFileIds": [12, 13],
  "startAt": "2026-04-18 09:00:00",
  "endAt": "2026-04-18 11:30:00",
  "signupStartAt": "2026-04-01 10:00:00",
  "signupEndAt": "2026-04-16 18:00:00",
  "capacity": 100,
  "feedbackEnabled": true,
  "feedbackStartAt": "2026-04-18 11:30:00",
  "feedbackEndAt": "2026-04-25 23:59:59"
}
```

成功后动作：

- 创建活动主记录
- 创建活动媒体记录
- 初始化活动状态
- 写后台操作日志

关键校验：

- 标题必填且长度受限
- 开始时间必须早于结束时间
- 报名开始时间必须早于报名结束时间
- 反馈时间窗不能早于活动结束时间
- 封面文件必须存在且类型合法

### 5.3 编辑活动

`PUT /api/admin/activities/:activityId`

用途：

- 更新活动信息

请求体：

- 与创建活动基本一致

关键校验：

- 活动必须存在
- 已结束活动原则上不允许再改核心时间字段
- 已有报名记录后，如调整人数上限，不得小于当前已报名人数
- 若活动已产生反馈，不建议关闭反馈能力；如业务要求允许，需记录风险

### 5.4 查询报名名单

`GET /api/admin/activities/:activityId/registrations`

用途：

- 查询某活动的报名名单

查询参数：

- `keyword`
- `status`
  - 建议值：`registered`、`cancelled`、`signed_in`
- `page`
- `pageSize`

返回重点字段：

- `registrationId`
- `userId`
- `name`
- `mobile`
- `departmentName`
- `registrationStatus`
- `registeredAt`
- `signinStatus`
- `signinAt`

### 5.5 查询签到记录

`GET /api/admin/activities/:activityId/signins`

用途：

- 查询某活动的签到记录

查询参数：

- `keyword`
- `page`
- `pageSize`

返回重点字段：

- `signinRecordId`
- `userId`
- `name`
- `departmentName`
- `signinAt`
- `signinMethod`
- `status`

## 6. 反馈管理接口

### 6.1 查询活动反馈列表

`GET /api/admin/activities/:activityId/feedbacks`

用途：

- 按活动查看反馈列表
- 支持按审核状态筛选

查询参数：

- `reviewStatus`
  - 建议值：`pending`、`approved`、`rejected`
- `keyword`
- `page`
- `pageSize`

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

说明：

- `pointsGrantStatus` 用于展示是否已发放反馈积分
- `pointsReversalStatus` 用于展示是否已完成驳回冲减

### 6.2 查询反馈详情

`GET /api/admin/feedbacks/:feedbackId`

用途：

- 查看单条反馈的完整详情

返回重点字段：

- `feedbackId`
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

返回示例结构：

```json
{
  "feedbackId": 21,
  "activity": {
    "activityId": 1,
    "title": "安全培训讲座"
  },
  "member": {
    "userId": 4,
    "name": "王五",
    "departmentName": "生产部"
  },
  "content": "活动组织紧凑，互动环节设计得很好。",
  "images": [
    {
      "fileId": 4,
      "url": "/uploads/feedback/4.jpg"
    }
  ],
  "videos": [
    {
      "fileId": 5,
      "url": "/uploads/feedback/5.mp4",
      "duration": 18
    }
  ],
  "reviewStatus": "pending",
  "rejectReason": null,
  "submittedAt": "2026-03-30 20:30:00",
  "resubmitFromId": null,
  "revisionNo": 1,
  "pointsGrantRecord": {
    "points": 15,
    "createdAt": "2026-03-30 20:30:00"
  },
  "pointsReversalRecord": null,
  "reviewLogs": []
}
```

### 6.3 审核通过反馈

`POST /api/admin/feedbacks/:feedbackId/approve`

用途：

- 将待审核反馈置为通过

请求体：

```json
{}
```

成功后动作：

- 更新反馈审核状态为 `approved`
- 写反馈审核日志

关键约束：

- 仅 `pending` 状态允许审核通过
- 不重复发放反馈积分

### 6.4 驳回反馈

`POST /api/admin/feedbacks/:feedbackId/reject`

用途：

- 驳回会员反馈并退回重填

请求体：

```json
{
  "reason": "内容与活动无关，请重新填报真实活动反馈。"
}
```

成功后动作：

- 更新反馈审核状态为 `rejected`
- 写入驳回原因
- 冲减该条反馈已发放积分
- 写积分流水
- 写审核日志

关键约束：

- 驳回原因必填
- 同一条反馈只能冲减一次
- 驳回后会员可以重新填报，但不覆盖原记录

## 7. 积分规则与积分查询接口

### 7.1 查询平台积分规则

`GET /api/admin/points/rules`

用途：

- 查看平台默认积分规则

返回重点字段：

- `ruleCode`
- `ruleName`
- `points`
- `dailyLimit`
- `status`
- `effectiveFrom`
- `effectiveTo`

建议覆盖规则：

- `activity_register`
- `activity_signin`
- `activity_feedback`

### 7.2 更新平台积分规则

`PUT /api/admin/points/rules/:ruleCode`

用途：

- 更新平台默认积分规则

请求体示例：

```json
{
  "points": 10,
  "dailyLimit": 1,
  "status": "enabled",
  "effectiveFrom": "2026-04-01 00:00:00",
  "effectiveTo": null
}
```

关键校验：

- 分值必须为非负整数
- `dailyLimit` 必须为正整数或空
- 状态值必须合法

### 7.3 查询活动积分覆盖规则

`GET /api/admin/activities/:activityId/points-rules`

用途：

- 查询活动级积分覆盖规则

返回重点字段：

- `ruleCode`
- `ruleName`
- `defaultPoints`
- `overridePoints`
- `status`

### 7.4 更新活动积分覆盖规则

`PUT /api/admin/activities/:activityId/points-rules/:ruleCode`

用途：

- 覆盖指定活动的积分规则

请求体示例：

```json
{
  "points": 20,
  "status": "enabled"
}
```

关键校验：

- 活动必须存在
- `ruleCode` 必须属于可覆盖规则范围

### 7.5 查询积分流水

`GET /api/admin/points/ledger`

用途：

- 按会员、活动、业务类型、时间范围查询积分流水

查询参数：

- `userId`
- `activityId`
- `bizType`
- `changeType`
- `dateFrom`
- `dateTo`
- `page`
- `pageSize`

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
- `createdAt`
- `createdBy`

### 7.6 人工调分

`POST /api/admin/points/adjustments`

用途：

- 管理员手工补录或扣减积分

请求体示例：

```json
{
  "userId": 5,
  "adjustType": "increase",
  "points": 10,
  "reason": "线下补录积分"
}
```

成功后动作：

- 更新会员积分账户
- 写积分流水
- 写人工调整记录
- 写后台操作日志

关键校验：

- 调整原因必填
- 扣减时需明确是否允许透支；一期建议不允许

## 8. 奖品管理接口

### 8.1 查询奖品列表

`GET /api/admin/rewards`

用途：

- 后台查看奖品列表

查询参数：

- `keyword`
- `status`
  - 建议值：`enabled`、`disabled`
- `page`
- `pageSize`

返回重点字段：

- `rewardId`
- `name`
- `level`
- `pointsCost`
- `stock`
- `reservedStock`
- `availableStock`
- `status`
- `exchangeStartAt`
- `exchangeEndAt`

### 8.2 创建奖品

`POST /api/admin/rewards`

用途：

- 创建奖品

请求体示例：

```json
{
  "name": "保温杯",
  "description": "年度积分兑换奖品。",
  "level": "standard",
  "pointsCost": 50,
  "stock": 100,
  "coverFileId": 31,
  "galleryFileIds": [32, 33],
  "exchangeStartAt": "2026-12-01 00:00:00",
  "exchangeEndAt": "2026-12-31 23:59:59",
  "status": "enabled"
}
```

成功后动作：

- 创建奖品主记录
- 写奖品媒体记录
- 初始化库存字段
- 写后台操作日志

关键校验：

- 名称必填
- 所需积分必须为正整数
- 库存必须为非负整数
- 兑换开始时间必须早于结束时间

### 8.3 编辑奖品

`PUT /api/admin/rewards/:rewardId`

用途：

- 更新奖品信息

关键校验：

- 奖品必须存在
- 新库存不得小于已发货数量
- 关闭奖品时，不影响已提交兑换单，但会阻止新申请

## 9. 兑换处理接口

### 9.1 查询兑换申请列表

`GET /api/admin/reward-redemptions`

用途：

- 后台查看兑换申请

查询参数：

- `status`
  - 建议值：`pending`、`approved`、`shipped`、`completed`、`rejected`
- `keyword`
- `page`
- `pageSize`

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

### 9.2 查询兑换申请详情

`GET /api/admin/reward-redemptions/:id`

用途：

- 查看单笔兑换的完整详情

返回重点字段：

- `redemption`
- `member`
- `reward`
- `receiver`
- `pointsSpendRecord`
- `pointsRefundRecord`
- `inventoryLogs`
- `statusLogs`
- `shipping`
- `rejectReason`

### 9.3 审核通过兑换申请

`POST /api/admin/reward-redemptions/:id/approve`

用途：

- 将兑换申请从待处理改为已通过

请求体：

```json
{}
```

成功后动作：

- 更新状态为 `approved`
- 写兑换进度日志

关键约束：

- 仅 `pending` 状态允许审批通过

### 9.4 发货

`POST /api/admin/reward-redemptions/:id/ship`

用途：

- 登记物流并将兑换单置为已发货

请求体示例：

```json
{
  "company": "顺丰",
  "trackingNo": "SF1234567890"
}
```

成功后动作：

- 更新兑换状态为 `shipped`
- 写物流记录
- 写兑换状态日志
- 将库存从“占用”转为“实际扣减”

关键约束：

- 仅 `approved` 状态允许发货
- 物流公司和单号必填

### 9.5 驳回兑换申请

`POST /api/admin/reward-redemptions/:id/reject`

用途：

- 驳回兑换申请

请求体示例：

```json
{
  "reason": "库存异常，兑换申请驳回。"
}
```

成功后动作：

- 更新状态为 `rejected`
- 退回兑换扣减积分
- 释放库存占用
- 写库存日志
- 写积分流水
- 写兑换状态日志

关键约束：

- 驳回原因必填
- 仅 `pending` 或 `approved` 状态允许驳回
- 积分退回与库存释放必须在同一事务内完成

## 10. 一期接口落地建议顺序

建议按下面顺序实现管理员端接口：

1. `GET /api/admin/activities`
2. `GET /api/admin/activities/:activityId/feedbacks`
3. `GET /api/admin/feedbacks/:feedbackId`
4. `POST /api/admin/feedbacks/:feedbackId/approve`
5. `POST /api/admin/feedbacks/:feedbackId/reject`
6. `GET /api/admin/reward-redemptions`
7. `GET /api/admin/reward-redemptions/:id`
8. `POST /api/admin/reward-redemptions/:id/approve`
9. `POST /api/admin/reward-redemptions/:id/ship`
10. `POST /api/admin/reward-redemptions/:id/reject`
11. `GET /api/admin/points/ledger`
12. `GET /api/admin/points/rules`
13. `PUT /api/admin/points/rules/:ruleCode`
14. `GET /api/admin/rewards`
15. `POST /api/admin/rewards`
16. `PUT /api/admin/rewards/:rewardId`

这套顺序的原因是：

- 先补运营和审核刚需
- 再补兑换处理闭环
- 最后补规则维护和奖品维护

## 11. 当前未决规则

管理员端落地前，仍建议尽快明确这几个规则：

### 11.1 反馈驳回时可用积分不足

当前业务已确定：

- 反馈提交即发分
- 管理员驳回时冲减

仍需最终确认：

- 如果会员已把这部分积分用于兑换，导致可用积分不足，驳回时是否允许账户出现负值
- 一期建议：不允许出现负可用积分，若不足则禁止驳回并提示管理员先处理相关兑换单

### 11.2 活动编辑的可变更边界

仍需明确：

- 活动开始后是否允许改时间和地点
- 已有签到后是否允许改签到码配置

一期建议：

- 活动开始后仅允许改非核心展示字段
- 已有签到记录后不允许改签到码有效配置

### 11.3 兑换驳回适用状态

当前建议：

- `pending`
- `approved`

不建议：

- 已发货后再走驳回，应改走售后或人工处理流程

