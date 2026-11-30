# Stress Test Results

Script: `load-tests/feed-stress.k6.js` (ramps 20 → 100 → 300 → 0 virtual
users over 2 minutes, each user does `GET /api/posts` then waits 1 second).

A stress test has no pass/fail line. The point is to find where things
start breaking and which part breaks first.

## Run 1: local Docker Compose stack (2026-11-30)

Target: `http://host.docker.internal:3000` (Colima on a MacBook, 2 CPU /
2 GB VM). The feed was empty, so each request was cheap.

| Measure | Result |
|---------|--------|
| Peak virtual users | 300 |
| Requests | 12,703 (about 105 per second) |
| Failed requests | 0 (0.00%) |
| p95 latency | 6.66 ms |
| Max latency | 25.65 ms |

The local stack did not break at 300 users. Server memory after the run was
about 68 MB. So locally there is no breaking point inside this ramp. This
is not the real answer, because a laptop is much stronger than a free
Render instance (0.1 CPU, 512 MB).

For comparison, the normal load test (`feed.k6.js`, 20 users for 30 s) on
the same stack: 601 requests, 0 failed, p95 25.03 ms, threshold
`p(95)<500` passed.

## Run 2: staging (to do)

Run after `inkwell-staging` exists:

```
docker run --rm -i -e BASE_URL=https://<your-staging-url> grafana/k6:latest run - < load-tests/feed-stress.k6.js
```

Write down: the virtual-user count where errors first show up or p95 goes
past 500 ms, the error rate at 300 users, and what the Render logs/metrics
show ran out first (CPU, memory, or database connections).

| Measure | Result |
|---------|--------|
| VUs when errors first appear | |
| VUs when p95 > 500 ms | |
| Error rate at 300 VUs | |
| First resource to run out | |
