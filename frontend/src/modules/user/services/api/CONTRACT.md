# Patient App API Contract

This is the API the patient app calls. Today it is served by the in-browser mock
(`mock/server.js`). A real backend must implement the same endpoints so the app can
switch to it by setting:

```
VITE_API_ADAPTER=http
VITE_API_BASE_URL=https://api.example.com
```

## Conventions

- JSON request and response bodies.
- Authenticated endpoints need `Authorization: Bearer <token>`. The token comes from login/register.
- Errors use the HTTP status plus a body of `{ "code": string, "message": string, "field": string | null }`.
  `message` is shown to the user, so it must be safe and plain-language. `field` names the form field at fault.
- The server owns prices, fees, IDs, statuses and timestamps. It never trusts these from the client.
- Requests that create something accept an optional `idempotencyKey`. Repeating the same key returns
  the first result instead of creating a duplicate.
- Every user-scoped endpoint returns **only the caller's own data**.
- Status values are listed in `src/modules/user/constants/statuses.js`.

| Status | `code` | Meaning |
|---|---|---|
| 401 | `unauthorized`, `invalid_credentials` | Missing/expired token, or wrong login details |
| 404 | `not_found` | No such record for this user |
| 409 | `email_taken`, `phone_taken`, `slot_taken` | Conflicts |
| 422 | `validation_error` | A field is invalid (`field` says which) |
| 503 | `simulated_failure` | Mock only: simulated outage |

## Auth

| Method | Path | Auth | Request | Response |
|---|---|---|---|---|
| POST | `/auth/register` | No | `{ name, email, phone, password }` | `{ token, user }` |
| POST | `/auth/login` | No | `{ identifier (email or mobile), password }` | `{ token, user }` |
| POST | `/auth/logout` | Optional | — | `null` |
| GET | `/auth/me` | Yes | — | `{ user }` |

`user` = `{ id, name, email, phone, isDemo, createdAt }`.

Server rules for register: name 2–80 letters/spaces/`.'-`; Indian mobile `^[6-9]\d{9}$`; valid email;
password 8+ chars with a letter and a number; email and mobile unique.

## Profile and family

| Method | Path | Auth | Response |
|---|---|---|---|
| GET | `/me/profile` | Yes | `{ id, name, email, phone, avatar, address, abhaNumber, vitals, insurance, emergencyContacts[], isSampleData }` |
| GET | `/me/family` | Yes | `[{ id, name, relation, age, gender, avatar? }]` — the first entry is the account holder (`relation: "Self"`) |

A new account has `address`, `abhaNumber`, `vitals` and `insurance` set to `null` and no emergency contacts.

## Doctors

| Method | Path | Auth | Response |
|---|---|---|---|
| GET | `/doctors/specialties` | No | `[{ id, label, icon }]` |
| GET | `/doctors` | No | `[Doctor]` |
| GET | `/doctors/:id` | No | `Doctor` |

`Doctor` = `{ id, name, qualifications, specialty, specialtyId, hospital, experienceYears, rating, reviewsCount, verified, avatar, nextSlot, slotDate, fee, originalFee, languages[], modes[] ("video"|"clinic"), availableToday, isSampleData }`.

## Appointments

| Method | Path | Auth | Request | Response |
|---|---|---|---|---|
| GET | `/appointments` | Yes | — | `[Appointment]`, newest first |
| POST | `/appointments` | Yes | `{ doctorId, memberId, date: "YYYY-MM-DD", time: "05:00 PM", mode, idempotencyKey? }` | `Appointment` |

Server rules: the doctor must offer `mode`; `memberId` must be one of the caller's family members; the date
must be today to 30 days ahead; the time must not be in the past. **Each doctor/date/time can hold only one
booking across all users** (409 `slot_taken`). The fee is taken from the doctor record.

`Appointment` = `{ id, doctorId, doctor: { id, name, specialty, hospital, avatar }, memberId, patient: { id, name, relation, age, gender }, mode, type, date, time, scheduledTime, status, fee, paymentStatus, createdAt }`.

`paymentStatus` is `null` until payments exist (Phase 3).

## Labs

| Method | Path | Auth | Request | Response |
|---|---|---|---|---|
| GET | `/labs/catalogue` | No | — | `{ package, tests[], categories[] }` |
| GET | `/lab-bookings` | Yes | — | `[LabBooking]`, newest first |
| POST | `/lab-bookings` | Yes | `{ packageId, memberId, dateSlot, mode: "home"\|"lab", address (required for home), idempotencyKey? }` | `LabBooking` |

`LabBooking` = `{ id, packageId, testTitle, memberId, patient, dateSlot, mode, address, status, price, paymentStatus, createdAt }`.

## Pharmacy and orders

| Method | Path | Auth | Request | Response |
|---|---|---|---|---|
| GET | `/pharmacy/products` | No | — | `[Product]` |
| GET | `/orders` | Yes | — | `[Order]`, newest first |
| GET | `/orders/:id` | Yes | — | `Order` (404 if not the caller's) |
| POST | `/orders` | Yes | `{ items: [{ productId, qty (1–20) }], address, idempotencyKey? }` | `Order` |

`Product` = `{ id, name, composition, pack, price, mrp, discountPercent, manufacturer, requiresRx, category, image, isSampleData }`.

`Order` = `{ id, placedAt, status, eta, items: [{ productId, name, pack, image, qty, price, mrp, requiresRx }], total, savings, address, memberId, paymentStatus }`.

Item prices are copied from the catalogue at order time.

## Planned in later phases

Profile/family editing, consents, OTP, records, payments, notifications, hospitals, emergency,
Seva and schemes. These will be added here as they are built.

---

## Phase 2 additions: identity, profile, family, settings

All paths below need a signed-in user (Bearer token) unless marked **public**. Errors use the same
`{ code, message, field }` shape; `429` answers may also carry `retryAfter` (seconds).

### Sign-up and sign-in
| Method | Path | Body → result |
|---|---|---|
| POST | `/auth/otp` **public** | `{ phone, purpose: 'login'\|'register'\|'reset' }` → `{ resendInSec: 30, expiresInSec: 300 }`. The **mock only** also returns `testCode` and `testCodeLabel`; a real backend must never return the code. A real backend should answer the same way whether or not the number has an account (the mock reports `no_account` to help testing). |
| POST | `/auth/register` **public** | `{ name, phone, otp, dob, gender?, email?, language?, password?, consents: { terms: true, healthData: true, notifications } }` → `{ token, user }`. `terms` and `healthData` must be `true`. |
| POST | `/auth/login-otp` **public** | `{ phone, otp }` → `{ token, user }` |
| POST | `/auth/login` **public** | `{ identifier, password }` → `{ token, user }` (`no_password` if the account only uses OTP) |
| POST | `/auth/reset-password` **public** | `{ phone, otp, newPassword }` → ends all sessions of that account |
| POST | `/auth/keepalive` | restarts the idle timer |

OTP rules: 6 digits, valid 5 minutes, one new code per 30 seconds, 5 wrong attempts lock the code.
Errors: `otp_invalid`, `otp_expired`, `otp_locked`, `otp_too_soon`, `no_account`, `phone_taken`, `email_taken`, `no_password`.
The demo account's phone always receives the fixed demo code (shown as "Demo OTP").

Sessions end after **30 minutes idle** or **7 days**. The first rejected call answers `401 session_expired`; later calls with the same token answer `401 unauthorized`. The app treats both as "signed out" and returns the user to the page they were on after logging in.

### Profile
| Method | Path | Notes |
|---|---|---|
| GET/PATCH | `/me/profile` | PATCH takes any of `name, email, dob, gender, bloodGroup, language, insurance {provider, policyNumber}\|null` → `{ user }`. Each change is written to the activity log (sensitive values masked). `GET` includes `address` = default saved address. |
| GET | `/me/profile/activity` | change history, newest first |
| POST | `/me/phone/otp`, `/me/phone/verify` | change mobile number: `{ phone }` then `{ phone, otp }` |
| GET/POST | `/me/addresses` | `{ label: Home\|Work\|Other, line, pincode (6 digits), isDefault? }`, max 10 |
| PATCH/DELETE | `/me/addresses/:id` | the first address is the default; deleting the default promotes another |
| GET/POST | `/me/emergency-contacts` | `{ name, relation, phone }`, max 5, no duplicate numbers; list order = call priority |
| PATCH/DELETE | `/me/emergency-contacts/:id` | PATCH also accepts `priority` (1 = first) |

### Family
| Method | Path | Notes |
|---|---|---|
| GET | `/me/family`, `/me/family/:id` | each member has `age` (from `dob`), `manageMode` (`self`\|`managed`), `declarationAt` for dependants |
| POST | `/me/family` | `{ name, relation: Child\|Parent\|Spouse\|Sibling\|Other, dob, gender?, manageMode?, declaration: true }` — `declaration_required` without it |
| PATCH/DELETE | `/me/family/:id` | cannot edit or remove the account holder here; only adults may use `manageMode: 'self'` |

Bookings, lab bookings and orders now carry `memberId` (required for orders). A member with `manageMode: 'self'` is **view only**: creating anything for them returns `403 view_only`.

### Consents, notifications, account
| Method | Path | Notes |
|---|---|---|
| GET | `/me/consents` | latest state per consent type with `granted`, `version`, `at` |
| PUT | `/me/consents/:type` | `{ granted }`; only `notifications` can be changed (`consent_required` otherwise) |
| GET/PUT | `/me/notification-preferences` | `{ prefs: { <category>: { inApp, push, sms, email } } }`, every category and channel required; offers default to off |
| GET | `/me/account` | `{ deletionRequestedAt }` |
| POST/DELETE | `/me/account/deletion` | request / cancel account deletion (nothing is deleted immediately) |
| GET | `/me/export` | all of the user's own data as JSON |

---

## Phase 3 — doctors, appointments, payments, notifications, consultations

All routes need a signed-in user except the doctor catalogue. Money is in whole rupees (INR).

### Doctors
| Method & path | Notes |
|---|---|
| `GET /doctors` | Each doctor has `verificationStatus` (`verified` only after the registration was checked), `registrationNumber`/`registrationCouncil` (nullable), `gender`, `city`, `lat`/`lng`, `languages`, `modes` (`video`/`audio`/`clinic`), `fee` (0 = free), `sponsored {programme, conditions, maxPerMonth}` or absent, `promoted` (paid placement), `schedule`, and `nextAvailable {date,time}`. |
| `GET /doctors/:id` | One doctor, same shape. 404 if unknown. |
| `GET /doctors/:id/availability?from=YYYY-MM-DD&days=7` | `[{date, slots:[{time, available}]}]`. Follows the doctor's hours, slot length and breaks. Booked or held slots are `available:false`; past slots are left out. |

### Appointments
| Method & path | Notes |
|---|---|
| `GET /appointments`, `GET /appointments/:id` | Only the signed-in user's. `bookingId` is `APT-XXXXXX`. `timeline` lists status changes. |
| `POST /appointments` | Body: `doctorId, memberId, mode, date, time, reason (3–300), symptoms[], teleConsent (required for video/audio), idempotencyKey`. A paid doctor gives `status: pending_payment` and `holdExpiresAt` (10 minutes); a sponsored doctor is `confirmed` at once. Errors: `slot_taken` 409, `consent_required` 422, `view_only` 403, `not_eligible` 422. The same `idempotencyKey` returns the same booking. |
| `GET /appointments/:id/cancel-preview` | `{canCancel, paid, percent, refundAmount, rule, hoursBefore}` from `REFUND_POLICY` in `constants/config.js`. |
| `POST /appointments/:id/cancel` | Body `{reason}` (required). Creates a refund record when paid and `percent > 0`; the payment becomes `refund_initiated`. 409 `not_cancellable`. |
| `POST /appointments/:id/reschedule` | Body `{date, time}` — another free slot of the same doctor. Status becomes `rescheduled`. |

### Payments (test mode — no card details are ever collected)
| Method & path | Notes |
|---|---|
| `GET /payments`, `GET /payments/:id` | `status`: `pending`, `success`, `failed`, `refund_initiated`, `refunded`. An item counts as paid only when `status === 'success'`. |
| `POST /payments` | Body `{purpose:'appointment', refId}` → a `pending` payment for the appointment's fee. 409 `hold_expired` if the hold ended or the slot was taken. |
| `POST /payments/:id/confirm` | Mock only: body `{outcome:'success'|'failure'|'pending'}`. A real provider confirms through its own webhook. `success` confirms the appointment and sends a notification; `pending` settles to success after about 5 seconds. |

### Notifications
`GET /notifications` (newest first; the mock also creates the 24 h and 1 h reminders here because it has no scheduler), `POST /notifications/:id/read`, `POST /notifications/read-all`. Categories follow the user's notification preferences (in-app switch).

### Consultations and prescriptions
| Method & path | Notes |
|---|---|
| `POST /consultations/:appointmentId/session` | Allowed only for the user's own confirmed video/audio appointment, from 10 minutes before the start until the end. Else 403 `outside_window` / `not_joinable`. Returns `{sessionId, appointmentId, mode, endsAt, recorded:false}`. |
| `POST /consultations/:appointmentId/end` | Body `{connected}`. Connected → appointment `completed` and a sample prescription is created; not connected → back to `confirmed`. |
| `GET /prescriptions?appointmentId=` | The user's prescriptions (sample data in the mock). |

The video provider itself is behind `services/consultations.js` (`createSession`, `join`, `leave`, `onStatusChange`); swap `provider` there for a real service.

## Phase 4 — records, labs, medicines, search

Payments now take `purpose`: `appointment`, `lab` or `order`. `POST /payments` body is `{purpose, refId}`; success settles the matching item (lab bookings and orders start progressing only after payment).

### Records and sharing
| Method & path | Notes |
|---|---|
| `GET /records?memberId=&category=&from=&to=&q=` | A merged list: uploads, consultation prescriptions and lab reports. `category`: `prescription`, `lab_report`, `other`. Only the signed-in user's own family members. |
| `POST /records` | `{memberId, category, kind?, title, date, file:{name,type,size,dataUrl?}}`. PDF/JPG/PNG up to 10 MB. Errors: `unsupported_file`, `file_too_large`, `view_only` 403, future date 422. The mock keeps a data URL only for files up to 1 MB. |
| `GET /records/:id`, `DELETE /records/:id` | Metadata and source. |
| `GET /records/:id/file?action=view|download` | The file (or structured content) and writes an access-log entry. |
| `GET /records/:id/access` | Who did what and when: `viewed`, `downloaded`, `shared`, `revoked`, `viewed_by_provider`. |
| `GET /shares`, `POST /shares`, `POST /shares/:id/revoke` | Consent-based sharing: `{providerId/appointmentId, recordIds[], purpose, expiry: '24h'|'7d'|'appointment_end'}`. `state`: `active`, `expired`, `revoked`. |
| `GET /shares/:id/provider-view` | What the provider would see. 403 `share_revoked` / `share_expired` once access has ended; logged as `viewed_by_provider`. |

### Labs
| Method & path | Notes |
|---|---|
| `GET /labs/catalogue` | `{provider (verificationStatus, branches), items[]}`; items are tests or packages with specimen, preparation, turnaround, price, `requiresRx`. |
| `GET /labs/serviceability?pincode=` | `{pincode, homeAvailable}`. |
| `GET /labs/slots?mode=home|centre&days=` | Day windows with `available`. |
| `POST /lab-bookings` | `{items:[{id}], memberId, mode, branchId|address+pincode, instructions?, date, window, prescriptionRecordId?, idempotencyKey}`. The total is computed on the server from the items. Errors: `slot_taken`, `area_not_serviceable`, `prescription_required`. |
| `GET /lab-bookings`, `GET /lab-bookings/:id` | Status enum: booked, collector_assigned (home only), sample_collected, received_at_lab, processing, quality_review, report_ready, cancelled. Collector is masked until assigned. `report_ready` creates a lab-report record. |
| `GET /lab-bookings/:id/cancel-preview`, `POST /lab-bookings/:id/cancel` | Refund by `LAB_REFUND_HOURS`. |

### Medicines
| Method & path | Notes |
|---|---|
| `GET /pharmacy/products` | Medicines with composition, strength, form, `substitutes`. No delivery-time claims. |
| `GET /pharmacy/pharmacies?productIds=a,b` | Per pharmacy: stock and price per line, `canFulfil`, `delivery`, `pickup`, distance, verification. |
| `POST /orders` | `{items, pharmacyId, fulfilment, address?, memberId, prescriptionRecordId?, idempotencyKey}`. 422 `prescription_required` if an Rx item has no valid prescription for that member (D8). Out-of-stock lines are refused. |
| `GET /orders`, `GET /orders/:id` | Status includes `awaiting_prescription_review`, `prescription_rejected` (with `rejection.reason` and `nextSteps`), `return_requested`, `refunded`. |
| `POST /orders/:id/proposal` | `{decision:'approve'|'decline'}` for a pharmacy substitution. |
| `POST /orders/:id/cancel` | `{reason}`; only before dispatch. 409 `not_cancellable`. |
| `POST /orders/:id/return` | `{reason}`; delivered orders within `RETURN_WINDOW_DAYS`. |
| `GET /orders/:id/invoice` | Items, discount, GST included, delivery, total and payment reference. 409 `not_paid` until paid. |

Demo hooks (mock only): an uploaded prescription whose title or file name contains "reject" is rejected by the demo pharmacist; an order containing `med_02` gets a substitution proposal; every `DEMO_STEP_SECONDS` (20 s) a paid lab booking or order advances one status.

## Phase 5 — hospitals, emergency, Seva, schemes, ABHA, content

The emergency numbers (112, 108, 102), partners, first-aid text, scheme information and official links live in `constants/civic.js`, not behind the API. The emergency screen therefore works when every request fails. Official links there are NOT yet confirmed by the product owner (`linksConfirmed: false`).

### Hospitals (public)
| Method & path | Notes |
|---|---|
| `GET /hospitals?q=&specialty=&service=&type=&emergency=1&lat=&lng=` | `service`: `opd`, `emergency`, `imaging`, `inpatient`. `type`: `government`, `private`. Sorted by `distanceKm`; `distanceFromYou` is true only when `lat`/`lng` were sent (otherwise distance is from a sample centre). Each hospital has `verificationStatus`, `lastVerified` (null when never checked) and `empanelments[{scheme, verified, source, verifiedOn}]`. A scheme badge may only be shown when `verified` is true and `source` and `verifiedOn` are set. |
| `GET /hospitals/:id` | One hospital. 404 if unknown. |
| `POST /hospitals/:id/report` | `{note (5–300)}` — "Report outdated information". |

### Seva Healthcare
| Method & path | Notes |
|---|---|
| `GET /seva/programmes` | `availability`: `available`, `limited` (with `quotaLeft`), `coming_soon`, `closed`. A programme whose quota reaches 0 becomes `closed`. `fields` and `documents` are the programme's own required inputs. |
| `POST /seva/cases` | `{programId, memberId, fields:{}, documents:[{id,name,size}]}`. Only the programme's own fields and documents are accepted. 409 `not_available` for coming-soon or closed programmes, 422 for a missing required field or document. Status starts at `received`. |
| `GET /seva/cases`, `GET /seva/cases/:id` | Statuses use `SEVA_CASE_STATUS`. A `decision` ({outcome, reason}) appears on approval or decline. |
| `POST /seva/cases/:id/documents` | `{documents:[{id,name,size}]}` for documents the case asked for (`documentsRequested`); then back to `under_review`. |
| `POST /seva/cases/:id/reconsider` | `{reason}`, once, only for a declined case. |

Demo hooks (mock only): text containing "unclear" asks for the first document again; text containing "decline" is declined; a case advances one step every `DEMO_STEP_SECONDS`. Every status change creates a `seva` notification.

### Emergency
| Method & path | Notes |
|---|---|
| `POST /emergency/alerts` | `{contactIds[], location:{text,lat,lng}}` → `{message, deliveries:[{contactId,name,status:'sent'|'failed',note}]}`. The message holds name, location, time and callback number only, no health information. The mock does not send anything. |
| `GET /emergency/alerts` | History of alerts the user sent. |
| `GET /emergency/partners` | Config partners. |
| `POST /emergency/requests` | `{partnerId, location, callback, notes?}`. Only a partner with `liveDispatch: true`; others give 409 `not_dispatchable`. The request starts at `sent`. |
| `GET /emergency/requests`, `GET /emergency/requests/:id` | Status moves past `sent` only when the partner confirms (mock partners with `mockConfirms`). |
| `POST /emergency/requests/:id/close` | The user closes their own request. |

### Content
`GET /content` (public): banners and announcements `{id, kind, title, body, image, link, startsAt, endsAt, priority}`; only items inside their date window are returned, highest priority first.

### ABHA
`PATCH /me` accepts `abhaNumber`: a 14-digit ABHA number (stored as `XX-XXXX-XXXX-XXXX`) or an address `name@abdm` / `name@sbx`; empty clears it. It is shown as "Entered by you – not verified". There is no ABDM link, and no QR is generated.
