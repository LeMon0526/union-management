# union-management 当前项目上下文

## 1. 项目当前状态

这个仓库已经不是只有需求文档的空壳，当前已经落地为一套可本地运行的单仓项目：

- 前端：`Vue 3 + Vite`
- 后端：`Express`
- 本地数据库：`SQLite`
- 生产数据库目标：`MySQL`

当前本地开发已经具备：

- 会员端活动、反馈、积分、兑换主链路
- 管理员端活动管理、反馈管理、积分规则、积分流水、奖品与兑换管理
- 演示数据、接口测试、页面测试、构建与 lint

根目录目前不是 Git 仓库，所以不能依赖提交历史追踪上下文，后续接手时应优先以本文件、`README.md` 和 `docs/superpowers/` 下的 spec/plan 为准。

## 2. 已完成的主要工作

### 2.1 会员端已完成

- 活动列表页：`/activities`
- 我的活动页：`/my-activities`
- 活动详情页：`/activities/:activityId`
- 统一签到结果页：`/activities/:activityId/signin-result`
- 活动反馈填写页：`/activities/:activityId/feedback/write`
- 活动反馈详情页：`/activities/:activityId/feedback`
- 积分中心、奖品列表、奖品详情、兑换申请、兑换记录、兑换详情、我的页面

会员活动详情页当前已支持：

- 直接报名
- 取消报名
- 手动输入签到码签到
- 签到成功和失败统一跳转签到结果页
- 已签到后进入反馈流程

本轮刚完成的会员能力补齐：

- 新增后端接口 `DELETE /api/member/activities/:activityId/registrations`
- 详情页增加 `取消报名` 和 `去签到`
- 新增最小签到输入区，不做真实扫码能力
- 新增签到结果页承接成功和失败
- 结果页通过 query 承接 `status/message/pointsGranted`
- 结果页会重新拉取活动详情展示标题、时间、地点

本轮还修复了一个重要一致性问题：

- 取消报名后，会员读接口不再把 `cancelled` 当成有效报名
- 再次报名时会复用原报名记录，但不会重复发放已存在的报名积分
- 失败签到页不再展示底层 HTTP 包装错误串，而是优先展示业务错误文案

### 2.2 管理员端已完成

管理员端已经补齐了“活动运营闭环”的关键前端页面：

- 活动管理页：`/admin/activities`
- 活动创建页：`/admin/activities/create`
- 活动编辑页：`/admin/activities/:activityId/edit`
- 报名名单页：`/admin/activities/:activityId/registrations`
- 签到记录页：`/admin/activities/:activityId/signins`
- 活动反馈列表页：`/admin/activities/:activityId/feedbacks`
- 反馈详情页：`/admin/feedbacks/:feedbackId`
- 奖品管理、兑换管理、积分规则、积分流水页面

管理员活动管理这轮已完成的核心点：

- 后端补了管理员单活动详情只读接口，供编辑页回填
- 前端活动管理列表页补齐新建、编辑、报名、签到、反馈入口
- 创建/编辑页已支持活动表单提交和回填
- 报名名单、签到记录页已接现有后台接口

### 2.3 文档与规划已完成

这两轮开发前都已完成设计和计划文档，位于：

- `docs/superpowers/specs/2026-04-08-admin-activity-operations-design.md`
- `docs/superpowers/plans/2026-04-08-admin-activity-operations.md`
- `docs/superpowers/specs/2026-04-08-member-cancel-registration-signin-result-design.md`
- `docs/superpowers/plans/2026-04-09-member-cancel-registration-signin-result.md`

如果后续继续做同一业务线，先读这些文档能最快恢复上下文。

## 3. 当前关键实现位置

### 3.1 会员活动链路

- 路由入口：`frontend/src/router/index.js`
- 会员 API：`frontend/src/api/member.js`
- 活动详情页：`frontend/src/modules/member/activity/activity-detail-page.vue`
- 签到结果页：`frontend/src/modules/member/activity/member-signin-result-page.vue`
- 会员活动页测试：`frontend/src/modules/member/activity/__tests__/activity-pages.test.js`

后端对应位置：

- 路由：`backend/src/modules/activity/activity.routes.js`
- handler：`backend/src/modules/activity/activity.handlers.js`
- service：`backend/src/modules/activity/activity.service.js`
- repository：`backend/src/modules/activity/activity.repository.js`
- 测试：`backend/tests/member-activities.test.js`

### 3.2 管理员活动运营链路

- 管理员活动页：`frontend/src/modules/admin/activity/admin-activities-page.vue`
- 活动表单页：`frontend/src/modules/admin/activity/admin-activity-form-page.vue`
- 活动表单组件：`frontend/src/modules/admin/activity/components/admin-activity-form.vue`
- 报名名单页：`frontend/src/modules/admin/activity/admin-activity-registrations-page.vue`
- 签到记录页：`frontend/src/modules/admin/activity/admin-activity-signins-page.vue`
- 页面测试：`frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js`

后端对应位置：

- `backend/src/modules/admin/admin.routes.js`
- `backend/src/modules/admin/admin.handlers.js`
- `backend/src/modules/admin/admin.service.js`
- `backend/tests/admin-feedback.test.js`

## 4. 当前前端路由范围

会员端当前已实现：

- `/activities`
- `/my-activities`
- `/activities/:activityId`
- `/activities/:activityId/signin-result`
- `/activities/:activityId/feedback/write`
- `/activities/:activityId/feedback`
- `/points`
- `/rewards`
- `/rewards/:rewardId`
- `/rewards/:rewardId/redeem`
- `/reward-redemptions`
- `/reward-redemptions/:id`
- `/me`

管理员端当前已实现：

- `/admin/activities`
- `/admin/activities/create`
- `/admin/activities/:activityId/edit`
- `/admin/activities/:activityId/registrations`
- `/admin/activities/:activityId/signins`
- `/admin/activities/:activityId/feedbacks`
- `/admin/feedbacks/:feedbackId`
- `/admin/rewards`
- `/admin/reward-redemptions`
- `/admin/reward-redemptions/:id`
- `/admin/points/rules`
- `/admin/points/ledger`

## 5. 当前接口状态

### 5.1 会员接口

已具备：

- 活动列表、活动详情、我的活动
- 报名
- 取消报名
- 签到
- 反馈详情、首次反馈、重新提交反馈
- 积分账户、积分流水
- 奖品列表、奖品详情
- 兑换申请、兑换记录、兑换详情

当前鉴权仍是临时方案：

- 通过请求头 `x-user-id` 注入用户身份
- 前端可在“我的”页切换演示用户
- 后续仍需替换为可抽象的正式认证接入

### 5.2 管理员接口

已具备：

- 活动列表
- 单活动详情
- 活动创建
- 活动编辑
- 报名名单查询
- 签到记录查询
- 活动反馈列表、反馈详情、反馈审核
- 积分规则查询与更新
- 积分流水查询
- 奖品管理
- 兑换审核、发货、驳回、详情查询

## 6. 已验证结果

最近一次完整验证已经执行完成，结果如下：

- `npm --workspace backend run test -- tests/member-activities.test.js` 通过，`17/17`
- `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js` 通过，`57/57`
- `npm run test` 通过
  - 后端：`63` 项测试通过
  - 前端：`129` 项测试通过
- `npm run build` 通过
- `npm run lint` 通过

说明：

- 后端 lint 仍是仓库当前的占位脚本，只输出 `Lint not configured yet.`
- 前端全量测试中 `me-page.test.js` 会打印 JSDOM 的 `navigation (except hash changes)` warning，但退出码为 `0`，这是当前仓库既有噪音，不是这两轮新引入的问题

## 7. 当前实现上的重要约束

- 根目录不是 Git 仓库，不能依赖 commit、branch、diff 流程
- 当前本地数据库基于 `SQLite`，但设计目标仍是 `MySQL`
- 当前认证仍是 mock 头注入，不是正式 SSO
- 当前签到仍是“手动输入签到码”的最小闭环，不是真实扫码能力
- 当前上传能力仍是演示/占位层，真实上传适配还没有单独建设完成

## 8. 当前遗留问题与已知边界

- 前端 `lint` 不是问题，但后端还没有真正接入 lint 规则
- 正式认证适配层还没替换成企业微信或其他 SSO
- 真实文件上传适配未完成，目前业务链路更多是围绕既有文件 ID 和演示数据
- 会员签到仍没有独立扫码页或扫码 SDK 接入
- 文档虽然已更新 README 和 specs/plans，但更高层产品文档与当前实现之间可能还有少量未同步项

## 9. 下一步建议优先级

结合当前仓库状态，下一步建议按下面顺序推进：

1. 会员侧继续补“取消报名后体验”和“签到后结果闭环”的细节
   - 如是否增加更明确的状态提示、返回路径优化、签到成功后的反馈引导强化

2. 真实上传能力接入
   - 当前反馈图片/视频、活动图集等都还缺真正可替换的上传实现

3. 正式认证适配层
   - 按既有“auth 可替换”约束接入企业微信定制版 SSO 或其他正式方案

4. 管理员活动运营页字段细化
   - 补更完整的校验、错误提示、状态展示和运营辅助信息

5. 文档回填
   - 继续把 `README.md`、高层产品文档和当前实际实现对齐

## 10. 接手时建议先读什么

如果后续要继续开发，建议按这个顺序恢复上下文：

1. `CONTEXT.md`
2. `README.md`
3. `docs/superpowers/specs/2026-04-08-admin-activity-operations-design.md`
4. `docs/superpowers/plans/2026-04-08-admin-activity-operations.md`
5. `docs/superpowers/specs/2026-04-08-member-cancel-registration-signin-result-design.md`
6. `docs/superpowers/plans/2026-04-09-member-cancel-registration-signin-result.md`
7. 相关测试文件
   - `backend/tests/member-activities.test.js`
   - `frontend/src/modules/member/activity/__tests__/activity-pages.test.js`
   - `frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js`

这份文件的目的不是重复需求，而是给后续开发提供“当前已做到哪里”的工作上下文。
