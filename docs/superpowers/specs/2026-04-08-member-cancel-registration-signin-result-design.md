# 会员取消报名与签到结果页设计

## 1. 背景

当前仓库会员侧已经具备以下活动相关能力：

- 活动列表页
- 我的活动页
- 活动详情页
- 报名接口 `POST /api/member/activities/:activityId/registrations`
- 签到接口 `POST /api/member/activities/:activityId/signins`

但会员主链路仍缺两块关键能力：

- 已报名但未签到时，会员还不能在前端执行取消报名
- 签到动作没有统一的结果承接页，成功与失败都缺少完整反馈

同时，设计稿中已经明确存在 `DELETE /api/member/activities/:activityId/registrations` 和 `签到结果页`，但当前实现还未落地。因此这轮需要补齐“已报名 -> 取消报名”分支，以及“已报名 -> 签到 -> 统一结果反馈”分支。

## 2. 目标与非目标

### 2.1 目标

本次实现包含以下能力：

- 会员在活动详情页对已报名未签到活动执行取消报名
- 会员在活动详情页提交签到码并执行签到
- 新增统一签到结果页，承接签到成功和失败两类结果
- 取消报名成功后留在活动详情页并刷新状态
- 签到提交后跳转到签到结果页，而不是只在详情页显示一行错误

### 2.2 非目标

本次明确不做以下内容：

- 真实扫码能力
- 单独的扫码中转页
- 取消报名确认弹窗
- 我的活动页卡片级批量操作
- 全局消息中心或 toast 系统
- 上传、反馈或积分页面的额外重构

## 3. 方案选择

### 3.1 方案 A：活动详情页承接取消报名与签到，结果页统一展示签到结果

这是本次采用方案。

优点：

- 延续当前详情页已经承接报名动作的结构
- 用户操作路径最短
- 签到结果统一，不论成功还是失败都能落在明确页面

缺点：

- 详情页会增加一个最小签到输入交互
- 不是最终形态的扫码体验

### 3.2 方案 B：只做取消报名，签到结果页等后续再补

优点：

- 改动更少

缺点：

- 会员签到链路仍然不完整
- 结果页继续缺位

### 3.3 方案 C：签到入口放到我的活动页，详情页只读

优点：

- 列表操作更快

缺点：

- 与当前详情页承接报名动作的模式不一致
- 要重做更多卡片交互，不适合本轮

## 4. 页面与路由设计

### 4.1 活动详情页增强

`/activities/:activityId` 继续作为会员活动主操作页。

按钮规则调整为：

- `可报名`
  - 主按钮：`立即报名`
- `已报名未签到`
  - 主按钮：`去签到`
  - 次按钮：`取消报名`
- `已签到未反馈`
  - 主按钮：`去反馈`
- `已提交待审核`
  - 主按钮：`查看反馈`
- `已驳回`
  - 主按钮：`重新填报`
- `已审核通过`
  - 主按钮：`查看反馈`

### 4.2 签到交互

活动详情页中，当 `canSignin=true` 时：

- 显示 `去签到` 主按钮
- 点击后展开最小签到区域
- 签到区域包含：
  - `qrCode` 输入框
  - `提交签到` 按钮

这轮不做相机扫码，只验证 `qrCode` 提交链路。

### 4.3 新增签到结果页

新增会员路由：

- `/activities/:activityId/signin-result`

页面职责：

- 展示签到成功或失败状态
- 展示活动基础信息
- 展示结果文案与下一步入口

成功态展示：

- 状态标题：`签到成功`
- 活动标题、时间、地点
- 签到奖励积分（若接口返回）
- 返回活动详情页入口
- 返回我的活动页入口

失败态展示：

- 状态标题：`签到失败`
- 活动标题、时间、地点
- 失败原因文案
- 返回活动详情页入口

## 5. 接口与数据设计

### 5.1 新增会员取消报名接口

后端补充：

- `DELETE /api/member/activities/:activityId/registrations`

用途：

- 取消当前用户对该活动的有效报名

关键校验：

- 活动存在
- 当前用户存在有效报名记录
- 当前用户尚未签到
- 当前时间未超过允许取消的时间点

成功返回建议包含：

- `activityId`
- `registrationId`
- `registrationStatus: "cancelled"`

### 5.2 前端会员 API 扩展

在 `frontend/src/api/member.js` 增加：

- `cancelActivityRegistration(activityId)`

保留现有：

- `signinActivity(activityId, body)` 或将现有签到调用方法显式命名为签到语义方法

### 5.3 签到结果页数据承接方式

本次采用路由 query 承接签到结果，而不引入全局状态容器。

建议 query 字段：

- `status=success|error`
- `message`
- `pointsGranted`

页面加载时仍重新请求一次活动详情，用于展示活动标题、时间、地点。

这样可以做到：

- 成功和失败都能通过 query 传递即时结果
- 页面内容不依赖瞬时内存态
- 活动基础信息始终来自当前详情接口

## 6. 页面数据流

### 6.1 取消报名

活动详情页：

1. 用户点击 `取消报名`
2. 调用 `DELETE /api/member/activities/:activityId/registrations`
3. 成功后重新拉取活动详情
4. 详情页按钮与状态就地刷新
5. 失败时保留当前详情内容，只展示错误文案

### 6.2 签到成功

活动详情页：

1. 用户输入 `qrCode`
2. 点击 `提交签到`
3. 调用 `POST /api/member/activities/:activityId/signins`
4. 成功后跳转：
   - `/activities/:activityId/signin-result?status=success&pointsGranted=...&message=...`

签到结果页：

1. 读取 query
2. 请求活动详情
3. 渲染成功态页面

### 6.3 签到失败

活动详情页：

1. 用户输入 `qrCode`
2. 点击 `提交签到`
3. 调用 `POST /api/member/activities/:activityId/signins`
4. 失败后跳转：
   - `/activities/:activityId/signin-result?status=error&message=...`

签到结果页：

1. 读取 query
2. 请求活动详情
3. 渲染失败态页面

## 7. 组件与实现边界

### 7.1 文件范围

本次预期修改：

- `backend/src/modules/activity/activity.routes.js`
- `backend/src/modules/activity/activity.handlers.js`
- `backend/src/modules/activity/activity.service.js`
- `backend/src/modules/activity/activity.repository.js`
- `backend/tests/member-activities.test.js`
- `frontend/src/api/member.js`
- `frontend/src/router/index.js`
- `frontend/src/modules/member/activity/activity-detail-page.vue`
- `frontend/src/modules/member/activity/__tests__/activity-pages.test.js`

本次预期新增：

- `frontend/src/modules/member/activity/member-signin-result-page.vue`

### 7.2 复用原则

优先复用现有能力：

- `MobilePage`
- `EmptyState`
- 现有路由守卫与 `RouterLink`
- `formatDateTime`
- 当前活动详情页的数据加载模式

不新增全局状态管理层，也不引入新的表单框架。

## 8. 错误处理与状态约束

活动详情页：

- 取消报名失败时，显示页面级错误，不清空详情
- 签到提交失败时，不在详情页停留错误文案，而是跳到签到结果页展示失败原因
- `qrCode` 为空时，前端直接阻止提交并提示必填

签到结果页：

- 若 query 缺少 `status`，按失败态处理并显示通用提示
- 若活动详情加载失败，仍展示结果状态和错误文案，但活动基础信息区显示加载失败提示

## 9. 测试策略

### 9.1 后端测试

在 `backend/tests/member-activities.test.js` 补充：

- 取消报名成功
- 已签到用户不可取消报名
- 不存在有效报名记录时不可取消报名

### 9.2 前端 API 与路由测试

在会员活动测试中补充：

- `cancelActivityRegistration(activityId)` 的请求方法与 URL
- 新增签到结果页路由可渲染

### 9.3 前端页面测试

至少覆盖以下行为：

- 活动详情页在 `canCancelRegistration=true` 时显示 `取消报名`
- 取消报名成功后重新请求详情并刷新状态
- 活动详情页在 `canSignin=true` 时显示签到输入与提交按钮
- `qrCode` 为空时阻止提交
- 签到成功后跳转签到结果页并展示成功态
- 签到失败后跳转签到结果页并展示失败态
- 签到结果页可返回活动详情页

## 10. 验收标准

完成后应满足以下结果：

- 会员能在活动详情页取消未签到报名
- 取消成功后详情页状态立即刷新
- 会员能在活动详情页提交签到码
- 签到成功和失败都进入统一签到结果页
- 签到结果页能展示活动信息与结果文案
