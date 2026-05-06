# 工会活动管理 H5 关键事务时序设计文档

## 1. 文档目的

本文档用于说明第一期核心业务链路的事务边界、执行顺序、幂等控制、失败回滚策略与状态一致性要求。

重点覆盖以下链路：

- 活动报名与报名积分发放
- 活动签到与签到积分发放
- 活动反馈提交与反馈积分发放
- 活动反馈驳回与反馈积分冲减
- 奖品兑换申请与积分扣减、库存占用
- 兑换驳回与积分退回、库存释放

本文件与其他文档的关系如下：

- `CONTEXT.md`：总体业务规则
- `docs/product/2026-03-31-api-design.md`：接口设计
- `docs/product/2026-03-31-database-schema-design.md`：表结构设计
- 本文档：关键事务时序设计

## 2. 总体事务原则

### 2.1 原子性原则

单个业务动作中，必须同时成功或同时失败的更新，应放在同一事务中。

典型场景：

- 报名成功 + 发放报名积分
- 签到成功 + 发放签到积分
- 反馈提交成功 + 发放反馈积分
- 反馈驳回成功 + 冲减反馈积分
- 兑换申请成功 + 扣减积分 + 占用库存
- 兑换驳回成功 + 退回积分 + 释放库存

### 2.2 幂等原则

所有会影响积分和库存的动作都必须具备幂等控制。

重点要求：

- 同一报名不能重复发积分
- 同一签到不能重复发积分
- 同一反馈版本不能重复发积分
- 同一反馈不能重复冲减积分
- 同一兑换单不能重复扣分
- 同一兑换驳回不能重复退分和释放库存

### 2.3 审计原则

所有状态变更都必须保留日志或流水，保证可追溯。

至少要保留：

- 业务主状态
- 积分流水
- 发放幂等记录
- 审核日志
- 库存日志
- 兑换状态日志

### 2.4 本地开发阶段说明

当前本地开发先使用 `SQLite` 过渡，因此事务设计先按单库单事务模型收敛。

第一期默认前提：

- 业务主表、积分账本、库存表都在同一数据库
- 不引入消息队列作为事务主链路前置依赖
- 先保证强一致，再考虑异步通知

## 3. 报名发分事务

## 3.1 业务目标

会员报名成功后：

- 创建或更新报名记录
- 占用活动名额
- 发放报名积分
- 写入积分流水

## 3.2 事务边界

以下动作必须在同一事务内完成：

1. 校验活动状态与报名资格
2. 写入报名记录
3. 更新活动已报名人数
4. 创建或确认积分账户
5. 写入报名积分发放幂等记录
6. 写入积分流水
7. 更新积分账户汇总

## 3.3 时序建议

1. 读取活动记录
2. 校验：
   - 活动存在
   - 在报名时间内
   - 活动未满员
   - 当前用户未重复报名
3. 开启事务
4. 写入 `activity_registration`
5. 更新 `activity.registered_count = registered_count + 1`
6. 读取活动级积分规则，没有则读取平台默认规则
7. 确保存在 `member_points_account`
8. 写入 `member_points_grant_record`
9. 写入 `member_points_ledger`
10. 更新 `member_points_account`
11. 提交事务

## 3.4 幂等控制

幂等锚点建议：

- `member_points_grant_record`
  - `user_id`
  - `rule_code = activity_register`
  - `biz_type = activity_register`
  - `biz_id = registration_id`

如果幂等记录已存在：

- 不重复发分
- 直接按已成功处理返回

## 3.5 失败处理

如果以下任一步骤失败，整个事务回滚：

- 报名记录写入失败
- 报名人数更新失败
- 发分幂等记录写入失败
- 积分流水写入失败
- 账户更新失败

## 4. 签到发分事务

## 4.1 业务目标

会员签到成功后：

- 创建签到记录
- 更新报名记录状态
- 发放签到积分

## 4.2 事务边界

以下动作必须在同一事务内完成：

1. 校验签到资格与签到码有效性
2. 写入签到记录
3. 更新报名记录状态为 `signed_in`
4. 写入签到积分幂等记录
5. 写入积分流水
6. 更新积分账户

## 4.3 时序建议

1. 读取报名记录
2. 读取签到码配置
3. 校验：
   - 已报名
   - 未签到
   - 签到码存在且有效
   - 当前时间在有效期内
4. 开启事务
5. 写入 `activity_signin_record`
6. 更新 `activity_registration.status = signed_in`
7. 读取签到积分规则
8. 写入 `member_points_grant_record`
9. 写入 `member_points_ledger`
10. 更新 `member_points_account`
11. 提交事务

## 4.4 幂等控制

幂等锚点建议：

- `rule_code = activity_signin`
- `biz_type = activity_signin`
- `biz_id = signin_record_id`

## 5. 反馈提交发分事务

## 5.1 业务目标

会员提交反馈后：

- 创建反馈记录
- 关联图片与视频
- 发放反馈积分
- 反馈记录进入 `pending`

## 5.2 事务边界

以下动作必须在同一事务内完成：

1. 校验反馈提交资格
2. 写入反馈主记录
3. 写入反馈媒体记录
4. 写入反馈积分幂等记录
5. 写入积分流水
6. 更新积分账户

## 5.3 时序建议

1. 读取报名记录、签到记录、活动记录
2. 校验：
   - 已报名
   - 已签到
   - 活动允许反馈
   - 当前不存在有效的未驳回反馈链路
3. 开启事务
4. 写入 `activity_feedback`
5. 批量写入 `activity_feedback_media`
6. 读取反馈积分规则
7. 写入 `member_points_grant_record`
8. 写入 `member_points_ledger`
9. 更新 `member_points_account`
10. 提交事务

## 5.4 幂等控制

幂等锚点建议：

- `rule_code = activity_feedback`
- `biz_type = activity_feedback_grant`
- `biz_id = feedback_id`

说明：

- 每一版反馈都是独立记录
- 驳回后重新填报会生成新的 `feedback_id`
- 因此新版本反馈可再次发分

## 5.5 一致性要求

如果反馈记录已创建成功，但积分发放失败，必须整体回滚，不允许出现：

- 页面显示反馈已提交
- 但积分未到账

第一期为了保持链路简单，建议严格收敛为单事务成功或失败。

## 6. 反馈驳回冲减事务

## 6.1 业务目标

管理员驳回反馈后：

- 更新反馈审核状态为 `rejected`
- 记录驳回原因
- 冲减该反馈已发放积分
- 允许会员重新填报

## 6.2 事务边界

以下动作必须在同一事务内完成：

1. 校验反馈当前状态可驳回
2. 更新反馈状态与驳回原因
3. 写入审核日志
4. 写入负向积分流水
5. 更新积分账户
6. 标记该反馈的积分冲减已执行

## 6.3 时序建议

1. 读取反馈记录
2. 校验：
   - 反馈存在
   - 当前状态不是 `rejected`
   - 该反馈已经存在反馈发分记录
   - 尚未发生过反馈冲减
3. 开启事务
4. 更新 `activity_feedback.review_status = rejected`
5. 更新 `activity_feedback.reject_reason`
6. 写入 `activity_feedback_review_log`
7. 查询该反馈对应的已发放积分
8. 写入 `member_points_ledger`
   - `change_type = reverse`
   - `biz_type = activity_feedback_reversal`
   - `biz_id = feedback_id`
9. 更新 `member_points_account`
   - `available_points -= 发放积分`
   - `reversed_points += 发放积分`
10. 写入冲减幂等标记
11. 提交事务

## 6.4 冲减幂等控制

第一期建议采用以下两种方式之一：

方案 A，推荐：

- 新增一张积分动作幂等表，统一记录发放与冲减

方案 B，当前表结构内可落地：

- 在 `member_points_ledger` 上约束
  - `biz_type = activity_feedback_reversal`
  - `biz_id = feedback_id`
  - 同一反馈仅允许存在一条有效冲减流水

第一期若不新增表，建议采用方案 B。

## 6.5 风险与约束

管理员驳回时需要特别注意：

- 用户当前可用积分可能已经因为兑换而减少
- 若直接冲减后导致可用积分小于 0，需要明确策略

第一期建议策略：

- 允许账户汇总出现“可用积分被扣减到最小 0”
- 同时把差额记入 `reversed_points`

但这个策略会弱化账本准确性。

更稳妥的建议是：

- 账户层允许出现短暂负可用值，或者
- 驳回前校验并提示管理员该会员已消费相关积分

这里我建议在实现前再补一条业务规则。

## 7. 反馈重新填报事务

## 7.1 业务目标

会员在反馈被驳回后重新填报：

- 创建新反馈记录
- 关联到被驳回记录
- 再次发放积分

## 7.2 事务边界

与首次提交反馈一致，但增加以下校验：

- 最近一条反馈必须为 `rejected`
- 新记录写入 `resubmit_from_id`
- 新记录 `revision_no = 上一版 + 1`

## 8. 兑换申请事务

## 8.1 业务目标

会员提交兑换申请后：

- 创建兑换单
- 扣减可用积分
- 占用库存
- 写入状态日志、库存日志、积分流水

## 8.2 事务边界

以下动作必须在同一事务内完成：

1. 校验奖品和兑换资格
2. 创建兑换申请单
3. 扣减积分账户可用积分
4. 增加积分账户冻结或消耗统计
5. 写入积分流水
6. 更新奖品库存
7. 写入库存日志
8. 写入兑换状态日志

## 8.3 时序建议

1. 读取用户积分账户
2. 读取奖品记录
3. 校验：
   - 奖品存在且启用
   - 在兑换开放期内
   - 库存充足
   - 用户可用积分充足
4. 开启事务
5. 创建 `reward_redemption`
6. 更新 `member_points_account`
   - `available_points -= points_cost`
   - `spent_points += points_cost`
7. 写入 `member_points_ledger`
   - `change_type = spend`
   - `biz_type = reward_redemption_spend`
   - `biz_id = redemption_id`
8. 更新 `reward_item`
   - `reserved_stock += quantity`
   - `available_stock -= quantity`
9. 写入 `reward_inventory_log`
   - `change_type = reserve`
10. 写入 `reward_redemption_log`
   - `status = pending`
11. 提交事务

## 8.4 幂等控制

建议在接口层增加客户端请求幂等键，避免重复提交。

同时在服务端可通过以下方式辅助控制：

- 对同一用户同一奖品短时间重复提交进行限流
- `reward_redemption.redeem_no` 全局唯一
- 若接入前端请求幂等键，可单独落表或缓存

## 9. 兑换驳回事务

## 9.1 业务目标

管理员驳回兑换申请后：

- 更新兑换单状态为 `rejected`
- 退回兑换扣减积分
- 释放占用库存
- 记录状态日志

## 9.2 事务边界

以下动作必须在同一事务内完成：

1. 校验兑换单当前可驳回
2. 更新兑换单状态和驳回原因
3. 回退积分账户
4. 写入积分退回流水
5. 回退奖品库存
6. 写入库存日志
7. 写入兑换日志

## 9.3 时序建议

1. 读取兑换单
2. 读取奖品记录
3. 读取用户积分账户
4. 校验：
   - 兑换单存在
   - 当前状态为 `pending` 或 `approved`
   - 尚未执行过驳回回滚
5. 开启事务
6. 更新 `reward_redemption.status = rejected`
7. 更新 `reward_redemption.rejection_reason`
8. 更新 `member_points_account`
   - `available_points += points_cost`
   - `spent_points -= points_cost`
9. 写入 `member_points_ledger`
   - `change_type = refund`
   - `biz_type = reward_redemption_refund`
   - `biz_id = redemption_id`
10. 更新 `reward_item`
    - `reserved_stock -= quantity`
    - `available_stock += quantity`
11. 写入 `reward_inventory_log`
    - `change_type = release`
12. 写入 `reward_redemption_log`
13. 提交事务

## 9.4 幂等控制

幂等锚点建议：

- `biz_type = reward_redemption_refund`
- `biz_id = redemption_id`

同一兑换单只能存在一条有效退回流水。

## 10. 发货事务

## 10.1 业务目标

管理员发货后：

- 更新兑换单状态为 `shipped`
- 写入物流信息
- 将占用库存转为实际扣减
- 写入状态日志与库存日志

## 10.2 事务边界

以下动作建议在同一事务内完成：

1. 校验兑换单状态可发货
2. 更新兑换单状态
3. 写入或更新发货信息
4. 更新奖品库存
   - `reserved_stock -= quantity`
   - `stock -= quantity`
5. 写入库存日志
6. 写入兑换状态日志

## 11. 推荐的统一账户更新策略

为了避免不同链路各自维护账户逻辑，建议抽一个统一的积分账户更新方法。

统一输入：

- `user_id`
- `change_type`
- `biz_type`
- `biz_id`
- `points_delta`
- `remark`

统一输出：

- 新增积分流水
- 更新后的账户余额

统一保证：

- 幂等校验
- 账户存在性校验
- 余额更新
- 账本写入

## 12. 推荐的统一库存更新策略

同理，奖品库存也建议统一封装。

统一输入：

- `reward_item_id`
- `change_type`
- `biz_type`
- `biz_id`
- `quantity`

统一支持：

- 占用库存
- 释放库存
- 实际扣减库存
- 恢复库存

## 13. 风险点清单

## 13.1 反馈驳回后的积分余额问题

如果会员已使用该积分完成兑换，再执行反馈驳回冲减，可能导致：

- 可用积分不足
- 账户汇总出现不一致

建议后续补充明确规则：

- 是否允许可用积分为负
- 或是否要求管理员先处理相关兑换单

## 13.2 SQLite 并发能力有限

本地开发阶段问题不大，但正式环境切换 `MySQL` 时，需要重新验证：

- 并发报名超卖
- 并发兑换超卖
- 并发重复发分

## 13.3 事务失败后的通知发送

站内消息、短信、推送不建议放在主事务里。

建议策略：

- 主事务只负责业务数据一致性
- 通知在事务提交成功后再异步触发

## 14. 当前确认结论

- 报名、签到、反馈提交、反馈驳回、兑换申请、兑换驳回都按单库单事务设计
- 报名、签到、反馈发分都需要幂等控制
- 反馈驳回必须与积分冲减同事务完成
- 兑换申请必须与扣分、占库存同事务完成
- 兑换驳回必须与退分、释放库存同事务完成
- 通知发送不进入主事务
