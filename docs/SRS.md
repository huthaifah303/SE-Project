# Software Requirements Specification (SRS)

**Product:** Relocation Pathway Assessment Platform
**Assembled by:** Ahsan (BRD, Product Owner) and Alhassan Mustafa (FRD, Analyst), T-A6. Compiled into this file by Abdur Rehman (QA) on 2026-12-15 from `intent.md`, Ahsan's BRD draft (`ahsan-part` branch) and `specs.md`, with test evidence from `test-results.md`.
**Status:** v1.0 for submission. Requirement text comes from the sources; FR-AUTH-5 was added to `specs.md` from the assignment brief (staff accounts by the owner). The full Given/When/Then criteria for every FR are in `specs.md`.

---

## 1. Introduction

### 1.1 Purpose
This document states what the Relocation Pathway Assessment Platform must do (functional requirements), how well it must do it (non-functional requirements), and how each requirement is accepted (acceptance criteria and tests). It is the reference for the team, the reviewer of the assignment and any later maintainer.

### 1.2 Scope
A web application where a customer pays for an assessment of possible relocation pathways. The customer submits profile information and supporting evidence. The system validates the information, calculates pathway scores and proposes the **3 best places to relocate**. An authorised reviewer checks the result and only then releases the report.

The first release covers the assessment only. It does not file any visa or immigration application.

### 1.3 Definitions
| Term | Meaning |
|------|---------|
| Application | One assessment request by a customer. A customer can have several. |
| Pathway | A relocation route in one country, for example "Canada: Express Entry", with requirements (age range, education, experience, language, funds, in-demand occupations). |
| Criterion | A scoring dimension (age, education, experience, language, funds, occupation) with a weight set by the Business Owner. |
| Report | The ranked top-3 places with scores and per-criterion breakdown, plus the reviewer's assessment. |
| Release gate | Rule that a customer can read a report only after a reviewer approves and releases it. |
| Status workflow | `draft -> paid -> submitted -> in_review -> released` or `rejected` (design.md section 4). |

### 1.4 References
`intent.md` (problem, goals, scope), `specs.md` (full FRD, user stories, traceability), `design.md` (architecture, data model, API contract, UI pages), `tasks.md` (work split), `test-results.md` (test plan, results, defects), `release-checklist.md`.

---

## 2. Business Requirements (BRD) — owner: Ahsan

### 2.1 Business objectives
| ID | Requirement |
|----|-------------|
| BR-1 | Sell a paid relocation assessment that recommends 3 places. |
| BR-2 | An authorised assessor (reviewer) reviews every result before release. |
| BR-3 | The Business Owner controls scoring and sees workload and revenue. |
| BR-4 | Cover selected pathways only; no application filing. |

### 2.2 Stakeholders and roles
Roles are fixed; no custom roles.

| Role | Needs |
|------|-------|
| Customer | Pay, submit profile and evidence, follow status, read the released report with 3 places. Can have several applications. |
| Reviewer (assessment person) | See customer data and documents, check them, give a score, generate the report, approve and release or reject with a reason. |
| Business Owner | Configure scoring weights and pathways, create staff accounts, see assessments done and in process, revenue. |

### 2.3 Scope
| In scope | Out of scope |
|----------|--------------|
| Signup and login with email and password; 3 fixed roles | Filing visa or immigration applications |
| Role dashboards | Legal advice, job placement |
| Customer applications, profile, documents, simulated payment | Real payment gateway (payment is simulated, test mode) |
| Reviewer queue, assessment score, report, release or reject | Email notifications |
| Owner score configuration and staff accounts | Refunds |
| Scoring engine with top-3 recommendation | |
| Optional AI draft for the reviewer | |

### 2.4 Success metrics
- All three roles complete their full flow end to end in a demo (verified by TC-E2E-01).
- No report is visible to a customer before reviewer approval (TC-RPT-03, TC-REV-09, TC-E2E-01).
- Deliverables complete: this SRS and the 6 repository files.

### 2.5 Assumptions and constraints
- Assessment fee is a test amount (`ASSESSMENT_FEE_CENTS`, default 99.00 USD); payments are simulated.
- Pathway data is illustrative and maintained by the Business Owner; it is not legal advice.
- Team of 5, short delivery window; submission through https://github.com/huthaifah303/SE-Project.
- Stack: React (Vite) frontend, Node.js + Express backend, SQLite database (`design.md`).

### 2.6 Business rules
| ID | Rule | Enforced by |
|----|------|-------------|
| BRL-1 | No submission without confirmed payment. | FR-CUST-7 (402) |
| BRL-2 | A customer can have several applications. | FR-CUST-1 |
| BRL-3 | Every released report lists the top 3 places. | FR-SCORE-2 |
| BRL-4 | A report is released only by a reviewer; nothing is released automatically. | FR-REV-6, FR-RPT-3, FR-AI-2 |
| BRL-5 | Only the Business Owner changes score configuration. | FR-OWN-5 |
| BRL-6 | A customer sees only their own data. | FR-ROLE-3 |
| BRL-7 | Configuration changes do not alter released reports. | FR-OWN-4 |
| BRL-8 | Staff accounts are created by the Business Owner, not by public signup. | FR-AUTH-1 (DEF-04 fix) |

---

## 3. Functional Requirements (FRD) — owner: Alhassan Mustafa

Summary by module. Each FR has full Given/When/Then acceptance criteria in `specs.md` (section given in brackets). Priority: Must / Should / Could. Status is from the regression of 2026-12-15 (`test-results.md`).

### 3.1 Auth [specs 1]
| ID | Requirement | Priority | Status |
|----|-------------|----------|--------|
| FR-AUTH-1 | Signup with name, email, password (8-72 bytes); public signup creates customers only. | Must | Implemented, tested |
| FR-AUTH-2 | Login with email and password; same 401 message for wrong password and unknown email; repeated failures are rate limited. | Must | Implemented, tested |
| FR-AUTH-3 | `GET /auth/me` returns the current user without the password hash. | Must | Implemented, tested |
| FR-AUTH-4 | Every endpoint except signup and login requires a valid bearer token. | Must | Implemented, tested |
| FR-AUTH-5 | The Business Owner creates reviewer and owner accounts (`POST /users`, Staff accounts page). | Must | Implemented, tested |

### 3.2 Roles and access control [specs 2]
| ID | Requirement | Priority | Status |
|----|-------------|----------|--------|
| FR-ROLE-1 | Exactly three roles: customer, business_owner, reviewer. | Must | Implemented, tested |
| FR-ROLE-2 | Role-restricted endpoints and pages reject other roles (API 403, UI redirect to own home). | Must | Implemented, tested |
| FR-ROLE-3 | A customer sees only their own applications, documents, payments, reports (404 for others). | Must | Implemented, tested |
| FR-ROLE-4 | Staff never see `draft` or `paid` applications. | Must | Implemented, tested |

### 3.3 Customer [specs 3]
| ID | Requirement | Priority | Status |
|----|-------------|----------|--------|
| FR-CUST-1 | Create several applications. | Must | Implemented, tested |
| FR-CUST-2 | Profile: full name, age, nationality, current country, education, experience, occupation, language, savings; validated, with length limits; unknown fields rejected. | Must | Implemented, tested |
| FR-CUST-3 | Edit only in `draft` or `paid`. | Must | Implemented, tested |
| FR-CUST-4 | Simulated payment (card, bank transfer, wallet); card ending 0002 is declined. | Must | Implemented, tested |
| FR-CUST-5 | Upload PDF/PNG/JPG up to 5 MB, content checked against type. | Must | Implemented, tested |
| FR-CUST-6 | Delete a document while editable. | Should | Implemented, tested |
| FR-CUST-7 | Submit only when paid, profile complete and at least one document. | Must | Implemented, tested |
| FR-CUST-8 | List and view own applications with status progress; rejection reason shown. | Must | Implemented, tested |
| FR-CUST-9 | Document download only for the owner and staff. | Should | Implemented, tested |

### 3.4 Reviewer [specs 4]
| ID | Requirement | Priority | Status |
|----|-------------|----------|--------|
| FR-REV-1 | Queue with scopes waiting / mine / done and counts. | Must | Implemented, tested |
| FR-REV-2 | Claim a submitted application; others get 409 `ASSIGNED_TO_OTHER`. | Must | Implemented, tested |
| FR-REV-3 | Review view with profile, documents, payment, checks, allowed actions. | Must | Implemented, tested |
| FR-REV-4 | Assessment score 0-100 with comments and recommendation. | Must | Implemented, tested |
| FR-REV-5 | Reject with a reason of 10-2000 characters, shown to the customer. | Must | Implemented, tested |
| FR-REV-6 | Release only by the assigned reviewer, with a report and a score. | Must | Implemented, tested |

### 3.5 Business Owner: score configuration [specs 5]
| ID | Requirement | Priority | Status |
|----|-------------|----------|--------|
| FR-OWN-1 | View and edit criteria weight (0-1000), label, active. | Must | Implemented, tested (API and page) |
| FR-OWN-2 | Add and edit pathways; deactivate instead of delete. | Must | Implemented, tested (API and page) |
| FR-OWN-3 | At least one active criterion with weight above 0. | Should | Implemented, tested |
| FR-OWN-4 | Changes affect only reports generated afterwards. | Should | Implemented, tested |
| FR-OWN-5 | Owner-only access. | Must | Implemented, tested |

### 3.6 Scoring and top 3 [specs 6]
| ID | Requirement | Priority | Status |
|----|-------------|----------|--------|
| FR-SCORE-1 | Score 0-100 per active pathway, weighted by active criteria. | Must | Implemented, tested |
| FR-SCORE-2 | Report lists the 3 best places (one per country) in descending order with breakdown. | Must | Implemented, tested |
| FR-SCORE-3 | Deterministic; ties broken in a fixed, documented order (score, then how far the profile exceeds the requirements, then country name). | Must | Implemented, tested (DEF-03 fix) |
| FR-SCORE-4 | Inactive criteria and pathways are ignored. | Must | Implemented, tested |
| FR-SCORE-5 | Stable `rankDestinations()` interface; default weights when none configured. | Should | Implemented |

### 3.7 Dashboards [specs 7]
| ID | Requirement | Priority | Status |
|----|-------------|----------|--------|
| FR-DASH-1 | `GET /dashboard` returns a role-specific dashboard. | Must | Implemented, tested |
| FR-DASH-2 | Owner: assessments done and in process, waiting on customer, customers, payments, revenue, status breakdown. | Must | Implemented, tested (API and page) |
| FR-DASH-3 | Reviewer: waiting, mine, done counts. | Should | Implemented, tested |
| FR-DASH-4 | Customer: own applications by status, link to released reports. | Should | Implemented, tested |

### 3.8 Validation and report [specs 8]
| ID | Requirement | Priority | Status |
|----|-------------|----------|--------|
| FR-RPT-1 | Profile completeness and value checks before submit and report. | Must | Implemented, tested |
| FR-RPT-2 | Reviewer generates a draft report with top 3 and scores, hidden from the customer. | Must | Implemented, tested |
| FR-RPT-3 | Release gate: 403 before release, 409 for rejected, report after release. | Must | Implemented, tested |
| FR-RPT-4 | Release records who approved and when. | Should | Implemented, tested |

### 3.9 Optional AI draft [specs 9]
| ID | Requirement | Priority | Status |
|----|-------------|----------|--------|
| FR-AI-1 | Reviewer asks an AI agent for a draft assessment, labelled as AI-generated. | Could | Not implemented in this release |
| FR-AI-2 | AI drafts never reach the customer without reviewer approval. | Could | Guaranteed by the release gate (FR-RPT-3) |

### 3.10 User interface by role
| Role | Pages |
|------|-------|
| All | Login, Signup (customers only) |
| Customer | Dashboard, My applications, New / edit application, Application detail (progress, documents, payment, submit), Payment, Report (print or save as PDF) |
| Reviewer | Queue (waiting, mine, done), Review detail (profile, checks, documents, score, generate, release, reject) |
| Business Owner | Dashboard, Score configuration (criteria, pathways), Staff accounts |

---

## 4. Non-functional requirements [specs 10]
| ID | Requirement | Evidence |
|----|-------------|----------|
| NFR-SEC-1 | Passwords hashed with bcrypt; JWT authentication; passwords over 72 bytes refused. | TC-SEC-08, TC-SEC-14 |
| NFR-SEC-2 | Role and ownership checks on the server, not only in the UI. | TC-SEC-02, TC-SEC-07, TC-CUST-04 |
| NFR-SEC-3 | Uploads: PDF/PNG/JPG, 5 MB, content checked, random stored names. | TC-SEC-04, TC-SEC-13, TC-DOC-01 |
| NFR-SEC-4 | All input validated, length limits, JSON errors `{error:{code,message,details}}`; bodies over 1 MB get 413. | TC-SEC-10, TC-SEC-11, TC-GEN-01 |
| NFR-SEC-5 | No password hashes in responses; security headers (helmet); login rate limit. | TC-SEC-08, TC-SEC-15, TC-SEC-16 |
| NFR-USE-1 | Each role completes its main flow in a few clicks; errors point to the field. | TC-E2E-01, TC-E2E-CUST-01, TC-E2E-REV-02 |
| NFR-USE-2 | Mobile-friendly layout. | TC-UI-03g |
| NFR-PERF-1 | Pages and API calls under 2 s on a development machine; report generation under 5 s. | Observed in E2E runs (each API test well under 1 s) |
| NFR-REL-1 | Status changes follow the workflow; invalid transitions return 409. | TC-CUST-07, TC-REV-10 |
| NFR-AUD-1 | Releases record `approved_by` and `released_at`. | TC-REV-09 |
| NFR-PRIV-1 | Documents visible only to the owner and staff. | TC-DOC-01 |

---

## 5. Acceptance criteria (system level)
Detailed Given/When/Then criteria per FR are in `specs.md`. The system is accepted when all of the following hold; each is covered by automated tests (`test-results.md` section 2).

| ID | Acceptance criterion | Test evidence | Result 2026-12-15 |
|----|----------------------|---------------|-------------------|
| AC-01 | A user signs up / logs in with email and password and lands on the dashboard of their role. | TC-AUTH-01, TC-AUTH-05, TC-E2E-01, TC-E2E-OWN-01, TC-E2E-REV-01 | PASS |
| AC-02 | A customer creates 2 or more applications and uploads documents. | TC-CUST-01, TC-DOC-01, TC-E2E-01 | PASS |
| AC-03 | An application cannot be submitted or reviewed without confirmed payment. | TC-CUST-06, TC-PAY-02, TC-REV-01 | PASS |
| AC-04 | The Business Owner edits the score configuration; it applies to new reports only. | TC-OWN-03, TC-OWN-08, TC-OWN-09, TC-E2E-OWN-02 | PASS |
| AC-05 | A reviewer views customer data, assigns a score, and releases the report. | TC-REV-06, TC-REV-09, TC-E2E-REV-02 | PASS |
| AC-06 | The customer sees exactly 3 places in the released report. | TC-RPT-01, TC-E2E-01 | PASS |
| AC-07 | A customer cannot view another customer's application or report. | TC-CUST-04, TC-RPT-04, TC-E2E-CUST-03 | PASS |
| AC-08 | A reviewer cannot use the score configuration (403 API, redirect in UI). | TC-OWN-01, TC-E2E-OWN-01 | PASS |
| AC-09 | No report is visible to the customer before reviewer release. | TC-RPT-03, TC-E2E-01 | PASS |
| AC-10 | All major flows pass and are recorded in `test-results.md`. | Section 4 of `test-results.md` | PASS |

---

## 6. User stories and traceability
- User stories US-01 to US-18: `specs.md` section 11.
- Traceability FR -> design -> test case: `specs.md` section 12 (test IDs filled in by QA).
