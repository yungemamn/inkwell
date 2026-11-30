# Inkwell — instructions for Claude

Inkwell is a small blogging app built in CS 415. Users register, log in,
publish posts, and read a feed of everyone's published posts.

## Layout

- `server/` — Express 5 API (Node 22, ES modules), Prisma 7 + PostgreSQL.
  Layers: routes → services → repositories. Only `src/repositories/` and
  `src/db/client.js` may use Prisma. The Prisma config file is
  `server/prisma7.config.ts` (not `prisma.config.ts`).
- `client/` — React 19 + Vite + Tailwind. Calls the API with relative
  `/api/...` paths (Vite proxies them to the server in development).
- `e2e/` — Playwright tests that drive the real server and client.

## Commands

- Server tests: `cd server && npm test` (needs the test database in
  `server/.env.test`, which is gitignored). Coverage: `npm test -- --coverage`.
  Never run plain `npx jest`.
- Client: `cd client && npx vitest run`, `npm run build`. (The client has no
  ESLint setup yet, so there is no lint step.)
- E2E: `npx playwright test --project=chromium` from the repository root
  (starts the server and client itself, using `server/.env`).

## Rules

- Never trust identity from a request body. The author of anything is
  `req.user.id`, set by `requireAuth` from the verified token.
- Never return a database row to the client. Use `toPublicUser()`
  (`server/src/dto/user.dto.js`) for anything about a user.
- Every change comes with tests that would fail without it.
- Never weaken a check (CI job, lint rule, rate limit, test) to make it
  pass. Fix the cause instead.
- The auth rate limiter (5 failed requests per 10 minutes per IP, one counter
  per endpoint) lives in memory. Server test files that touch auth call
  `resetAuthRateLimit()` in `beforeEach`.
- Never write secrets into files. `.env` files are not committed.
- Work on a branch and open a pull request. `main` is protected. Commit
  messages follow Conventional Commits with the types in
  `docs/process/SCM-POLICY.md` (feat, fix, test, docs, refactor, chore,
  security).
