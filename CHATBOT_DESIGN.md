# BIEAP Independent AI Chatbot + Chatboard — Design

**Status:** Design only — no chatbot code built yet.
**Scope:** Full compliance with `chatbot.docx` (Option B: including ticket numbers, status and escalation), independent of Mana Mitra / DigiLocker, with validate-then-answer and management analytics.

---

## 1. Principles

1. **Independent BIE assistant** — BIE-branded, no redirects to any other chatbot or portal.
2. **Validate, do not blanket-refuse** — answer general rules from approved documents; answer personal status only after identity validation and an approved BIE data source; raise a ticket when either is missing.
3. **Cite or ticket, never guess** — every general answer names its source document, section and date; every failed validation or missing answer becomes a reference-numbered ticket.
4. **Anonymous for general questions** — no identity or PII collected for rule/procedure queries.
5. **Zero paid AI tokens in v1** — citation-based retrieval in plain JavaScript; no LLM hallucination risk.
6. **One backend, multiple channels** — web widget on `bie.ap.gov.in` now; BIE-owned WhatsApp Business number later.

---

## 2. Scope: all `chatbot.docx` features

Welcome: **"Welcome to BIEAP Virtual Assistant — How can I help you today?"**
Category chips: **Student Services · Examination & Results · Admissions · College Services · Certificates & DigiLocker · General BIEAP Information**

| Doc section / bullet | Delivery | Status |
|---|---|---|
| **Student Helpdesk** — Exam timetable | Approved exam circular | Approved content |
| Hall ticket information | Procedure from circular; personal hall ticket after validation | Guidance + validated |
| Results and marks memos | Publication dates/how-to; personal memo after validation | Guidance + validated |
| Recounting / re-verification | Approved procedure, deadline, fee | Approved content |
| Migration / transfer certificates | Approved procedure and timelines | Approved content |
| DigiLocker certificates | Approved procedure | Approved content |
| **Admissions Helpdesk** — Admission procedure | Approved admission notification | Approved content |
| College information | Approved college list / report | Approved content |
| MPC, BiPC, CEC, HEC groups | Approved group/subject matrix | Approved content |
| Admission eligibility | Approved eligibility rules | Approved content |
| Student registration issues | Official guidance; ticket if unresolved | Approved content + ticket |
| UDISE confirmation guidance | Approved UDISE instructions | Approved content |
| **College Login Support** — Login problems | Guidance only — never passwords/OTP | Guidance + ticket |
| Student details correction | Approved correction procedure | Approved content |
| New college application | Approved checklist/process | Approved content |
| Marks entry | Approved manual/guidance | Approved content |
| Attendance queries | Approved attendance rules | Approved content |
| Technical complaint registration | Ticket with reference number | Ticket |
| **Examination Services** — Notifications | Approved notices | Approved content |
| Practical exam information | Approved practical circulars | Approved content |
| Question paper instructions | General instructions from circulars only; **no question-paper content** | Limited |
| Centre information | Published centre lists | Approved content |
| Result processing queries | Official status/timeline | Approved content |
| **AI Student Assistance** — Attendance guidance | Approved attendance policy | Approved content |
| Academic support | Approved study guidance only | Approved content |
| Scholarships / entitlements | Approved scheme documents | Approved content |
| At-risk student guidance | Approved guidance; no individual prediction | Limited |
| **Technical Support** — Register complaint | `tickets` table, `BIE-YYYY-nnnn` | Ticket |
| Generate ticket number | Automatic on complaint / failed validation | Ticket |
| Check complaint status | Lookup by reference number | Ticket |
| Escalate unresolved | Escalation ladder + BIE focal point | Ticket |

---

## 3. Identity and validation

### 3.1 General questions (anonymous)
No login, no PII. Optional unverified role chip (Student / Parent / Principal / Lecturer / College Staff) for routing and reporting. Answer only from approved documents with citation.

### 3.2 Personal status questions (validated)
Personal records (hall ticket, marks memo, certificate/fee status) are released only after **both**:
- an **approved BIE data source** (official API/export, or sanctioned consultant read-only worker), and
- **requester validation**.

**Validation ladder (ranked):**

| Tier | Mechanism | What we hold |
|---|---|---|
| **1 — Best** | BIE API verifies hall ticket ↔ registered mobile and sends OTP via BIE's own SMS gateway; returns verified token | No mobile DB, no OTP |
| **2 — Good** | Approved consultant read-only worker checks registered mobile / DOB against BIE's official record; our **BIE-owned WhatsApp Business number** sends a 6-digit OTP template to that registered number | Hashed OTP only, short TTL |
| **3 — Interim POC** | Hall ticket + DOB / registration ID checked against approved BIE exports; **no public personal answers** yet | Verification outcome only |

**WhatsApp OTP flow (Tier 2):**
1. User enters hall ticket (+ DOB / registration ID as BIE approves).
2. Backend checks BIE's official record via the approved worker/API for a match and registered mobile.
3. BIE-owned WhatsApp Business number sends a 6-digit code as an approved Meta template to **that registered number**.
4. User replies with code; backend compares against a **hashed, 5-minute, single-use** code, max 3 attempts.
5. On success: short-lived verification token → fetch record from approved BIE data → answer with source and fetch timestamp.
6. OTP and mobile never stored in plain text or logs; only outcome logged.

**Note:** WhatsApp Business API has no built-in OTP product; this is a standard template + hash + expiry implementation. It cannot run on a personal number or Mana Mitra's number, and user opt-in + Meta template approval + BIE privacy notice are required.

---

## 4. Ticket workflow (Option B)

**Table `tickets`:** `ref_no, created_at, channel, category, college, district, description, owner, status, escalation_level, sla_due, resolution, closed_at`

- **Reference format:** `BIE-YYYY-nnnn`
- **Categories:** the 6 `chatbot.docx` sections
- **Lifecycle:** `OPEN → ASSIGNED → IN_PROGRESS → ESCALATED → RESOLVED → CLOSED`
- **Escalation ladder:** chat/PMU desk → team lead → BIE focal point → Commissioner's office
- **Case file:** cause, owner, age, next action, SLA target
- **Triggers:** technical complaint, personal validation failure, missing approved data, or user "raise ticket"
- **Status check:** by reference number in chat; weekly exception note for management

---

## 5. Knowledge base and content governance

**Table `knowledge_docs`:** `id, category, language, question_variants, answer, source_doc, source_url, section, doc_date, expiry_date, owner, status, created_at`

- Only **officer-approved** documents enter the allowlist — not a bulk website crawl
- Curated set: admission notification, eligibility/group matrix, fee circulars, exam timetables/notifications, certificate/DigiLocker procedures, college manuals, scholarship guidance
- English + Telugu; each document has an owner, version/date, and expiry
- Original file preserved in Storage; change log; expired documents automatically excluded from retrieval
- When a new academic-year circular arrives, the officer approves it and expires the old one

---

## 6. Answer engine and validation gate

```
Question → intake & rate limit → intent routing (6 categories)
       → general: approved KB retrieval + confidence score
       → personal: validation gate + approved BIE data lookup
       → complaint / failed validation: ticket service
       → ANSWER (with citation) | TICKET | NOT_KNOWN
       → chat_log + audit_log
```

**Hard never-answer list:** passwords/OTP requests, individual marks/certificates without validation, unapproved fee/date/eligibility rules, pass/fail or award decisions, question-paper or exam-security content, legal/RTI judgments.

**Sign-off gate before public launch:**
- 50-question BIE test set: 35 answerable + 15 must-refuse
- **100% compliance on must-refuse**, ≥95% correct source on answerable
- BIE officer written sign-off; re-test on every content change; weekly review of logs and ratings

---

## 7. Chatboard (management dashboard)

Counters grouped by the 6 official categories:

| Metric | Meaning |
|---|---|
| Total queries | All incoming messages |
| Answered | Cited document answer **or** validated personal-data answer |
| Not known | No approved content/data available |
| Ticketed | Complaint or failed validation with reference number |
| Refusal / unknown rate | % not answered |
| Top unknown questions | Ranked content-gap list for BIE approval |
| Category mix / daily trend | Seasonal spikes (exam, fee, admission windows) |
| Document coverage / expiry alerts | Which approved docs are stale or missing |

The Chatboard converts every gap into a numbered approval request — the commercial path to content curation, translation, API integration, WhatsApp channel, device monitoring and support SLA.

---

## 8. Architecture and data model

```
bie.ap.gov.in (one widget snippet)        BIE WhatsApp Business (optional)
              │                                      │
              └──────────► Chatbot backend ◄─────────┘
                           (Cloudflare Worker / FastAPI)
                             ├─ approved KB retrieval
                             ├─ validation + OTP service
                             ├─ ticket service
                             ├─ consultant read-only worker (Secrets)
                             └─ Chatboard queries
                                      │
                          Supabase: knowledge_docs, chat_log,
                          tickets, verified_sessions, official_cache,
                          audit_log
```

- **No new domain** — reuse `bie_pmu.html` / `bie-pmu-api.niadat.com`
- **CORS restricted** to `bie.ap.gov.in`; token auth, not third-party cookies
- **Consultant credentials** in GitHub Secrets / encrypted store only, server-side, read-only, rotatable — never in HTML or logs
- **Webhook** on Cloudflare Worker for WhatsApp; GitHub Pages is static and cannot host webhooks
- **Future swap:** replace consultant-login worker with official BIE read-only APIs without changing the chatbot

---

## 9. Privacy, security, operations

- Anonymous general chat; no PII collection unless explicitly approved for ticket/validation
- DPDP notice, consent, retention and deletion policy for `chat_log` and `tickets`
- Rate limiting, moderation (abusive, off-topic, exam-security), no training on student chats
- Named BIE content owner and weekly review cadence; support runbook, audit trail, rollback = remove widget snippet
- No BIE employee personal credentials; no scraping; no captcha bypass

---

## 10. Staged rollout

| Stage | Deliverable | Needs |
|---|---|---|
| **1. Private POC** | Chat panel, `knowledge_docs`/`chat_log`/`tickets`, citation engine, validation stub, Chatboard, 50-question harness, sample Q&As marked `UNVERIFIED` | ₹0, ~1–2 days |
| **2. BIE staging widget** | One snippet on a BIE staging page; officer tests 50-question set | BIE web approval |
| **3. Data + validation** | Consultant read-only worker or official API; OTP verification (Tier 1/2) | Written approval, captcha/IP sanction, registered-mobile check |
| **4. WhatsApp channel** | BIE-owned Business number + Cloud API webhook + templates | Meta verification, BIE number, privacy notice |
| **5. Ongoing support** | Content refresh, Telugu, SLA, monthly Chatboard review | Engagement/MOU |

---

## 11. What we need from BIE

1. Written approval + named coordinator and content owner
2. Approved curated document list (or zip) with dates and expiry
3. 50-question sign-off set reviewed by the officer
4. Approval for consultant read-only automated access (or official API/export)
5. Registered-mobile / verification rule for personal data
6. Widget permission on a BIE staging page; optional Business WhatsApp number
7. Privacy/retention policy and security review

---

## 12. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Wrong exam/certificate advice | Approved allowlist, citation, 50-question sign-off, expiry dates |
| Student PII exposure | Anonymous general chat; validation + approved data for personal answers; no raw OTP/mobile storage |
| Stale rules | Document expiry, owner, weekly review, re-test on change |
| Thin engagement (Khanmigo lesson) | Embed on BIE website, proactive deadline/status prompts, category chips |
| Over-reliance on credentials | Move from consultant worker to official APIs once approved |
| Chatboard inflated by sample content | All POC content clearly marked `UNVERIFIED` until officer sign-off |
