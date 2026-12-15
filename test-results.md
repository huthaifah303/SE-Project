# Test Results

**Owner:** Abdur Rehman (QA) | **Status:** Final for v1.0. All modules merged and tested: backend API, customer, reviewer and owner pages, full walkthrough.
**Last full regression:** 2026-12-15, branch `Abdur-Working` = `main` + `Huthaifah-Working` (PR #3) + integration fixes (DEF-12 to DEF-16).

## 1. Test plan (scope, tools, environments)

### 1.1 Scope
| In scope | Out of scope (this release) |
|----------|-----------------------------|
| Auth: signup, login, token, role guards | Real payment gateway (payment is simulated) |
| Customer: applications, profile validation, documents, simulated payment, submit | Visa or application filing |
| Reviewer: queue, claim, review data, assessment score, reject, report generate and release | Email notifications |
| Release gate: customer sees the report only after reviewer release | Load and performance testing |
| Dashboards for all 3 roles | Optional AI draft agent (not built in this release) |
| Score configuration API and page; staff accounts | |
| Frontend pages for all 3 roles | |

### 1.2 Test levels and tools
| Level | What | Tool | Where |
|-------|------|------|-------|
| API integration | Every endpoint, status code, role guard, state change | Node built-in test runner (`node --test`) + `fetch` against an in-memory SQLite server | `backend/tests/*.test.js` |
| Unit | Scoring and top-3 ranking | `node --test` | `backend/tests/report.test.js` |
| Security and robustness | Token tampering, role escalation, injection, uploads, input limits, payment tampering, headers | `node --test`; open defects run as `todo` | `backend/tests/qa-security.test.js` |
| UI end-to-end (automated) | Pages of all 3 roles in a real browser against a real backend with a fresh database, including the full customer -> reviewer -> customer walkthrough | Playwright (`@playwright/test`), installed Microsoft Edge | `frontend/e2e/*.spec.js`, sections 2.6 and 2.10 |
| UI (manual) | Page flows per role, form validation, loading and error states | Browser, demo accounts | Section 2, TC-UI-* |
| Exploratory (manual) | Page look, theme, layout on narrow screens | Browser, demo accounts | TC-UI-* |

Each API test starts a fresh server on a random port with an in-memory database, seeded with the demo users and default scoring data. Tests do not depend on each other's data or on a local `.env`.

### 1.3 Environments and data
- Node 20 or newer (run on Node 24.21.0, Windows 11).
- Demo accounts (seeded): `customer@demo.com`, `reviewer@demo.com`, `owner@demo.com`; password is `DEMO_PASSWORD` in `backend/src/config/seed.js`.
- Extra accounts are created inside tests (second customer, second reviewer).
- Simulated payment: any 4 digits succeed, `card_last4` `0002` is always declined.

### 1.4 How to run
```
cd backend
npm ci              # package.json allows the better-sqlite3 build script (needed on npm 12, DEF-14)
npm test

cd ../frontend
npm ci
npm run test:e2e      # starts its own backend (port 4100, temp DB) and frontend (5174)
```
E2E uses the installed Edge (`channel: msedge`). Set `E2E_CHANNEL=chrome` to use Chrome instead.

### 1.5 Entry and exit criteria
- **Entry:** module merged to the integration branch and the contract in `design.md` section 5 is up to date.
- **Exit (release):** all API tests pass; every Critical and Major defect closed or accepted by the PO; E2E walkthrough passes for all 3 roles; release gate verified.
- **Severity:** Critical = data leak, wrong role access, or release gate broken. Major = a main flow is wrong or blocked. Minor = wrong message, cosmetic, or workaround exists.

### 1.6 Requirement links
Numbered FR IDs come from `specs.md` (Alhassan, T-B2). The Requirement column below gives the FR group; the traceability matrix in `specs.md` section 12 maps every FR ID to these test IDs (filled in 2026-12-15). System-level acceptance criteria AC-01 to AC-10 and their test evidence are in `docs/SRS.md` section 5.

## 2. Test case matrix (ID, FR/AC link, steps, expected)
Result: PASS / FAIL / BLOCKED / NOT RUN. Automated cases: the test name in the source file starts with the ID (reviewer) or is listed in the Steps column.

### 2.1 Auth and roles (`tests/auth.test.js`)
| ID | Requirement | Steps | Expected | Result | Tester | Date |
|----|-------------|-------|----------|--------|--------|------|
| TC-AUTH-01 | FR-ROLE | Sign up without role | 201, role customer, email lower-cased, no password hash in response | PASS | Abdur | 2026-12-13 |
| TC-AUTH-02 | FR-ROLE | Sign up with an email that exists in other case | 409 EMAIL_TAKEN | PASS | Abdur | 2026-12-13 |
| TC-AUTH-03 | FR-ROLE | Sign up with bad name, email, short password, role `admin` | 400 with all 4 fields in details | PASS | Abdur | 2026-12-13 |
| TC-AUTH-04 | FR-ROLE | Sign up as reviewer with ALLOW_ROLE_SIGNUP on / off | on: 201 reviewer; off: role blocked | PASS | Abdur | 2026-12-13 |
| TC-AUTH-05 | FR-ROLE | Log in, then GET /auth/me | 200, same user | PASS | Abdur | 2026-12-13 |
| TC-AUTH-06 | FR-ROLE | Log in with wrong password and with unknown email | Same 401 message for both | PASS | Abdur | 2026-12-13 |
| TC-AUTH-07 | FR-ROLE | Call protected routes with no token and a bad token | 401 | PASS | Abdur | 2026-12-13 |
| TC-AUTH-08 | FR-ROLE | Customer calls reviewer endpoints | 403 | PASS | Abdur | 2026-12-13 |

### 2.2 Customer, payment, documents (`tests/applications.test.js`)
| ID | Requirement | Steps | Expected | Result | Tester | Date |
|----|-------------|-------|----------|--------|--------|------|
| TC-CUST-01 | FR-CUST | Create 2 applications, list | Customer sees only own, both listed | PASS | Abdur | 2026-12-13 |
| TC-CUST-02 | FR-CUST | Create with short title and bad profile values | 400 with field details | PASS | Abdur | 2026-12-13 |
| TC-CUST-03 | FR-ROLE | Reviewer / owner create an application | 403 | PASS | Abdur | 2026-12-13 |
| TC-CUST-04 | FR-ROLE | Customer B reads / edits customer A's application | 404 (no existence leak) | PASS | Abdur | 2026-12-13 |
| TC-CUST-05 | FR-CUST | PATCH profile in draft | Fields merged | PASS | Abdur | 2026-12-13 |
| TC-PAY-01 | FR-CUST | Pay with bad method / bad card, then valid, then again | 400, 201 paid, 409 ALREADY_PAID | PASS | Abdur | 2026-12-13 |
| TC-PAY-02 | FR-CUST | Pay with card 0002 | 402 PAYMENT_DECLINED, stays draft | PASS | Abdur | 2026-12-13 |
| TC-CUST-06 | FR-CUST | Submit unpaid, then paid but incomplete, then no document | 402, 422 with fields, 422 documents | PASS | Abdur | 2026-12-13 |
| TC-CUST-07 | FR-CUST | Pay, upload, submit; then try edit | submitted, locked (409), visible to staff | PASS | Abdur | 2026-12-13 |
| TC-CUST-08 | FR-ROLE | Staff list and open draft / paid applications | Not listed, 404 | PASS | Abdur | 2026-12-13 |
| TC-DOC-01 | FR-CUST | Upload wrong type, too large; download as owner / other; delete | 400, 413, access rules, 204 | PASS | Abdur | 2026-12-13 |

### 2.3 Reviewer (`tests/reviewer.test.js`, T-E3)
| ID | Requirement | Steps | Expected | Result | Tester | Date |
|----|-------------|-------|----------|--------|--------|------|
| TC-REV-01 | FR-REV | GET /reviewer/queue after one submit and one draft | Submitted listed with doc count, no report, no score; draft hidden | PASS | Abdur | 2026-12-13 |
| TC-REV-02 | FR-ROLE | Queue as customer, owner, no token; scope=everything | 403, 403, 401, 400 | PASS | Abdur | 2026-12-13 |
| TC-REV-03 | FR-REV | Claim a submitted application twice | in_review, reviewer assigned, second claim 200; moves from waiting to mine | PASS | Abdur | 2026-12-13 |
| TC-REV-04 | FR-REV | Reviewer 2 claims / scores / rejects reviewer 1's application | 409 ASSIGNED_TO_OTHER each time | PASS | Abdur | 2026-12-13 |
| TC-REV-05 | FR-ROLE | Claim as customer, owner; claim draft, missing id, non-numeric id | 403, 403, 404, 404, 404 | PASS | Abdur | 2026-12-13 |
| TC-REV-06 | FR-REV | GET /applications/:id/review as reviewer, owner, customer | Profile, documents (no stored file name), payment, checks, actions; owner has no actions; customer 403 | PASS | Abdur | 2026-12-13 |
| TC-REV-07 | FR-REV | PUT assessment with score -1, 101, "80", null, missing, NaN; bad comments | 400 per field; application not claimed | PASS | Abdur | 2026-12-13 |
| TC-REV-08 | FR-REV | Save score 72.46 with notes, then update to 90; read as owner | 72.5 saved, trimmed notes, auto-claim; one row, 90; owner reads; customer / owner write 403 | PASS | Abdur | 2026-12-13 |
| TC-REV-09 | FR-REV, FR-RPT | Claim, score, generate, release; customer reads report; edit score after | can_release true; customer 200 with 3 places and score; edit 409 ALREADY_RELEASED; listed in done | PASS | Abdur | 2026-12-13 |
| TC-REV-10 | FR-REV | Reject with short reason, as customer, valid; then customer view, generate, reject again, claim | 400, 403, rejected with reason; customer sees reason; report 409 APPLICATION_REJECTED; 409s | PASS | Abdur | 2026-12-13 |
| TC-REV-12 | FR-REV | DEF-01 regression: reviewer 2 generates and releases reviewer 1's claimed application | 409 ASSIGNED_TO_OTHER both; status, reviewer and report author unchanged; reviewer 1 can still release | PASS | Abdur | 2026-12-13 |
| TC-REV-11 | FR-DASH | Reviewer 2 scores a waiting application | Dashboard my_in_review and my_assessments_scored +1 | PASS | Abdur | 2026-12-13 |

### 2.4 Report, release gate, scoring (`tests/report.test.js`)
| ID | Requirement | Steps | Expected | Result | Tester | Date |
|----|-------------|-------|----------|--------|--------|------|
| TC-SCORE-01 | FR-SCORE | Rank strong and weak profiles | 3 distinct countries, sorted, strong > weak, 0-100 | PASS | Abdur | 2026-12-13 |
| TC-RPT-01 | FR-RPT | Reviewer generates report, regenerates | 201, exactly 3 places ranked 1-3, disclaimer, unreleased; in_review | PASS | Abdur | 2026-12-13 |
| TC-RPT-02 | FR-ROLE | Generate on draft; as customer; as owner | 404, 403, 403 | PASS | Abdur | 2026-12-13 |
| TC-RPT-03 | FR-RPT | **Release gate:** customer reads before / after generate, before / after release | 403 until released, then 200; no `top_places` in blocked body; release needs score | PASS | Abdur | 2026-12-13 |
| TC-RPT-04 | FR-ROLE | Customer B reads customer A's released report | 404 | PASS | Abdur | 2026-12-13 |
| TC-RPT-05 | FR-RPT | Release without a generated report | 409 | PASS | Abdur | 2026-12-13 |

### 2.5 Dashboards and general (`tests/dashboard.test.js`)
| ID | Requirement | Steps | Expected | Result | Tester | Date |
|----|-------------|-------|----------|--------|--------|------|
| TC-DASH-01 | FR-DASH | Open dashboard as each role through the workflow | Counts match each state | PASS | Abdur | 2026-12-13 |
| TC-DASH-02 | FR-DASH | New customer dashboard; no token | Empty own data; 401 | PASS | Abdur | 2026-12-13 |
| TC-GEN-01 | NFR | Unknown route; malformed JSON | JSON 404; 400 BAD_JSON, not 500 | PASS | Abdur | 2026-12-13 |

### 2.6 Reviewer pages end to end (`frontend/e2e/reviewer.spec.js`)
| ID | Requirement | Steps | Expected | Result | Tester | Date |
|----|-------------|-------|----------|--------|--------|------|
| TC-E2E-REV-01 | FR-REV, FR-ROLE | Reviewer logs in; customer logs in and opens /reviewer | Reviewer lands on queue, new application in Waiting with Claim; customer redirected to /customer | PASS | Abdur | 2026-12-13 |
| TC-E2E-REV-02 | FR-REV, FR-RPT | Claim; save empty and 150; save 77.5 with notes; generate; release | Inline score errors; saved; release disabled until report; 3 places; Released and form locked; customer API reads report with score 77.5; listed in Completed | PASS | Abdur | 2026-12-13 |
| TC-E2E-REV-03 | FR-REV | Reject with no reason, 9 chars, then valid reason | Reject disabled until 10 chars; Rejected with reason; customer API shows status and reason | PASS | Abdur | 2026-12-13 |
| TC-E2E-REV-04 | FR-REV | Reviewer 2 opens an application reviewer 1 claimed | Not in Waiting; read-only notice; score disabled; no action buttons | PASS | Abdur | 2026-12-13 |
| TC-E2E-REV-05 | FR-REV | Open /reviewer/applications/999999 | "Application not available" message; Back to queue works | PASS | Abdur | 2026-12-13 |

Mutation check: with the UI score limit changed from 100 to 200, TC-E2E-REV-02 fails as expected (then restored).

### 2.7 Security and robustness (`tests/qa-security.test.js`, exploratory, T-E5)
These cases found DEF-04 to DEF-11 on 2026-12-13 (then FAIL, run as `todo` tests). All were fixed (Huthaifah: DEF-04, 05, 07 to 11; Abdur: DEF-06) and retested on 2026-12-15; they now run as normal regression tests.

| ID | Requirement | Steps | Expected | Result | Tester | Date |
|----|-------------|-------|----------|--------|--------|------|
| TC-SEC-01 | NFR security | Call /auth/me with a forged token, an unsigned (alg none) token, an expired token, garbage, and "Bearer" alone | 401 for all | PASS | Abdur | 2026-12-13 |
| TC-SEC-02 | FR-ROLE | Customer token whose payload claims business_owner | Role read from the database: customer dashboard; reviewer queue 403 | PASS | Abdur | 2026-12-13 |
| TC-SEC-03 | NFR security | GET /applications?status=' OR 1=1 -- | No rows leaked; no SQL error | PASS | Abdur | 2026-12-13 |
| TC-SEC-04 | NFR uploads | Upload a file named ../../evil.pdf | Saved as evil.pdf; stored under a random UUID name in the upload folder | PASS | Abdur | 2026-12-13 |
| TC-SEC-05 | FR-CUST payment | Pay with amount_cents 1 and currency PKR in the body | Server fee and currency used (9900 USD) | PASS | Abdur | 2026-12-13 |
| TC-SEC-06 | FR-ROLE | Reviewer scores with an internal note; customer opens the application | No assessment and no note in the customer response | PASS | Abdur | 2026-12-13 |
| TC-SEC-07 | FR-ROLE | Owner lists documents, then tries claim, score, generate | 200 for read; 403 for each reviewer action | PASS | Abdur | 2026-12-13 |
| TC-SEC-08 | NFR passwords | Read /auth/me and an application as staff | No password field or bcrypt hash in any response | PASS | Abdur | 2026-12-13 |
| TC-SEC-09 | FR-AUTH-05 | Start with ALLOW_ROLE_SIGNUP unset; read .env.example | Role signup off by default and in the example file | PASS (retest, DEF-04 fixed) | Abdur | 2026-12-15 |
| TC-SEC-10 | NFR robustness | POST a 2 MB JSON body | 413 Payload Too Large | PASS (retest, DEF-05 fixed) | Abdur | 2026-12-15 |
| TC-SEC-11 | NFR validation | Title of 100,000 chars; name of 10,000 chars; unknown profile field | 400 for each | PASS (retest, DEF-06 fixed) | Abdur | 2026-12-15 |
| TC-SEC-12 | NFR validation | GET /applications?status=bogus | 400 | PASS (retest, DEF-07 fixed) | Abdur | 2026-12-15 |
| TC-SEC-13 | NFR uploads | Upload "MZ..." (not a PDF) as evil.pdf with type application/pdf | 400 | PASS (retest, DEF-08 fixed) | Abdur | 2026-12-15 |
| TC-SEC-14 | NFR passwords | Sign up with a 78-character password | 400 (bcrypt only uses the first 72 bytes) | PASS (retest, DEF-09 fixed) | Abdur | 2026-12-15 |
| TC-SEC-15 | NFR security | 30 wrong logins for one account | 429 after a few attempts | PASS (retest, DEF-10 fixed) | Abdur | 2026-12-15 |
| TC-SEC-16 | NFR security | GET /api/health and read headers | X-Content-Type-Options: nosniff (and no X-Powered-By) | PASS (retest, DEF-11 fixed) | Abdur | 2026-12-15 |
| TC-SEC-17 | FR-SCORE-3 | Three pathways that all score 100; input in two orders | Lowest bar first, then country A-Z; same order both times (DEF-03) | PASS | Abdur | 2026-12-15 |

### 2.8 Score configuration API (`tests/score-config.test.js`, written by Alhassan, run by QA)
| ID | Requirement | Steps | Expected | Result | Tester | Date |
|----|-------------|-------|----------|--------|--------|------|
| TC-OWN-01 | FR-OWN-5 | Customer, reviewer, no token call every score-config endpoint | 403, 403, 401 | PASS | Abdur | 2026-12-15 |
| TC-OWN-02 | FR-OWN-1 | Owner reads the configuration | All criteria and pathways with active flags | PASS | Abdur | 2026-12-15 |
| TC-OWN-03 | FR-OWN-1 | Change weight, label, active; read again | Changes persist | PASS | Abdur | 2026-12-15 |
| TC-OWN-04 | FR-OWN-1, FR-OWN-3 | Negative / huge weight, unknown or repeated key, all inactive | 400 with fields; nothing saved | PASS | Abdur | 2026-12-15 |
| TC-OWN-05 | FR-OWN-2 | Add pathway; add same country and name again | 201, keywords lower case; 409 PATHWAY_EXISTS | PASS | Abdur | 2026-12-15 |
| TC-OWN-06 | FR-OWN-2 | Add pathways with bad age range, levels, numbers, keywords | 400 with failing fields | PASS | Abdur | 2026-12-15 |
| TC-OWN-07 | FR-OWN-2 | Edit and deactivate; unknown id; empty edit | 200; 404; 400 | PASS | Abdur | 2026-12-15 |
| TC-OWN-08 | FR-OWN-4, FR-SCORE-4 | Change weights, deactivate a pathway, generate a new report | New report uses new config; inactive items excluded | PASS | Abdur | 2026-12-15 |
| TC-OWN-09 | FR-OWN-4 | Release a report, then change the config | Released report unchanged | PASS | Abdur | 2026-12-15 |

### 2.9 Hardening (`tests/hardening.test.js`, written by Huthaifah with the DEF fixes, run by QA)
| ID | Requirement | Steps | Expected | Result | Tester | Date |
|----|-------------|-------|----------|--------|--------|------|
| TC-HARD-01 | FR-AUTH-1 | "DEF-04: with role signup off, signup as reviewer/owner is refused and customer still works" | Refused; customer 201 | PASS | Abdur | 2026-12-15 |
| TC-HARD-02 | FR-AUTH-5 | "owner creates a reviewer who can then log in and use reviewer endpoints" | 201; reviewer works | PASS | Abdur | 2026-12-15 |
| TC-HARD-03 | FR-AUTH-5 | "staff creation: only the owner, only staff roles, validated, no duplicates" | 403 / 400 / 409 as stated | PASS | Abdur | 2026-12-15 |
| TC-HARD-04 | NFR-SEC-1 | "DEF-09: a 72-byte password works, 73 bytes is refused" | As stated, multi-byte too | PASS | Abdur | 2026-12-15 |
| TC-HARD-05 | FR-CUST-8 | "DEF-07: valid status filters work, invalid ones return 400" | As stated | PASS | Abdur | 2026-12-15 |
| TC-HARD-06 | FR-CUST-5 | "DEF-08: real PNG and JPEG are accepted; a PNG declared as PDF is refused" | Nothing left on disk | PASS | Abdur | 2026-12-15 |
| TC-HARD-07 | FR-AUTH-2 | "DEF-10: 5 wrong passwords lock that account+IP with 429 and Retry-After" | Other accounts unaffected | PASS | Abdur | 2026-12-15 |
| TC-HARD-08 | FR-AUTH-2 | "login limiter: window expiry, success clears the counter, per-IP cap" | As stated | PASS | Abdur | 2026-12-15 |

### 2.10 Customer and owner pages, full walkthrough (`frontend/e2e/walkthrough.spec.js`)
| ID | Requirement | Steps | Expected | Result | Tester | Date |
|----|-------------|-------|----------|--------|--------|------|
| TC-E2E-01 | All, AC-01 to AC-09 | Sign up in the UI; new application; pay with 0002 (declined) then 4242; upload passport PDF; submit; open report early; reviewer claims, scores 84, generates, releases; customer opens report | Declined message then paid; document listed; "not released yet" before release; customer report shows top 3 places, score 84 and recommendation | PASS | Abdur | 2026-12-15 |
| TC-E2E-CUST-01 | FR-CUST-2 | Submit the empty application form | Field errors (title, name, age, ...); no application created | PASS | Abdur | 2026-12-15 |
| TC-E2E-CUST-02 | FR-REV-5, FR-CUST-8 | Reviewer rejects with a reason; customer opens application and report | Reason shown on both pages | PASS | Abdur | 2026-12-15 |
| TC-E2E-CUST-03 | FR-ROLE-3 | New customer opens another customer's application URL | Not found; no data shown | PASS | Abdur | 2026-12-15 |
| TC-E2E-OWN-01 | FR-DASH-2, FR-ROLE-2 | Owner logs in; reviewer opens /owner/score-config; customer opens /owner | Owner dashboard tiles and status bars; header text readable (DEF-16); reviewer and customer redirected to their own home | PASS | Abdur | 2026-12-15 |
| TC-E2E-OWN-02 | FR-OWN-1 to 3 | Change language weight, save, reload; untick all criteria and save; add pathway; deactivate it | Saved and kept after reload; server error shown and nothing saved; pathway listed Active, then Inactive | PASS | Abdur | 2026-12-15 |
| TC-E2E-OWN-03 | FR-AUTH-5 | Owner creates a reviewer on Staff accounts; new reviewer logs in; public signup as business_owner | Account listed; reviewer lands on queue; signup 403 | PASS | Abdur | 2026-12-15 |

### 2.11 Manual UI checks
| ID | Requirement | Steps | Expected | Result | Tester | Date |
|----|-------------|-------|----------|--------|--------|------|
| TC-UI-01 | FR-ROLE | Log in as each demo user | Lands on own role dashboard; other role pages redirect | PASS (manual + TC-E2E-OWN-01, REV-01) | Abdur | 2026-12-15 |
| TC-UI-02 | FR-CUST | Customer creates, pays, uploads, submits in the UI | Each step shows status; errors shown per field | PASS (manual + TC-E2E-01) | Abdur | 2026-12-15 |
| TC-UI-03a | FR-REV | Log in as reviewer; open queue; switch Waiting / My reviews / Completed | Lands on /reviewer; counts and rows match the API; empty-state text when a tab is empty | PASS (manual) | Abdur | 2026-12-13 |
| TC-UI-03b | FR-REV | Claim from queue; review page shows profile, checks, documents | Opens detail as In review; checks green for a complete application; document download returns the PDF | PASS (manual) | Abdur | 2026-12-13 |
| TC-UI-03c | FR-REV | Save score empty, then 150, then 82.5 with comments and recommendation | Inline error for empty and 150 (no request sent); 82.5 saved, "Last saved by" shown | PASS (manual) | Abdur | 2026-12-13 |
| TC-UI-03d | FR-REV, FR-RPT | Generate report, then Approve and release (confirm) | Top 3 places shown as draft; release enabled only with report + score; after release status Released and form locked | PASS (manual) | Abdur | 2026-12-13 |
| TC-UI-03e | FR-REV | Reject a waiting application: empty reason, then valid reason (confirm) | Reject disabled under 10 chars; status Rejected, reason shown; listed in Completed | PASS (manual) | Abdur | 2026-12-13 |
| TC-UI-03f | FR-ROLE | Log in as customer and open /reviewer/applications/1 | Redirected to /customer | PASS (manual) | Abdur | 2026-12-13 |
| TC-UI-03g | NFR | Review page and queue at 375 px width | Detail columns stack; queue table scrolls sideways; no console errors | PASS (manual) | Abdur | 2026-12-13 |
| TC-UI-04 | FR-OWN | Owner score configuration page | Validation, save, reload shows saved values | PASS (manual + TC-E2E-OWN-02) | Abdur | 2026-12-15 |
| TC-UI-05 | NFR | Signup, customer and owner pages use the navy theme from design.md section 7 | Navy primary, amber accents, Plus Jakarta Sans | PASS (manual) | Abdur | 2026-12-15 |
| TC-AI-01 | FR-AI | Reviewer requests AI draft | Draft labelled, not released, reviewer must approve | NOT RUN (optional, not built) | | |

## 3. Defect log
| ID | Description | Severity | Owner | Status |
|----|-------------|----------|-------|--------|
| DEF-01 | A second reviewer can generate and release the report of an application another reviewer has claimed and scored. `reviewer_id` is then overwritten. Repro: reviewer A claims and scores; reviewer B calls `POST /applications/:id/report/generate` (201) and `/report/release` (200). Fix: in `reportController.generate` and `release`, reject with 409 `ASSIGNED_TO_OTHER` when `status = in_review` and `reviewer_id` is another user (`assertWorkable` in `reviewerController.js` does this check). | Major | Huthaifah (T-C6); fixed by Abdur | Fixed, retested (TC-REV-12) 2026-12-13 |
| DEF-02 | For a rejected application, `GET /applications/:id/report` tells the customer "Your report has not been released yet. It is released after an assessor reviews it." That is misleading: it will never be released. Suggest a separate message (or 409 `APPLICATION_REJECTED`) when status is `rejected`. | Minor | Huthaifah (T-C6); fixed by Abdur | Fixed: customer now gets 409 `APPLICATION_REJECTED`; retested (TC-REV-10) 2026-12-13 |
| DEF-03 | Scoring ties: a strong profile (age 29, master, 6 years, advanced language, 22,000 USD) scores 100 for Canada, Australia and Germany, so the top 3 order is not meaningful. Seen on the review page for demo application #1. Suggest finer fit steps or a tie-breaker. | Minor | Alhassan (T-B3) | Fixed by Abdur: equal scores ordered by how far the profile exceeds each pathway, then country A-Z (rule written in specs FR-SCORE-3); retested (TC-SEC-17) 2026-12-15 |
| DEF-04 | Anyone can sign up as reviewer or business_owner: `ALLOW_ROLE_SIGNUP` defaults to true in `config/env.js` and is true in `.env.example`. Breaks FR-AUTH-05 (staff accounts created by the owner only). Repro: `POST /auth/signup` with `role: "business_owner"` returns 201. Fix: default false, set false in `.env.example`; keep true only for local demo. Test: TC-SEC-09. | **Critical** | Huthaifah (T-C3) | Fixed by Huthaifah (default false, owner creates staff with POST /users); retested (TC-SEC-09, TC-HARD-01, TC-E2E-OWN-03) 2026-12-15 |
| DEF-05 | A JSON body over 1 MB returns 500 INTERNAL instead of 413. `errorHandler` does not handle `entity.too.large`. Test: TC-SEC-10. | Minor | Huthaifah (T-C3) | Fixed by Huthaifah; retested (TC-SEC-10) 2026-12-15 |
| DEF-06 | No maximum length on text input: title of 100,000 chars and name of 10,000 chars accepted; unknown profile fields of any size are stored. Fix: max lengths (for example title 120, name 100, text fields 2000) and reject unknown profile keys. Test: TC-SEC-11. | Minor | Alhassan (T-B4 validation) with Huthaifah | Fixed by Abdur: title 3-120, name 2-100, email 254, profile text 60-100 (same limits as the forms), savings up to 1e9, unknown profile fields refused; retested (TC-SEC-11) 2026-12-15 |
| DEF-07 | `GET /applications?status=bogus` returns 200 with an empty list instead of 400. Test: TC-SEC-12. | Minor | Huthaifah (T-C4) | Fixed by Huthaifah; retested (TC-SEC-12, TC-HARD-05) 2026-12-15 |
| DEF-08 | Uploads are checked by extension and declared type only. A non-PDF file named `.pdf` is accepted (no content check, no virus-scan placeholder, NFR-03). Fix: check the first bytes (`%PDF`, PNG, JPEG signatures). Test: TC-SEC-13. | Minor | Huthaifah (T-C4) | Fixed by Huthaifah (file signature check); retested (TC-SEC-13, TC-HARD-06) 2026-12-15 |
| DEF-09 | Passwords longer than 72 bytes are accepted, but bcrypt only uses the first 72, so a different password with the same first 72 characters logs in. Fix: reject passwords over 72 bytes. Test: TC-SEC-14. | Minor | Huthaifah (T-C3) | Fixed by Huthaifah; retested (TC-SEC-14, TC-HARD-04) 2026-12-15 |
| DEF-10 | No login rate limit: 30 wrong passwords in a row all return 401 and the right password still works at once. Fix: limit failed logins per email/IP (429). Test: TC-SEC-15. | Minor | Huthaifah (T-C3) | Fixed by Huthaifah (5 failures per account+IP, 429); retested (TC-SEC-15, TC-HARD-07, TC-HARD-08) 2026-12-15 |
| DEF-11 | No security headers (`X-Content-Type-Options`, `Content-Security-Policy`, etc.). Fix: add `helmet`. Test: TC-SEC-16. | Minor | Huthaifah (T-C1) | Fixed by Huthaifah (helmet); retested (TC-SEC-16) 2026-12-15 |
| DEF-12 | Customer frontend (T-D) was committed at the repository root (`App.jsx`, `main.jsx`, `modern.css`, pages, components) instead of `frontend/src`, so the app never loaded it: `/customer` still showed the old shell. The changes in `SMALL-EDITS.md` (`api.upload`, signup link on login) were not applied, and `modern.css` used teal instead of the navy theme in design.md section 7. Found while merging on 2026-12-15. | Major | Zaid (T-D); fixed by Abdur | Fixed: files moved to `frontend/src` as laid out in `frontend-update.zip`, small edits applied, `modern.css` colours mapped to `theme.css`; retested (TC-E2E-01, TC-E2E-CUST-01 to 03, TC-UI-05) 2026-12-15 |
| DEF-13 | Business Owner area was a placeholder: `/owner` showed "Business Owner area" with no dashboard, score configuration or staff page, although the APIs exist (`GET /dashboard`, `/score-config`, `POST /users`). The owner work on `ahsan-part` is reference JavaScript from another app (WayPoint), not wired to this frontend. | Major | Ahsan (T-A3, T-A4); fixed by Abdur | Fixed: React pages Dashboard, Score configuration and Staff accounts on the existing APIs, following Ahsan's layout; retested (TC-E2E-OWN-01 to 03, TC-UI-04) 2026-12-15 |
| DEF-14 | On npm 12, `npm install` in `backend` skips the better-sqlite3 build script, so the database binary is missing and every API test fails ("Could not locate the bindings file"). | Minor | Huthaifah (T-C1); fixed by Abdur | Fixed: `allowScripts` for better-sqlite3 in `backend/package.json`; clean install then 76/76 pass 2026-12-15 |
| DEF-15 | Deliverables: `docs/SRS.md` was still a skeleton and the test-case column of the traceability matrix (`specs.md` section 12) was empty. | Major | Ahsan and Alhassan (T-A6); Abdur (traceability) | Fixed: SRS compiled from intent.md, Ahsan's BRD and specs.md (no new requirements; FR-AUTH-5 added from the brief); traceability filled. Needs Product Owner review before submission. |
| DEF-16 | After the customer frontend was wired in, the header on every page was invisible: `modern.css` gives `.topbar` a translucent white background while the theme keeps the brand, user name and Log out button white. Found in the browser check of the owner pages. | Major | Zaid (T-D); fixed by Abdur | Fixed: sticky navy header; regression check added to TC-E2E-OWN-01; retested 2026-12-15 |

## 4. Summary (pass/fail counts, open risks)
Full regression on 2026-12-15 on `Abdur-Working`: `npm test` in backend, `npx vite build` and `npm run test:e2e` in frontend.

| Suite | Cases | Pass | Fail | Open defect (todo) |
|-------|-------|------|------|--------------------|
| auth.test.js | 9 | 9 | 0 | 0 |
| applications.test.js | 11 | 11 | 0 | 0 |
| dashboard.test.js | 4 | 4 | 0 | 0 |
| report.test.js | 6 | 6 | 0 | 0 |
| reviewer.test.js | 12 | 12 | 0 | 0 |
| qa-security.test.js | 17 | 17 | 0 | 0 |
| score-config.test.js | 9 | 9 | 0 | 0 |
| hardening.test.js | 8 | 8 | 0 | 0 |
| **Total API** | **76** | **76** | **0** | **0** |
| e2e/reviewer.spec.js (browser) | 5 | 5 | 0 | 0 |
| e2e/walkthrough.spec.js (browser) | 7 | 7 | 0 | 0 |
| **Total automated** | **88** | **88** | **0** | **0** |

Frontend production build: passes. Manual UI cases: 11 run, 11 pass (TC-UI-01, 02, 03a to g, 04, 05). Not run: TC-AI-01 (optional AI agent not built).

**Defects:** 16 found. 16 fixed and retested: 1 Critical (DEF-04), 5 Major (DEF-01, DEF-12, DEF-13, DEF-15, DEF-16), 10 Minor. 0 open.

**Release readiness (exit criteria, section 1.5):** met.
- All API tests pass; no open Critical or Major defect; E2E walkthrough passes for all 3 roles; release gate verified (TC-RPT-03, TC-E2E-01).
- Remaining before tagging v1.0: Product Owner (Ahsan) reviews `docs/SRS.md`, ticks `release-checklist.md`, and Huthaifah merges to `main`.

**Open risks**
- Optional AI draft (FR-AI) is not built; the release gate means any later AI draft still needs reviewer release.
- Pathway data is illustrative; the owner must keep it current (score configuration page).
- Payments are simulated; a real gateway needs its own testing.
