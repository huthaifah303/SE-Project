# Software Requirements Specification (SRS)

**Relocation Pathway Assessment Platform** | Version 1.0 | Status: complete for the built scope

**How to read this document.** Section 2 is the business requirements document (BRD): why we are building this and for whom. Section 3 is the functional requirements document (FRD): what the system does, one requirement at a time. Each requirement in section 3 ends with its **acceptance criteria**, written as Given / When / Then, so anyone can check whether it works. Section 4 covers quality rules such as security and speed, section 5 holds the user stories, and section 6 links every requirement to the test that proves it.

---

# 1. Introduction

## 1.1 What this document is for
This is the single place where the team, the Product Owner and the people who will review assessments agree on what the system must do. If a feature is not described here, it is not part of version 1.0.

## 1.2 The product in plain words
Many people who want to move abroad cannot tell which country or visa route suits them. Researching it takes weeks, and advice found online is often out of date. Our web application offers a paid assessment instead.

Here is how a typical case goes:
1. A customer creates an account, starts an application and fills in a profile: age, education, work experience, language level, savings and so on.
2. The customer pays the assessment fee (simulated in this version) and uploads supporting documents such as a passport or a degree.
3. The customer submits the application. The system checks the data, scores it against each migration pathway and picks the **3 best places** to relocate.
4. A reviewer, who is a real person, opens the application, checks the evidence, sets the final score and approves the report.
5. Only then can the customer read the report. Nothing is ever released automatically.

A Business Owner sets how the scoring works (which factors count and how much) and keeps an eye on the workload and revenue.

## 1.3 Scope
We assess pathways and recommend places. We do **not** file visa or immigration applications, take real payments, give legal advice or promise a job.

## 1.4 Words we use
- **Application:** one submission by a customer. A customer can have several.
- **Pathway:** a route to live in a country, for example a skilled worker visa.
- **Criterion:** one factor in the score: age, education, experience, language, funds or occupation.
- **Report:** the result for one application, with the top 3 places and the score for each.
- **Release gate:** the rule that a customer can see a report only after a reviewer has released it.
- **Status:** where an application is in its life. The normal path is `draft`, then `paid`, `submitted`, `in_review`, and finally `released`. A reviewer can also end it as `rejected`.

# 2. Business Requirements Document (BRD)

## 2.1 Why we are building it
We want to turn the slow, uncertain job of choosing a relocation pathway into a clear, paid service that people can trust because a qualified person checks every result.

| ID | Business objective |
|----|--------------------|
| BR1 | Sell a paid relocation assessment that recommends the 3 best places. |
| BR2 | Make sure an authorised assessor reviews every result before the customer sees it. |
| BR3 | Let the Business Owner control the scoring and see workload and revenue. |
| BR4 | Cover selected pathways only. We do not file applications for anyone. |

## 2.2 Who uses it
| Role | What they need from the system |
|------|-------------------------------|
| Customer | Pay for an assessment, submit a profile and documents, and read the released report. |
| Reviewer (assessment person) | Check the data, score the application, approve or reject it, and release the report. |
| Business Owner | Set up the scoring, create staff accounts, and monitor workload and revenue. |

There are exactly three roles. Nobody can invent a fourth.

## 2.3 What is in and out of scope
**In scope:** sign up and log in, the three roles and their dashboards, customer application and document pages, simulated payment, checking the information, calculating scores and the top 3, reviewer assessment and release, score configuration for the Business Owner, and an optional AI-written draft for the reviewer.

**Out of scope:** filing a visa application, real payment processing, legal or immigration advice, and job placement.

## 2.4 Business rules
- Nothing is submitted for review until the payment is confirmed.
- A customer may have several applications at once.
- Every finished report lists the 3 best places.
- A report is released only after a reviewer approves it. The AI can never release one.
- Only the Business Owner can change the scoring set-up. A reviewer cannot.
- A customer can see only their own applications, documents and reports.
- A released report is never changed afterwards, even if the scoring set-up changes later. The report records who approved it and when.

## 2.5 How we will know it works
- The whole journey works from start to finish for all three roles.
- No customer can see a report before a reviewer releases it.
- The hand-in files are complete: this SRS, `intent.md`, `specs.md`, `design.md`, `tasks.md`, `test-results.md` and `release-checklist.md`.

## 2.6 Assumptions and limits
- Payment is simulated. The fee is 99.00 USD by default and the server settings can change it.
- The country data and scoring requirements are examples. They are not official immigration criteria.
- The AI draft is optional. Without an API key, the system writes a simple template draft itself, and no customer data leaves the server.
- Technology: React for the website, Node.js with Express for the server, and an SQL database (SQLite while developing).
- The team is five people working to a 6-hour build plan (see `tasks.md`).

The business objectives and the list of stakeholders follow Ahsan Kamran's draft SRS. The requirements below follow the team's `specs.md`.

# 3. Functional Requirements Document (FRD)

Every requirement has an ID and a priority. **Must** means the system does not work without it. **Should** means it matters but the core still works without it. **Could** means a nice extra. After the description comes a short list of acceptance criteria in the form *Given* (the starting situation), *When* (what happens), *Then* (what we expect). Technical details such as endpoints and status codes appear in brackets so testers can check them exactly.

## 3.1 Accounts and login (FR-AUTH)

**FR-AUTH-1 Sign up (Must).** Anyone can create an account with a name, an email and a password of at least 8 characters. Public sign-up always creates a customer. Reviewer and Business Owner accounts are created by the Business Owner, never through public sign-up. (A server switch, `ALLOW_ROLE_SIGNUP`, exists for local demos only and is off by default. This closes defect DEF-04.) Passwords are stored hashed with bcrypt, never as plain text.
- Given an unused email and a password of 8 or more characters, when the visitor signs up (`POST /auth/signup`), then the account is created (201), the visitor gets a token, and the role is `customer`.
- Given an email that is already registered, in any letter case, when someone signs up with it, then no account is created and the system answers 409 `EMAIL_TAKEN`.
- Given that the demo switch is off and the request asks to be a reviewer or business owner, then no such account is created.
- Given a password shorter than 8 characters or a missing field, when the visitor signs up, then the system answers 400 and says which field is wrong.

**FR-AUTH-2 Log in (Must).** A registered user logs in with an email and a password.
- Given correct details, when the user logs in (`POST /auth/login`), then the system answers 200 with a token and the user.
- Given wrong details, when the user logs in, then the system answers 401 and gives no token.

**FR-AUTH-3 Who am I (Must).** A logged-in user can ask for their own profile.
- Given a valid token, when the user asks (`GET /auth/me`), then they get their own details, without the password hash.

**FR-AUTH-4 Everything else needs a token (Must).** Every part of the API except sign-up and log-in requires `Authorization: Bearer <token>`.
- Given a missing, invalid or expired token, when any protected page or call is used, then the system answers 401.

## 3.2 Roles and who can see what (FR-ROLE)

**FR-ROLE-1 Three fixed roles (Must).** The system knows exactly three roles: customer, business_owner and reviewer.
- Given a user with a role, when they log in, then the website and the API offer only what that role is allowed to do.

**FR-ROLE-2 Role guards (Must).** A call that belongs to one role is refused for the others. This is checked on the server, so hiding a button in the website is never the only protection.
- Given a customer, when they call something reviewer-only such as `POST /applications/:id/claim`, then the system answers 403.

**FR-ROLE-3 Customers see only their own data (Must).** A customer can open only their own applications, documents, payments and reports.
- Given an application that belongs to customer 1, when customer 2 asks for it, then the system answers 404. It does not even confirm that the application exists.

**FR-ROLE-4 Staff do not see unfinished work (Must).** Reviewers and the Business Owner never see applications that are still `draft` or `paid`.
- Given an application in `draft` or `paid`, when a reviewer or the owner lists applications, then it is not in the list.

## 3.3 Customer: applications, documents and payment (FR-CUST)

**FR-CUST-1 Start an application (Must).** A customer can create as many applications as they like, each with a title and, optionally, a profile.
- Given a logged-in customer, when they create an application with a title (`POST /applications`), then the system answers 201 and the application starts in status `draft`.

**FR-CUST-2 The profile (Must).** The profile holds full name, age, nationality, current country, education level (high_school, diploma, bachelor, master or phd), years of experience, occupation, language level (none, basic, intermediate, advanced or native) and savings in US dollars.
- Given an education level that does not exist, or a negative number, when the profile is saved, then the system answers 400 and names the field in `details`.

**FR-CUST-3 Edit an application (Must).** A customer can change the title and the profile (new values are merged into the old ones) only while the status is `draft` or `paid`.
- Given status `draft` or `paid`, when the customer edits (`PATCH /applications/:id`), then the changes are saved and returned.
- Given status `submitted` or later, when the customer tries to edit, then the system answers 409.

**FR-CUST-4 Pay (Must).** A customer pays by card, bank transfer or wallet. In this version the payment is simulated.
- Given a draft application, when the customer sends a valid payment, then the payment is saved as `confirmed`, the application becomes `paid`, and the system answers 201.
- Given a card whose last four digits are `0002`, when the customer pays, then the payment is recorded as `declined`, the system answers 402, and the status does not change.

**FR-CUST-5 Upload documents (Must).** A customer can upload PDF, PNG or JPG files of up to 5 MB, each with a type (passport, education_certificate, employment_letter, bank_statement, language_certificate or other). Uploads are allowed only in `draft` or `paid`.
- Given a valid file, when the customer uploads it, then the system answers 201 and returns the document record.
- Given a file over 5 MB, then the system answers 413. Given any other file type, then it answers 400.

**FR-CUST-6 Remove a document (Should).** A customer can delete their own document, but only in `draft` or `paid`.
- Given status `draft` or `paid`, when the customer deletes a document, then the system answers 204. Given a later status, then it answers 409.

**FR-CUST-7 Submit (Must).** A customer can submit only when the payment is confirmed, the profile is complete and at least one document is attached.
- Given all three conditions, when the customer submits (`POST /applications/:id/submit`), then the status becomes `submitted`.
- Given an unpaid application, then the system answers 402. Given an incomplete profile or no document, then it answers 422.

**FR-CUST-8 See my applications (Must).** A customer can list their applications, optionally by status, and open one to see its documents, payment, assessment status and whether the report is released.
- Given a rejected application, when the customer opens it, then the reason for the rejection is shown.

**FR-CUST-9 Download my documents (Should).** Only the customer who owns a document, and staff, can download it.
- Given another customer, when they ask for the file (`GET /documents/:docId/download`), then the system answers 404.

## 3.4 Reviewer: queue, assessment and release (FR-REV)

**FR-REV-1 The queue (Must).** A reviewer can list applications by scope: `waiting` (the default), `mine` or `done`, with a count for each.
- Given submitted applications, when the reviewer opens the queue (`GET /reviewer/queue`), then the waiting ones appear with title, status, customer name, document count, score and whether a report exists.

**FR-REV-2 Claim an application (Must).** A reviewer can take a `submitted` application. It becomes `in_review` and is assigned to that reviewer.
- Given a submitted application, when a reviewer claims it, then the status becomes `in_review`. Claiming it again as the same reviewer is fine (200).
- Given an application already claimed by someone else, then the system answers 409 `ASSIGNED_TO_OTHER`.

**FR-REV-3 Review page data (Must).** The reviewer sees the customer's profile, documents, payment, assessment, report, validation checks and which actions are currently possible.
- Given an application, when the reviewer opens it (`GET /applications/:id/review`), then the answer includes `checks` and `actions` (can_claim, can_assess, can_generate_report, can_release, can_reject).

**FR-REV-4 Score the application (Must).** A reviewer saves a score from 0 to 100 with optional comments and a recommendation (up to 2000 characters each).
- Given a score between 0 and 100, when the reviewer saves it (`PUT /applications/:id/assessment`), then it is stored, and a waiting application is claimed automatically.
- Given a score outside 0 to 100, or not a number, then the system answers 400. Given an application that is already released or rejected, then it answers 409.

**FR-REV-5 Reject (Must).** A reviewer can reject a `submitted` or `in_review` application, giving a reason of 10 to 2000 characters.
- Given a valid reason, when the reviewer rejects (`POST /applications/:id/reject`), then the status becomes `rejected` and the customer can read the reason.
- Given a reason shorter than 10 characters, then the system answers 400.

**FR-REV-6 Release the report (Must).** Only the assigned reviewer can release a report, and only when a report has been generated and a score has been saved.
- Given both are present, when the reviewer releases (`POST /applications/:id/report/release`), then `released_at` and `approved_by` are set and the status becomes `released`.
- Given a missing report or score, then the release is refused. Given a different reviewer, then the system answers 409 `ASSIGNED_TO_OTHER`.

## 3.5 Business Owner: scoring set-up (FR-OWN)

**FR-OWN-1 View and edit criteria (Must).** The owner can see all criteria (`GET /score-config`) and change the weight (0 to 1000), the label and the active switch of each existing criterion (`PUT /score-config/criteria`). New criteria cannot be added, because every criterion needs its own matching rule in the scoring engine.
- Given valid values, when the owner saves, then all changes are stored together, or none are, and the updated list comes back.
- Given a negative, non-numeric or too large weight, an unknown or repeated key, or an unknown field, then the system answers 400, names the faulty fields and saves nothing.

**FR-OWN-2 Manage pathways (Must).** The owner can add a pathway (`POST /score-config/pathways`) and change one (`PATCH /score-config/pathways/:id`): country, name, description, requirements and the active switch. Pathways are switched off, never deleted.
- Given valid data, when the owner saves, then the pathway is stored, keywords are kept in lower case, and a switched-off pathway no longer appears in new reports.
- Given invalid requirements (a bad age range, an unknown education or language level, numbers out of range, an empty keyword list or an unknown requirement), then the system answers 400 and names the faulty fields.
- Given a pathway with the same country and name, then the system answers 409 `PATHWAY_EXISTS`. Given an id that does not exist, then it answers 404.

**FR-OWN-3 The weights must make sense (Should).** At least one criterion stays active, and the active weights add up to more than 0.
- Given every criterion switched off, when the owner saves, then the change is refused with a clear message.

**FR-OWN-4 Old reports stay as they were (Should).** A change to the set-up applies only to reports generated afterwards. Released reports do not change.
- Given a released report, when the owner changes a weight, then the released report reads exactly as before.

**FR-OWN-5 Owner only (Must).** Only the business_owner role can read or change the set-up.
- Given a customer or a reviewer, when they call the score-config API, then the system answers 403.

## 3.6 Scoring and the top 3 (FR-SCORE)

**FR-SCORE-1 Score per pathway (Must).** For every active pathway the system compares the customer's profile with what the pathway asks for and produces a score from 0 to 100, weighted by the active criteria.
- Given a profile and the configured weights, when a report is generated, then every active pathway gets a score between 0 and 100.

**FR-SCORE-2 The top 3 (Must).** The report lists the 3 highest-scoring pathways, each with country, name, score and a breakdown per criterion, from best to worst.
- Given at least 3 active pathways, when a report is generated, then exactly 3 places come back, highest score first.
- Given fewer than 3 active pathways, then all of them are listed and the report says so.

**FR-SCORE-3 Same input, same result (Must).** The same profile and the same set-up always give the same ranking. When two pathways score the same, a fixed rule decides the order: the one the profile exceeds by more comes first, and then the country name.
- Given two runs with identical inputs, then the results are identical.

**FR-SCORE-4 Only active items count (Must).** Switched-off criteria and pathways have no effect on scores and never appear in results.
- Given a pathway or criterion that is switched off, when a new report is generated, then that pathway is not listed and that criterion changes no score.

**FR-SCORE-5 A replaceable engine (Should).** The scoring engine keeps the same inputs and outputs (`rankDestinations()`), so it can be swapped for a better one without touching the report code. If no weights are configured, fixed default weights are used.
- Given a stored set-up, when the report is generated, then it returns exactly 3 places with `pathway_id, country, pathway, description, score, breakdown, gaps`, whichever engine produced them.

## 3.7 Dashboards (FR-DASH)

**FR-DASH-1 One dashboard per role (Must).** `GET /dashboard` returns the role and a dashboard whose content depends on who is asking.
- Given a logged-in customer, reviewer or owner, when they ask for the dashboard, then they get their role and only the figures that belong to it. Without a token the answer is 401.

**FR-DASH-2 Owner dashboard (Must).** It shows how many assessments are **done** (released plus rejected) and **in process** (submitted plus in_review).
- Given applications in different statuses, when the owner opens the dashboard, then the counts follow those definitions. Draft and paid applications are not counted.

**FR-DASH-3 Reviewer dashboard (Should).** It shows how many applications are waiting, mine and done, matching the queue.
- Given applications that are waiting, claimed by this reviewer and finished, when the reviewer opens the queue, then each count equals the number of rows in its tab.

**FR-DASH-4 Customer dashboard (Should).** It shows the customer's own applications grouped by status, with a link to each released report.
- Given a customer with several applications, when they open their dashboard, then they see only their own, and a report link appears only on a released one.

## 3.8 Checking the data and the report (FR-RPT)

**FR-RPT-1 Check the profile (Must).** Before submission and before a report is generated, the profile is checked: required fields present, values valid, numbers within sensible limits. Problems come back as `profile_issues`.
- Given a missing field, when the check runs, then `profile_complete` is false and the problem is listed.

**FR-RPT-2 Generate a report (Must).** A reviewer can generate a draft report with the top 3 places, their scores and the assessment comments.
- Given a claimed application, when the reviewer generates the report (`POST /applications/:id/report/generate`), then the system answers 201 with a report the customer cannot see yet.

**FR-RPT-3 The release gate (Must).** A customer cannot see a report until it is released.
- Given an unreleased report, when the customer asks for it (`GET /applications/:id/report`), then the system answers 403.
- Given a rejected application, then the system answers 409 `APPLICATION_REJECTED`.
- Given a released report, then the customer receives the report and the assessment.

**FR-RPT-4 Who approved it, and when (Should).** Each released report records the approving reviewer and the time (`approved_by`, `released_at`).
- Given a reviewer releases a report, when it is read afterwards, then it shows who approved it and when, and the reviewer cannot change the score again.

## 3.9 Optional: AI draft (FR-AI)

**FR-AI-1 A draft on request (Could).** A reviewer can ask for an AI-written draft of the assessment to save time.
- Given a claimed application, when the reviewer asks for a draft, then it is saved and clearly labelled as AI-generated.

**FR-AI-2 A person always decides (Could).** The customer never sees an AI draft. It can only reach the customer through a report that the reviewer has reviewed and released in the normal way (FR-RPT-3). The AI never sets the score.
- Given an AI draft exists, when the customer asks for the draft or the report before release, then the draft is never returned (403 or absent), and the draft alone never changes the status or releases anything.

# 4. Quality requirements (non-functional)

**Security**
- **NFR-SEC-1** Passwords are hashed with bcrypt, and sign-in uses a signed token (JWT).
- **NFR-SEC-2** The server checks role and ownership on every call. The website is never the only line of defence.
- **NFR-SEC-3** Uploads are limited to PDF, PNG and JPG of up to 5 MB, and stored file names never come from what the user typed.
- **NFR-SEC-4** All input is validated. Errors use one format, `{"error":{"code","message","details?"}}`, with the status codes listed in `design.md` section 5.
- **NFR-SEC-5** Responses never contain password hashes.

**Usability**
- **NFR-USE-1** Each role reaches its main task in a few clicks, and a form error points to the exact field to fix.

**Performance**
- **NFR-PERF-1** Normal pages and calls answer in under 2 seconds on a development machine, and generating a report takes under 5 seconds.

**Reliability and audit**
- **NFR-REL-1** Status changes follow the path in `design.md` section 4. A step that is not allowed answers 409.
- **NFR-AUD-1** Releases can be traced: the report stores who approved it and when.

**Privacy**
- **NFR-PRIV-1** A customer's documents are visible only to that customer and to staff.

# 5. User stories

| ID | Story | FR |
|----|-------|----|
| US-01 | As a visitor, I want to sign up with email and password so that I can use the service. | FR-AUTH-1 |
| US-02 | As a user, I want to log in so that I see the pages for my role. | FR-AUTH-2, FR-ROLE-1 |
| US-03 | As a customer, I want to create an application and fill in my profile so that I can be assessed. | FR-CUST-1, FR-CUST-2, FR-CUST-3 |
| US-04 | As a customer, I want to pay for the assessment so that my application can be submitted. | FR-CUST-4 |
| US-05 | As a customer, I want to upload my documents so that the reviewer can verify my profile. | FR-CUST-5, FR-CUST-6 |
| US-06 | As a customer, I want to submit my application once it is complete so that a reviewer can start. | FR-CUST-7 |
| US-07 | As a customer, I want to see all my applications and their status so that I know where each one stands. | FR-CUST-8, FR-DASH-4 |
| US-08 | As a customer, I want to read my released report with the 3 best places so that I can decide where to relocate. | FR-RPT-3, FR-SCORE-2 |
| US-09 | As a customer, I want to see the reason if my application is rejected so that I can fix it. | FR-REV-5, FR-CUST-8 |
| US-10 | As a reviewer, I want a queue of waiting applications so that I can pick the next one. | FR-REV-1, FR-REV-2 |
| US-11 | As a reviewer, I want to see the customer's data, documents and validation checks in one view so that I can assess quickly. | FR-REV-3, FR-RPT-1 |
| US-12 | As a reviewer, I want to enter a score and comments so that my assessment is recorded. | FR-REV-4 |
| US-13 | As a reviewer, I want to generate a report with the top 3 places so that I can check it before release. | FR-RPT-2, FR-SCORE-2 |
| US-14 | As a reviewer, I want to approve and release the report so that the customer can see it. | FR-REV-6, FR-RPT-3 |
| US-15 | As a reviewer, I want to reject an application with a reason so that bad submissions are stopped. | FR-REV-5 |
| US-16 | As a business owner, I want to configure score weights and pathways so that the scoring reflects our business rules. | FR-OWN-1, FR-OWN-2, FR-OWN-3 |
| US-17 | As a business owner, I want a dashboard of assessments done and in process so that I can monitor the business. | FR-DASH-2 |
| US-18 | As a reviewer, I want an AI draft of the assessment so that I save time (optional). | FR-AI-1, FR-AI-2 |

# 6. Traceability matrix (FR -> design -> test case)

The test column names the automated test file (in `backend/tests/`) or the browser test ID (in `frontend/e2e/`). Manual cases are in `test-results.md`.

| FR | Design reference | Endpoint / component | Test case |
|----|------------------|----------------------|-----------|
| FR-AUTH-1 | design.md 5, 8 | POST /auth/signup | auth.test.js, hardening.test.js (DEF-04, DEF-09), TC-E2E-CUST-01 |
| FR-AUTH-2 | design.md 5 | POST /auth/login | auth.test.js, all E2E logins |
| FR-AUTH-3 | design.md 5 | GET /auth/me | auth.test.js |
| FR-AUTH-4 | design.md 5, 8 | auth middleware | auth.test.js, TC-SEC-01, TC-SEC-02 |
| FR-ROLE-1 | design.md 3, 7 | role guards, route guards | TC-E2E-REV-01, TC-E2E-OWN-01 |
| FR-ROLE-2 | design.md 5, 8 | role middleware | auth.test.js, TC-SEC-07, hardening.test.js |
| FR-ROLE-3 | design.md 5 | GET /applications/:id | applications.test.js, report.test.js, TC-SEC-06 |
| FR-ROLE-4 | design.md 4 | GET /applications, queue | applications.test.js |
| FR-CUST-1 | design.md 5 | POST /applications | applications.test.js, TC-E2E-CUST-01 |
| FR-CUST-2 | design.md 3 | profile_json, profileRules.js | applications.test.js, TC-SEC-11 |
| FR-CUST-3 | design.md 4, 5 | PATCH /applications/:id | applications.test.js |
| FR-CUST-4 | design.md 5 | POST /applications/:id/payment | applications.test.js, TC-SEC-05 |
| FR-CUST-5 | design.md 5, 8 | POST /applications/:id/documents | applications.test.js, hardening.test.js (DEF-08), TC-E2E-CUST-01 |
| FR-CUST-6 | design.md 5 | DELETE /documents/:docId | applications.test.js |
| FR-CUST-7 | design.md 4, 5 | POST /applications/:id/submit | applications.test.js, TC-E2E-CUST-01 |
| FR-CUST-8 | design.md 5 | GET /applications, GET /applications/:id | applications.test.js, TC-E2E-CUST-01 |
| FR-CUST-9 | design.md 5 | GET /documents/:docId/download | applications.test.js |
| FR-REV-1 | design.md 5 | GET /reviewer/queue | reviewer.test.js, TC-E2E-REV-01 |
| FR-REV-2 | design.md 4, 5 | POST /applications/:id/claim | reviewer.test.js, TC-E2E-REV-02, TC-E2E-REV-04 |
| FR-REV-3 | design.md 5 | GET /applications/:id/review | reviewer.test.js, TC-E2E-REV-02 |
| FR-REV-4 | design.md 5 | PUT /applications/:id/assessment | reviewer.test.js, TC-E2E-REV-02 |
| FR-REV-5 | design.md 4, 5 | POST /applications/:id/reject | reviewer.test.js, TC-E2E-REV-03 |
| FR-REV-6 | design.md 4, 5 | POST /applications/:id/report/release | report.test.js, reviewer.test.js, TC-E2E-REV-02 |
| FR-OWN-1 | design.md 3, 5 | GET /score-config, PUT /score-config/criteria | TC-OWN-02, TC-OWN-03, TC-OWN-04 |
| FR-OWN-2 | design.md 3, 5 | POST and PATCH /score-config/pathways | TC-OWN-05, TC-OWN-06, TC-OWN-07 |
| FR-OWN-3 | design.md 6 | services/scoreConfigRules.js | TC-OWN-04 |
| FR-OWN-4 | design.md 6 | scoring service, report builder | TC-OWN-08, TC-OWN-09 |
| FR-OWN-5 | design.md 5, 8 | role guard (business_owner) | TC-OWN-01 |
| FR-SCORE-1 | design.md 6 | backend/src/services/scoring.js | report.test.js |
| FR-SCORE-2 | design.md 6 | rankDestinations() | report.test.js (DEF-03) |
| FR-SCORE-3 | design.md 6 | rankDestinations() | report.test.js |
| FR-SCORE-4 | design.md 3, 6 | score_criteria.active, pathways.active | score-config.test.js, TC-E2E-OWN-03 |
| FR-SCORE-5 | design.md 6 | scoring.js | report.test.js (DEF-03) |
| FR-DASH-1 | design.md 5 | GET /dashboard | dashboard.test.js, TC-E2E-OWN-01 |
| FR-DASH-2 | design.md 4, 5 | GET /dashboard (owner) | dashboard.test.js, TC-E2E-OWN-01 |
| FR-DASH-3 | design.md 5 | GET /dashboard, GET /reviewer/queue | dashboard.test.js, reviewer.test.js |
| FR-DASH-4 | design.md 5 | GET /dashboard (customer) | dashboard.test.js |
| FR-RPT-1 | design.md 5 | profileRules.js, review checks | reviewer.test.js, applications.test.js |
| FR-RPT-2 | design.md 5 | POST /applications/:id/report/generate | report.test.js |
| FR-RPT-3 | design.md 5 | GET /applications/:id/report | report.test.js, TC-E2E-CUST-01 (release gate) |
| FR-RPT-4 | design.md 3 | reports.approved_by, released_at | report.test.js |
| FR-AI-1 | design.md 9 | AI draft agent (optional) | ai-draft.test.js, TC-E2E-AI-01 |
| FR-AI-2 | design.md 9 | release gate | ai-draft.test.js (customer never sees the draft, no score, no release) |
