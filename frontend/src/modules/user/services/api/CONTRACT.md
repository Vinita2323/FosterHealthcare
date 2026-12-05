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
