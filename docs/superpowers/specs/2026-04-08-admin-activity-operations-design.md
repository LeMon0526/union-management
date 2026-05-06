# 管理员活动运营闭环前端设计

## 1. 背景

当前仓库的管理员侧已经具备以下活动相关后端接口：

- `GET /api/admin/activities`
- `POST /api/admin/activities`
- `PUT /api/admin/activities/:activityId`
- `GET /api/admin/activities/:activityId/registrations`
- `GET /api/admin/activities/:activityId/signins`
- `GET /api/admin/activities/:activityId/feedbacks`

前端目前只实现了管理员活动列表页和反馈管理入口，管理员虽然可以查看活动概况并进入反馈审核，但还不能在 H5 内完成活动创建、活动编辑、报名名单查看和签到记录查看。这导致管理员活动主链路只覆盖了“结果处置”，没有覆盖“活动发布”和“活动执行”。

本次设计目标是在不扩大到真实上传、扫码核销动作、复杂分页器和全局后台框架重构的前提下，补齐管理员活动运营的最小前端闭环。

## 2. 目标与非目标

### 2.1 目标

本次实现包含以下能力：

- 管理员从活动管理页进入活动创建页
- 管理员查看并编辑已有活动
- 管理员查看某个活动的报名名单
- 管理员查看某个活动的签到记录
- 管理员在活动管理列表中看到完整的活动运营入口
- 普通会员访问新增管理员路由时继续被守卫重定向到 `/me`

### 2.2 非目标

本次明确不做以下内容：

- 真实文件上传接口与上传组件
- 活动封面或图集的图片预览器
- 管理员端签到核销动作写接口
- 报名名单的导出、批量操作和复杂筛选
- 活动列表分页器重构
- 全局 toast、弹窗基础设施重构
- 企业微信或正式登录体系接入

## 3. 方案选择

### 3.1 方案 A：一次补齐活动创建、编辑、报名名单、签到记录

这是本次采用方案。

优点：

- 直接覆盖管理员活动运营的主路径
- 完全复用已有写接口和列表接口
- 和现有反馈管理页衔接自然，活动管理页可以升级为完整入口页

缺点：

- 比单做创建页范围更大
- 编辑页需要稳定的单活动详情回填数据

### 3.2 方案 B：只做活动创建和编辑

优点：

- 表单实现更集中
- 交付速度更快

缺点：

- 管理员仍然无法查看报名和签到执行情况
- 活动管理页还是半成品

### 3.3 方案 C：连同真实上传一起做

优点：

- 表单体验更完整

缺点：

- 会把任务扩成“活动运营 + 上传基础设施”
- 涉及额外后端接口和更多测试，不适合本轮

## 4. 页面与路由设计

### 4.1 新增管理员路由

在 `frontend/src/router/index.js` 中新增以下受保护路由：

- `/admin/activities/create`
- `/admin/activities/:activityId/edit`
- `/admin/activities/:activityId/registrations`
- `/admin/activities/:activityId/signins`

这些路由都复用现有 `requiresAdmin` 守卫逻辑。普通成员访问时继续跳转到 `/me`。

### 4.2 活动管理页入口改造

`/admin/activities` 保持为管理员活动总入口，但从“只有反馈管理入口”调整为“完整活动运营入口页”。

每个活动卡片至少展示以下操作：

- `编辑活动`
- `报名名单`
- `签到记录`
- `反馈管理`

页面头部新增 `新建活动` 入口，跳转到 `/admin/activities/create`。

### 4.3 活动创建页

页面职责：

- 展示活动表单
- 校验并提交活动创建请求
- 创建成功后跳回活动管理列表或进入编辑态

页面字段：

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

交互约束：

- `coverFileId` 使用单值数字输入
- `galleryFileIds` 使用逗号分隔数字输入
- 提交前将 `galleryFileIds` 解析为数字数组
- 若 `feedbackEnabled` 为 `false`，反馈时间字段不参与提交
- 保存中禁用提交按钮，避免重复提交

### 4.4 活动编辑页

页面职责：

- 加载单个活动的详情数据
- 回填活动表单
- 提交更新请求

交互约束：

- 编辑页表单与创建页共用同一个局部表单组件
- 加载失败时显示页面级错误，不渲染表单
- 提交成功后保留当前页并以返回结果刷新表单基线

### 4.5 报名名单页

页面职责：

- 拉取某个活动的报名名单
- 展示报名与签到相关状态

展示字段：

- 会员姓名
- 手机号
- 部门
- 报名状态
- 报名时间
- 签到状态
- 签到时间

交互约束：

- 首屏请求 `page=1&pageSize=20`
- 本轮不增加复杂筛选，仅展示列表和空态
- 若活动不存在或接口失败，展示页面级错误

### 4.6 签到记录页

页面职责：

- 拉取某个活动的签到记录
- 展示签到名单与签到方式

展示字段：

- 会员姓名
- 手机号
- 部门
- 签到时间
- 签到方式
- 对应报名状态

交互约束：

- 首屏请求 `page=1&pageSize=20`
- 本轮只读，不在此页执行核销动作
- 若列表为空，展示明确空态

## 5. 数据与接口设计

### 5.1 `frontend/src/api/admin.js`

新增以下方法：

- `getActivityDetail(activityId)`
- `createActivity(body)`
- `updateActivity(activityId, body)`
- `getActivityRegistrations(activityId, query)`
- `getActivitySignins(activityId, query)`

接口风格与现有管理员 API 保持一致，统一通过 `createHttpClient` 注入 `x-user-id`。

### 5.2 新增管理员单活动详情接口

当前后端已有活动列表、创建、编辑、报名名单和签到记录接口，但没有适合编辑页回填的单活动详情接口。

本次补充只读接口：

- `GET /api/admin/activities/:activityId`

返回字段与创建/编辑请求体尽量保持一致，至少包括：

- `activityId`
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
- `status`
- `signupStatus`

设计约束：

- 该接口仅用于编辑页回填和基础信息展示
- 不额外引入活动详情页面
- 若活动不存在，返回 `404`

### 5.3 表单数据流

活动创建页与编辑页统一遵循以下模式：

- 页面初始化时构造本地表单状态
- 提交时把字符串输入转换为后端所需的数字和数组
- 接口成功后用返回值或重新拉取的详情更新页面状态
- 接口失败时保留用户输入，并显示页面级或表单级错误

`galleryFileIds` 解析规则：

- 空字符串解析为 `[]`
- 按逗号切分
- 去除两侧空白
- 过滤空值
- 将每一项解析为数字
- 若存在非正整数，则前端阻止提交并展示校验信息

## 6. 组件与实现边界

### 6.1 模块组织

在 `frontend/src/modules/admin/activity` 下新增或扩展以下文件：

- `admin-activities-page.vue`
- `admin-activity-form-page.vue`
- `admin-activity-registrations-page.vue`
- `admin-activity-signins-page.vue`
- `components/admin-activity-form.vue`

测试文件：

- `frontend/src/modules/admin/activity/__tests__/admin-activities-page.test.js`

本轮优先保持文件职责清晰，不新建全局表单框架或通用 CRUD 基础设施。

### 6.2 共享能力复用

优先复用现有能力：

- `MobilePage`
- `EmptyState`
- `StatusBadge`
- 现有 `RouterLink` 和路由守卫
- 现有日期时间格式化工具

如果缺少管理员活动状态、报名状态或签到方式的格式化方法，则按 `frontend/src/shared/utils/format.js` 的现有风格做最小扩展。

## 7. 错误处理与状态约束

活动管理列表页：

- 列表加载失败时展示页面级错误文案
- 失败时清空旧列表，避免展示陈旧数据

活动创建页与编辑页：

- 提交失败时保留已输入内容
- 基础字段为空或格式非法时，前端先阻断提交
- `galleryFileIds` 非法时显示明确校验文案

报名名单页与签到记录页：

- 请求失败时展示页面级错误
- 失败时清空旧列表
- 空数据时展示空态，而不是空白页

## 8. 测试策略

本次坚持先补测试，再写实现，至少覆盖以下内容：

### 8.1 前端 API 与路由测试

- `getActivityDetail(activityId)` 的 URL
- `createActivity(body)` 的请求方法和请求体
- `updateActivity(activityId, body)` 的请求方法和请求体
- `getActivityRegistrations(activityId, query)` 的 URL 与查询参数
- `getActivitySignins(activityId, query)` 的 URL 与查询参数
- 非管理员访问新增路由时被重定向到 `/me`

### 8.2 前端页面测试

- 活动管理页显示“新建活动”“编辑活动”“报名名单”“签到记录”“反馈管理”入口
- 活动创建页能输入表单并提交正确 payload
- 活动编辑页能加载详情、回填表单并提交更新
- 报名名单页能展示列表和空态
- 签到记录页能展示列表和空态
- `galleryFileIds` 非法输入时阻止提交

### 8.3 后端测试

若补充 `GET /api/admin/activities/:activityId`，则新增后端测试覆盖：

- 管理员获取单活动详情成功
- 不存在活动返回 `404`
- 普通会员访问仍由管理员鉴权拦截

## 9. 验收标准

完成后应满足以下结果：

- 管理员能在 H5 中创建新活动
- 管理员能在 H5 中编辑已有活动
- 管理员能查看某个活动的报名名单
- 管理员能查看某个活动的签到记录
- 管理员活动列表页成为完整运营入口，而不是单一反馈入口页
- 普通会员不能访问新增管理员页面

## 10. 实施顺序建议

建议按以下顺序实施：

1. 先补前端测试，锁定新增路由、入口和表单行为
2. 补 `frontend/src/api/admin.js` 的新增方法
3. 补后端单活动详情只读接口及测试
4. 实现活动创建/编辑表单页
5. 实现报名名单页和签到记录页
6. 回填活动管理页入口并跑全量测试
