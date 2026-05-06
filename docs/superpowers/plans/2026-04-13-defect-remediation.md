# Defect Remediation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 修复当前影响联调、详情页正确渲染、筛选正确性和签到页状态同步的关键缺陷，并补齐对应回归测试。

**Architecture:** 先处理开发环境接线问题，确保本地 H5 与 API 能按 README 正常联调；再统一前后端奖励/反馈/兑换详情接口契约，消除页面字段漂移；最后修正服务端筛选逻辑和前端扫码页状态更新边界。所有修复都以现有模块边界为准，不做无关重构。

**Tech Stack:** Vue 3 + Vite + Vitest, Express + better-sqlite3 + Vitest, ESLint

---

## File Map

- Modify: `package.json`
- Modify: `frontend/vite.config.js`
- Modify: `README.md`
- Modify: `frontend/src/modules/member/points/member-reward-detail-page.vue`
- Modify: `frontend/src/modules/member/points/member-reward-redemption-detail-page.vue`
- Modify: `frontend/src/modules/admin/feedback/admin-feedback-detail-page.vue`
- Modify: `frontend/src/modules/admin/reward/admin-reward-redemption-detail-page.vue`
- Modify: `frontend/src/modules/member/activity/member-signin-scan-page.vue`
- Modify: `backend/src/modules/rewards/rewards.service.js`
- Test: `frontend/src/modules/member/points/__tests__/points-center-page.test.js`
- Test: `frontend/src/modules/admin/reward/__tests__/admin-rewards-pages.test.js`
- Test: `frontend/src/modules/admin/feedback/__tests__/admin-feedback-pages.test.js`
- Test: `frontend/src/modules/member/activity/__tests__/activity-pages.test.js`
- Test: `backend/tests/member-rewards.test.js`

### Task 1: Restore Local Dev Wiring

**Files:**
- Modify: `package.json`
- Modify: `frontend/vite.config.js`
- Modify: `README.md`

- [ ] **Step 1: Add a failing expectation for local proxy behavior**

明确本任务验收标准：
- `npm run dev:frontend` 下访问 `http://localhost:5173` 时，前端请求 `/api/*` 会被代理到后端
- 根级 `npm run dev` 不再误导用户只启动前端；要么改为同时启动前后端，要么在 README 明确标注

- [ ] **Step 2: Fix frontend dev proxy**

在 `frontend/vite.config.js` 中加入 `server.proxy`，至少覆盖：
- `'/api' -> 'http://localhost:3000'`

保持现有 `vue()` 插件配置不变。

- [ ] **Step 3: Fix root dev script semantics**

二选一，优先推荐第一种：
- 方案 A：引入并使用 `concurrently`，把根级 `dev` 改成同时启动前后端
- 方案 B：保留拆分命令，但把根级 `dev` 改成明确失败提示，避免“只起前端”的假成功

推荐 A，因为它和 README 里的“本地启动”语义一致。

- [ ] **Step 4: Update README startup instructions**

更新 [README.md](/mnt/d/YangZY/union-management/README.md) 中的以下内容：
- `npm run dev` 的真实行为
- 前端通过 Vite 代理访问 `/api/*`
- 若仍需手动启动，明确先执行 `npm run dev:backend` 再执行 `npm run dev:frontend`

- [ ] **Step 5: Verify**

Run:
- `npm run lint`
- `npm run build`

Manual:
- 启动后端
- 启动前端
- 在浏览器打开一个依赖接口的页面，确认不再出现 `/api/*` 404

- [ ] **Step 6: Commit**

```bash
git add package.json frontend/vite.config.js README.md
git commit -m "fix: restore local frontend backend dev wiring"
```

### Task 2: Unify Reward Detail and Redemption Detail Contracts

**Files:**
- Modify: `frontend/src/modules/member/points/member-reward-detail-page.vue`
- Modify: `frontend/src/modules/member/points/member-reward-redemption-detail-page.vue`
- Modify: `frontend/src/modules/admin/reward/admin-reward-redemption-detail-page.vue`
- Test: `frontend/src/modules/member/points/__tests__/points-center-page.test.js`
- Test: `frontend/src/modules/admin/reward/__tests__/admin-rewards-pages.test.js`

- [ ] **Step 1: Write failing tests against the real backend contract**

在前端测试中把 mock 数据改成后端真实字段：
- 奖品媒体使用 `{ fileId, url }`
- 会员兑换详情收货信息使用 `{ name, mobile, province, city, district, address }`
- 管理员兑换详情收货信息使用 `{ name, mobile, province, city, district, address }`
- 管理员状态日志使用 `{ status, message, createdAt }`

先让以下断言失败：
- 奖品详情能看到媒体链接
- 会员兑换详情能看到收件人和完整地址
- 管理员兑换详情能看到收件人、地址和状态日志消息

- [ ] **Step 2: Fix member reward detail field mapping**

在 `member-reward-detail-page.vue` 中统一使用后端字段：
- `item.url` 作为链接地址和展示文本
- `item.fileId ?? item.url` 作为 key

- [ ] **Step 3: Fix member redemption detail receiver mapping**

在 `member-reward-redemption-detail-page.vue` 中统一读取：
- `detail.receiver?.name`
- `detail.receiver?.mobile`
- 地址拼接改为 `province/city/district/address`

- [ ] **Step 4: Fix admin redemption detail receiver and log mapping**

在 `admin-reward-redemption-detail-page.vue` 中统一读取：
- 收件人：`name/mobile/province/city/district/address`
- 状态日志：`status/message/createdAt`

如果页面仍想显示中文状态，直接调用现有 `formatRewardRedemptionStatus`，但消息正文要显示 `item.message`。

- [ ] **Step 5: Run targeted tests**

Run:
- `npm --workspace frontend run test -- src/modules/member/points/__tests__/points-center-page.test.js`
- `npm --workspace frontend run test -- src/modules/admin/reward/__tests__/admin-rewards-pages.test.js`

Expected:
- 与奖品详情、兑换详情相关用例通过

- [ ] **Step 6: Commit**

```bash
git add frontend/src/modules/member/points/member-reward-detail-page.vue frontend/src/modules/member/points/member-reward-redemption-detail-page.vue frontend/src/modules/admin/reward/admin-reward-redemption-detail-page.vue frontend/src/modules/member/points/__tests__/points-center-page.test.js frontend/src/modules/admin/reward/__tests__/admin-rewards-pages.test.js
git commit -m "fix: align reward detail pages with api contract"
```

### Task 3: Unify Admin Feedback Detail Log Contract

**Files:**
- Modify: `frontend/src/modules/admin/feedback/admin-feedback-detail-page.vue`
- Test: `frontend/src/modules/admin/feedback/__tests__/admin-feedback-pages.test.js`

- [ ] **Step 1: Write failing tests with real feedback review log payload**

测试 mock 改为后端真实格式：
- `reviewLogs` 项使用 `{ reviewLogId, actionType, reason, operatorId, operatorName, createdAt }`

断言页面至少能显示：
- 审核动作
- 驳回原因或空值处理
- 时间

- [ ] **Step 2: Fix log rendering**

在 `admin-feedback-detail-page.vue` 中修正：
- 列表 key 使用 `reviewLogId`
- 显示文案基于 `actionType` 和 `reason`

建议封装一个极小的格式化函数，把：
- `approve` -> `审核通过`
- `reject` + `reason` -> `驳回：${reason}`

不要继续依赖 `remark/action` 这组旧字段。

- [ ] **Step 3: Run targeted tests**

Run:
- `npm --workspace frontend run test -- src/modules/admin/feedback/__tests__/admin-feedback-pages.test.js`

- [ ] **Step 4: Commit**

```bash
git add frontend/src/modules/admin/feedback/admin-feedback-detail-page.vue frontend/src/modules/admin/feedback/__tests__/admin-feedback-pages.test.js
git commit -m "fix: align admin feedback logs with api contract"
```

### Task 4: Fix Reward Filtering Semantics on the Backend

**Files:**
- Modify: `backend/src/modules/rewards/rewards.service.js`
- Test: `backend/tests/member-rewards.test.js`

- [ ] **Step 1: Add failing backend coverage for filtered pagination**

补一组后端服务或 API 测试，覆盖：
- 第一页原始数据里没有 `exchangeable`，但后续数据里有
- `status=exchangeable` 时返回的 `items` 和 `total` 应基于过滤后的全集，不是页内局部

- [ ] **Step 2: Move filtering before pagination**

修复 `listRewards()`：
- 先拿到候选奖励集合
- 为每个奖励计算 `exchangeStatus`
- 再按 `query.status` 过滤
- 最后基于过滤结果做分页并计算 `total`

如果仓库当前 repository 层只能分页查库，先接受“服务层全量取数再过滤再分页”的简单实现，等后续 MySQL 阶段再下推 SQL 优化。

- [ ] **Step 3: Run backend tests**

Run:
- `npm --workspace backend run test -- tests/member-rewards.test.js`

- [ ] **Step 4: Commit**

```bash
git add backend/src/modules/rewards/rewards.service.js backend/tests/member-rewards.test.js
git commit -m "fix: apply reward status filtering before pagination"
```

### Task 5: Fix Sign-In Scan Page Stale State

**Files:**
- Modify: `frontend/src/modules/member/activity/member-signin-scan-page.vue`
- Test: `frontend/src/modules/member/activity/__tests__/activity-pages.test.js`

- [ ] **Step 1: Add failing navigation/session-switch regression tests**

补两个前端用例：
- 从 `/activities/2/signin-scan` 切到另一个活动签到页时，会重新加载活动详情
- 在签到页切换身份时，会重新加载详情并停止旧扫描状态

- [ ] **Step 2: Implement reactive reload and cleanup**

在 `member-signin-scan-page.vue` 中增加：
- 对 `activityId` 的 `watch`
- 对 `session` 变化的订阅或等价响应
- 路由或身份变化时执行：
  - `stopScanLoop()`
  - `stopMediaStream()`
  - 重置 `qrCode`
  - 重置 `scannerHint`
  - 重新 `loadDetail()`

不要改动签到提交路径和结果页协议。

- [ ] **Step 3: Run targeted tests**

Run:
- `npm --workspace frontend run test -- src/modules/member/activity/__tests__/activity-pages.test.js`

- [ ] **Step 4: Commit**

```bash
git add frontend/src/modules/member/activity/member-signin-scan-page.vue frontend/src/modules/member/activity/__tests__/activity-pages.test.js
git commit -m "fix: refresh signin scan page on route and session changes"
```

### Task 6: Final Regression Pass

**Files:**
- No functional changes expected

- [ ] **Step 1: Run full verification**

Run:
- `npm test`
- `npm run build`
- `npm run lint`

Expected:
- backend tests pass
- frontend tests pass
- 允许现有 `jsdom navigation (except hash changes)` warning 存在，但不得新增失败

- [ ] **Step 2: Manual smoke test**

手动检查以下页面：
- 会员奖品详情 `/rewards/:rewardId`
- 会员兑换详情 `/reward-redemptions/:id`
- 管理员反馈详情 `/admin/feedbacks/:feedbackId`
- 管理员兑换详情 `/admin/reward-redemptions/:id`
- 扫码签到页 `/activities/:activityId/signin-scan`

重点确认：
- 图集链接可见
- 收件信息不再空白
- 日志正文可读
- 切换活动或身份后页面内容同步更新
- 本地联调不再依赖手工改 base URL

- [ ] **Step 3: Final commit**

```bash
git add .
git commit -m "fix: close critical contract and dev workflow defects"
```

## Scope Notes

- 本计划不处理正式鉴权、上传中心、MySQL 迁移。
- 本计划不做界面改版，只修正确性和可联调性。
- 若 Task 1 选择引入 `concurrently`，需要同步更新根依赖并确认 CI/本地环境安装正常。

## Suggested Execution Order

1. Task 1
2. Task 2
3. Task 3
4. Task 4
5. Task 5
6. Task 6

## Self-Review

- Spec coverage: 已覆盖联调接线、契约漂移、筛选错误、扫码页状态陈旧四类缺陷。
- Placeholder scan: 无 `TODO` / `TBD` / “similar to” 占位语句。
- Type consistency: 计划内统一使用后端真实字段名 `url`、`name/mobile/...`、`actionType/reason`、`status/message`。
