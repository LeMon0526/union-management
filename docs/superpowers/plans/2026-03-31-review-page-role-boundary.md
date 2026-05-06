# Review Page Role Boundary Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Update the local review page so it shows member-facing navigation publicly and presents admin capabilities only as a controlled entry from the profile area.

**Architecture:** This change is limited to a single static HTML review page. The update rewrites the role presentation, replaces the exposed admin navigation mock with a controlled-entry mock, and rewrites the flow description to separate public member flow from controlled admin flow.

**Tech Stack:** Static HTML served by the Superpowers brainstorming local server

---

### Task 1: Rewrite review-page copy and role framing

**Files:**
- Modify: `/mnt/d/YangZY/union-management/.superpowers/brainstorm/4550-1774855604/content/ia-overview-1.html`

- [ ] **Step 1: Rewrite the page subtitle**

Replace the existing subtitle with:

```html
<p class="subtitle">同一套移动端应用，公开展示会员功能，管理能力通过受控入口进入</p>
```

- [ ] **Step 2: Rewrite the second card from public admin navigation to controlled admin entry**

Replace the second card content with:

```html
  <div class="card" data-choice="nav-b" onclick="toggleSelect(this)">
    <div class="card-image">
      <div class="mockup">
        <div class="mockup-header">管理员入口（仅管理员可见）</div>
        <div class="mockup-body">
          <div class="mock-nav">我的 | 活动管理中心</div>
          <div class="mock-content">
            <p><strong>受控进入</strong></p>
            <p>管理员登录后，仅在“我的”页显示管理入口</p>
            <p>进入后可处理活动管理、报名名单、签到核销</p>
          </div>
        </div>
      </div>
    </div>
    <div class="card-body">
      <h3>管理员能力</h3>
      <p>不作为公开主导航展示，仅对管理员账号显示“活动管理中心”入口。</p>
    </div>
  </div>
```

- [ ] **Step 3: Rewrite the flow section**

Replace the existing flow block body with:

```html
    <div class="mockup-header">关键流转</div>
    <div class="mockup-body">
      <p><strong>会员主流程：</strong>活动列表 → 活动详情 → 报名成功 → 我的活动 → 现场扫码 → 签到成功</p>
      <p><strong>管理员受控流程：</strong>我的 → 活动管理中心 → 活动详情 → 报名名单 / 签到核销</p>
    </div>
```

- [ ] **Step 4: Rewrite the review hint**

Replace the closing hint with:

```html
  <p class="subtitle">这一版强调“会员公开导航 + 管理员受控入口”。如果你认可这个角色边界，我再继续往接口边界和后台结构细化。</p>
```

- [ ] **Step 5: Verify the served page source reflects the updated copy**

Run:

```bash
curl --max-time 3 http://127.0.0.1:60705/ | rg "受控入口|管理员入口|会员主流程|管理员受控流程"
```

Expected: the response contains the new role-boundary phrases and no longer presents a public admin main navigation.
