# H5 Visual Redesign Checkpoint

Date: 2026-04-16
Status: In progress
Scope: Member-side H5 visual redesign direction for mobile chat-app embedded webview / mini-program-like experience

## Goal

Improve the current interface quality so it feels appropriate for a mobile H5 application embedded inside a chat app. The target is not a desktop admin console style. The target is a lightweight, friendly, mini-program-like mobile experience.

## Confirmed Decisions

### Overall tone

- Design direction: light operations style
- Brand feeling: light, lively, friendly
- Platform feel: closer to mini-program operations pages than enterprise back-office pages
- Color intensity: medium saturation
- Information density: medium
- Surface language: obvious card hierarchy and rounded corners

### Visual direction choice

- First-round direction chosen: `B`
- Reason: balances operations feeling and professionalism better than the other two options
- Strongest retained trait from `B`: clear card hierarchy and rounded corners
- Primary issue to avoid from earlier options: page should feel more like a chat-app H5 / mini-program

### Primary navigation

- Use bottom navigation bar
- Member-side primary navigation count: 3
- Labels confirmed:
  - `活动`
  - `积分`
  - `我的`

### Home / activity structure

- Chosen structure direction: `C`
- Interpretation:
  - the app should open into a more channel-like activity page
  - it should feel closer to a mini-program content channel than a traditional marketing homepage
  - the experience should rely on structure and cards, not on a large hero banner

### Activity page header and category pattern

- Top area: weak operations treatment
- Do not rely on a large hero section as the primary focus
- Activity page should go directly into category browsing
- Category switch pattern: capsule tabs

## Pending Decision

One visual choice is still open:

- Activity cards:
  - Option 1: pure light cards
  - Option 2: lightly colored cards

This needs to be decided before producing the next near-final mockup for the activity page.

## Working Design Principles

- The mobile interface should feel native to a chat-app embedded H5
- Navigation should be simple and thumb-friendly
- Operations atmosphere should come from rhythm, cards, spacing, and hierarchy
- Avoid large promotional-banner behavior
- Avoid overly enterprise or dashboard-like layout language
- Keep the member side visually distinct from admin-style pages

## Recommended Next Step

Resume from the unresolved decision:

1. confirm activity card style: pure light cards vs lightly colored cards
2. produce a higher-fidelity mockup for the member activity channel page
3. validate the same visual system on `积分` and `我的`
4. then write the full redesign spec and implementation plan

## Notes

- Previous visual review used a local visual companion server
- That server auto-expires on idle timeout, so future review sessions may need a fresh local URL
