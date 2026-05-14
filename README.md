# union-management

工会活动管理 H5 项目，当前仓库包含本地开发用的 `Express + SQLite` 后端骨架和 `Vue 3 + Vite` 前端工作区。生产数据库仍按 `MySQL` 目标设计，本地开发先用 `SQLite` 过渡。

## 本地初始化

### 1. 安装依赖

```bash
npm install
```

### 2. 初始化本地 SQLite 数据库

只初始化表结构：

```bash
npm run db:init
```

初始化表结构并写入演示数据：

```bash
npm run db:seed
```

重置数据库并重新写入演示数据：

```bash
npm run db:reset
```

默认数据库文件会生成在 `backend/data/dev.sqlite`。

## 启动后端

```bash
npm run dev:backend
```

## 启动前端

```bash
npm run dev:frontend
```

## 同时启动前后端

```bash
npm run dev
```

默认启动地址：

- 前端：`http://localhost:5173`
- 后端：`http://localhost:3000`
- 健康检查：`http://localhost:3000/api/health`

本地联调规则：

- `npm run dev` 会同时启动前后端开发服务
- `npm run dev:frontend` 只启动前端
- 前端开发环境会通过 Vite 代理把 `/api/*` 转发到 `http://localhost:3000`
- 如果你分开启动，先执行 `npm run dev:backend`，再执行 `npm run dev:frontend`

当前前端已实现页面：

- 会员端：`/activities`、`/my-activities`、`/activities/:activityId`、`/activities/:activityId/signin-result`、`/activities/:activityId/feedback/write`、`/activities/:activityId/feedback`、`/points`、`/rewards`、`/rewards/:rewardId`、`/rewards/:rewardId/redeem`、`/reward-redemptions`、`/reward-redemptions/:id`、`/me`
- 管理员端：`/admin/activities`、`/admin/activities/create`、`/admin/activities/:activityId/edit`、`/admin/activities/:activityId/registrations`、`/admin/activities/:activityId/signins`、`/admin/activities/:activityId/feedbacks`、`/admin/feedbacks/:feedbackId`、`/admin/rewards`、`/admin/reward-redemptions`、`/admin/reward-redemptions/:id`、`/admin/points/rules`、`/admin/points/ledger`

当前会员活动详情页支持直接报名、取消报名，以及通过手动输入签到码完成签到；签到成功和失败都会统一跳转到 `/activities/:activityId/signin-result` 展示结果。

当前前端本地身份规则：

- 默认身份为演示会员 `x-user-id: 2`
- 前端不在会员页面提供角色切换入口
- 管理员入口仅在当前登录身份为管理员时显示
- 本地联调仍临时通过请求头 `x-user-id` 注入身份，后续替换为企业微信 SSO 后由登录态决定会员或管理员权限

当前成员接口处于骨架阶段，临时通过请求头 `x-user-id` 注入会员身份，例如：

```bash
curl -H "x-user-id: 2" "http://localhost:3000/api/member/activities?status=signup_open"
curl -H "x-user-id: 4" "http://localhost:3000/api/member/my-activities?status=feedback_pending"
curl -X POST -H "x-user-id: 3" "http://localhost:3000/api/member/activities/3/registrations"
curl -X POST -H "x-user-id: 4" -H "Content-Type: application/json" \
  -d '{"qrCode":"SAFETY_TRAINING_SIGNIN"}' \
  "http://localhost:3000/api/member/activities/2/signins"
curl -X POST -H "x-user-id: 4" -H "Content-Type: application/json" \
  -d '{"content":"活动组织紧凑，互动环节设计得很好。","imageFileIds":[4],"videoFileIds":[5]}' \
  "http://localhost:3000/api/member/activities/1/feedback"
curl -H "x-user-id: 2" "http://localhost:3000/api/member/activities/1/feedback"
curl -H "x-user-id: 3" "http://localhost:3000/api/member/points/account"
curl -H "x-user-id: 3" "http://localhost:3000/api/member/points/ledger?bizType=activity_feedback_grant"
curl -H "x-user-id: 2" "http://localhost:3000/api/member/rewards"
curl -H "x-user-id: 2" "http://localhost:3000/api/member/rewards/1"
curl -X POST -H "x-user-id: 2" -H "Content-Type: application/json" \
  -d '{"rewardItemId":1,"quantity":1,"receiverName":"张三","receiverMobile":"13900000002","receiverProvince":"上海市","receiverCity":"上海市","receiverDistrict":"浦东新区","receiverAddress":"世纪大道100号","remark":"工作日收件"}' \
  "http://localhost:3000/api/member/reward-redemptions"
curl -H "x-user-id: 4" "http://localhost:3000/api/member/reward-redemptions?status=shipped"
curl -H "x-user-id: 4" "http://localhost:3000/api/member/reward-redemptions/3"
```

当前管理员接口也已接入同一套临时鉴权，seed 中管理员为 `x-user-id: 1`，例如：

```bash
curl -H "x-user-id: 1" "http://localhost:3000/api/admin/activities"
curl -X POST -H "x-user-id: 1" -H "Content-Type: application/json" \
  -d '{"title":"职工羽毛球赛","summary":"春季羽毛球友谊赛。","content":"按部门分组进行友谊比赛。","location":"体育馆","coverFileId":2,"galleryFileIds":[],"startAt":"2026-04-18 09:00:00","endAt":"2026-04-18 12:00:00","signupStartAt":"2026-03-25 09:00:00","signupEndAt":"2026-04-10 18:00:00","capacity":64,"feedbackEnabled":true,"feedbackStartAt":"2026-04-18 12:00:00","feedbackEndAt":"2026-04-25 23:59:59","publishNow":true}' \
  "http://localhost:3000/api/admin/activities"
curl -X PUT -H "x-user-id: 1" -H "Content-Type: application/json" \
  -d '{"title":"职工读书分享会升级版","summary":"围绕年度主题书单进行扩展交流。","content":"增加分组讨论和现场提问环节。","location":"职工书屋二层","coverFileId":3,"galleryFileIds":[2],"startAt":"2026-04-09 19:00:00","endAt":"2026-04-09 21:30:00","signupStartAt":"2026-03-25 09:00:00","signupEndAt":"2026-04-08 18:00:00","capacity":60,"feedbackEnabled":true,"feedbackStartAt":"2026-04-09 21:30:00","feedbackEndAt":"2026-04-21 23:59:59","publishNow":true}' \
  "http://localhost:3000/api/admin/activities/3"
curl -H "x-user-id: 1" "http://localhost:3000/api/admin/activities/1/registrations?page=1&pageSize=10"
curl -H "x-user-id: 1" "http://localhost:3000/api/admin/activities/1/signins?page=1&pageSize=10"
curl -H "x-user-id: 1" "http://localhost:3000/api/admin/rewards?status=enabled&page=1&pageSize=10"
curl -X POST -H "x-user-id: 1" -H "Content-Type: application/json" \
  -d '{"name":"工会运动毛巾","description":"适合活动纪念兑换。","level":"basic","pointsCost":15,"stock":80,"coverFileId":8,"galleryFileIds":[9,10],"exchangeStartAt":"2026-12-01 00:00:00","exchangeEndAt":"2026-12-31 23:59:59","status":"enabled","sort":4}' \
  "http://localhost:3000/api/admin/rewards"
curl -X PUT -H "x-user-id: 1" -H "Content-Type: application/json" \
  -d '{"name":"工会保温杯升级版","description":"年度积分兑换奖品，升级款。","level":"standard","stock":60,"coverFileId":9,"galleryFileIds":[8],"exchangeStartAt":"2026-12-05 00:00:00","exchangeEndAt":"2026-12-31 23:59:59","status":"disabled","sort":6}' \
  "http://localhost:3000/api/admin/rewards/1"
curl -H "x-user-id: 1" "http://localhost:3000/api/admin/activities/1/feedbacks"
curl -H "x-user-id: 1" "http://localhost:3000/api/admin/feedbacks/3"
curl -X POST -H "x-user-id: 1" "http://localhost:3000/api/admin/feedbacks/3/approve"
curl -X POST -H "x-user-id: 1" -H "Content-Type: application/json" \
  -d '{"reason":"内容仍然偏泛，请补充更具体的现场反馈。"}' \
  "http://localhost:3000/api/admin/feedbacks/3/reject"
curl -H "x-user-id: 1" "http://localhost:3000/api/admin/reward-redemptions?status=pending"
curl -H "x-user-id: 1" "http://localhost:3000/api/admin/reward-redemptions/2"
curl -X POST -H "x-user-id: 1" "http://localhost:3000/api/admin/reward-redemptions/1/approve"
curl -X POST -H "x-user-id: 1" -H "Content-Type: application/json" \
  -d '{"company":"顺丰","trackingNo":"SF999888777"}' \
  "http://localhost:3000/api/admin/reward-redemptions/1/ship"
curl -X POST -H "x-user-id: 1" -H "Content-Type: application/json" \
  -d '{"reason":"库存异常，兑换申请驳回。"}' \
  "http://localhost:3000/api/admin/reward-redemptions/1/reject"
curl -H "x-user-id: 1" "http://localhost:3000/api/admin/points/rules"
curl -X PUT -H "x-user-id: 1" -H "Content-Type: application/json" \
  -d '{"points":20,"dailyLimit":2,"status":"enabled","effectiveFrom":"2026-04-01 00:00:00","effectiveTo":null}' \
  "http://localhost:3000/api/admin/points/rules/activity_feedback"
curl -H "x-user-id: 1" "http://localhost:3000/api/admin/activities/1/points-rules"
curl -X PUT -H "x-user-id: 1" -H "Content-Type: application/json" \
  -d '{"points":18,"status":"enabled"}' \
  "http://localhost:3000/api/admin/activities/1/points-rules/activity_signin"
curl -H "x-user-id: 1" "http://localhost:3000/api/admin/points/ledger?userId=3&bizType=activity_feedback_reversal"
curl -H "x-user-id: 1" \
  "http://localhost:3000/api/admin/operation-logs?module=reward_redemption&action=reject&page=1&pageSize=10"
```

## 常用命令

```bash
npm run dev
npm run dev:frontend
npm run dev:backend
npm run test
npm run lint
```

## 当前后端骨架范围

- `backend/src/app.js`：应用装配入口
- `backend/src/server.js`：服务启动入口
- `backend/src/config/env.js`：环境配置
- `backend/src/db/sqlite.js`：SQLite 连接与探活
- `backend/src/routes/health.routes.js`：健康检查路由
- `backend/scripts/init-db.js`：SQLite 初始化脚本
- `backend/tests/health.test.js`：最小后端测试

业务模块目录已预留，后续按活动、签到、反馈、积分、兑换继续扩展。
