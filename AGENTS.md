# Repository Guidelines

## Project Structure & Module Organization
This repository is currently centered on [`plan.md`](/mnt/d/YangZY/union-management/plan.md), which defines a single-repo union activity management H5 system. As implementation is added, keep the structure explicit:

- `frontend/`: Vue 3 + Vite H5 application for member and admin flows
- `backend/`: Express API, auth adapter, upload adapter, and business modules
- `database/`: MySQL schema, seed data, and migration files
- `docs/`: API notes, architecture decisions, and delivery documents

Keep new modules focused by business area, for example `frontend/src/modules/activity` or `backend/src/modules/signin`.

## Build, Test, and Development Commands
There is no scaffolded app yet, so add commands together with the first frontend/backend setup and document them in the root README. Standardize on predictable scripts such as:

- `npm install`: install workspace dependencies
- `npm run dev`: start local development services
- `npm run build`: produce production bundles
- `npm test`: run automated tests
- `npm run lint`: run formatting and lint checks

If frontend and backend are split, expose targeted commands such as `npm run dev:frontend` and `npm run dev:backend`.

## Coding Style & Naming Conventions
Use 2-space indentation for Vue, JavaScript, and JSON files. Prefer `camelCase` for variables/functions, `PascalCase` for Vue components, and `kebab-case` for directories and route files. Keep auth and upload logic behind replaceable adapter modules because `plan.md` requires future enterprise WeChat SSO substitution. Adopt ESLint + Prettier when scaffolding begins.

## Testing Guidelines
Add tests alongside each app as it is introduced. Recommended defaults are Vitest for the Vue frontend and Jest or Vitest + Supertest for the Express API. Name tests by behavior, for example `activity-list.spec.ts` or `signin.controller.test.ts`. Cover the main flow first: publish activity, register, view "My Activities", scan sign-in, and admin verification.

## Commit & Pull Request Guidelines
No Git history is present in this workspace yet, so start with Conventional Commits such as `feat: add activity list api` or `fix: enforce admin route guard`. Keep PRs narrow in scope. Each PR should include a short summary, linked requirement or issue, test evidence, and screenshots for H5 UI changes. Call out schema or auth-contract changes explicitly.
