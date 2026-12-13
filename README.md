# Node Authentication

A full-stack email/password authentication example:

- **Backend** — Node.js, Express 5, MongoDB (Mongoose), JWT access + refresh tokens, email OTP verification via Nodemailer.
- **Frontend** (`client/`) — React 18 + TypeScript, Vite, React Router, unit-tested with Jest and React Testing Library.

```
node-authentication/
├── server.js                  # API entry point
├── src/
│   ├── app.js                 # Express app, mounts /api/auth
│   ├── config/                # env + MongoDB connection
│   ├── controller/            # auth.controller.js (all route handlers)
│   ├── models/                # user, otp, session
│   ├── routes/auth.route.js   # route table
│   ├── services/              # email.service.js (SMTP)
│   └── templates/             # OTP email template
└── client/                    # React + TypeScript frontend
    ├── src/
    │   ├── api/               # fetch wrapper, typed API functions
    │   ├── context/           # AuthContext (session state)
    │   ├── components/        # layout, form field, alerts, route guards
    │   ├── pages/             # Login, Register, VerifyEmail, Dashboard, 404
    │   ├── utils/             # validation, JWT decoding
    │   └── __tests__/         # Jest unit tests
    ├── jest.config.cjs
    └── vite.config.ts
```

## How authentication works

```
Register ──► OTP emailed ──► Verify email ──► Login ──► Dashboard
                                                │
                     access token (15 min, in memory)  +  refresh token (7 days, httpOnly cookie)
```

1. **Register** creates an unverified user and emails a 6-digit OTP.
2. **Verify email** checks the OTP and marks the user verified.
3. **Login** (verified users only) returns a short-lived **access token** in the JSON body and sets a long-lived **refresh token** as an `httpOnly`, `secure`, `SameSite=strict` cookie. A session row stores a hash of the refresh token.
4. **/me** reads the user with `Authorization: Bearer <accessToken>`.
5. **/refresh-token** exchanges the cookie for a new access token and rotates the refresh token.
6. **/logout** revokes the current session; **/logout-all** revokes every session for the user.

The frontend keeps the access token only in React state (never `localStorage`). On page load it calls `/refresh-token` to restore the session, and if `/me` returns 401 it refreshes once and retries.

## API reference

Base URL: `http://localhost:3000/api/auth`

| Method | Path             | Body / auth                           | Success                                         | Common errors                                             |
| ------ | ---------------- | ------------------------------------- | ----------------------------------------------- | --------------------------------------------------------- |
| POST   | `/register`      | `{ username, email, password }`       | `201 { message, user }`                         | `409` username or email exists                            |
| POST   | `/verify-email`  | `{ email, otp }`                      | `200 { message, user }`                         | `400` missing fields, `401` OTP not found                 |
| POST   | `/login`         | `{ email, password }`                 | `200 { message, user, accessToken }` + cookie   | `401` invalid credentials / email not verified            |
| GET    | `/me`            | `Authorization: Bearer <accessToken>` | `200 { message, user }`                         | `401` missing/invalid/expired token, `404` user not found |
| GET    | `/refresh-token` | `refreshToken` cookie                 | `200 { message, accessToken }` + rotated cookie | `401` no cookie, `400` invalid/revoked                    |
| GET    | `/logout`        | `refreshToken` cookie                 | `200 { message }`                               | `400` no cookie / invalid                                 |
| GET    | `/logout-all`    | `refreshToken` cookie                 | `200 { message }`                               | `400` no cookie                                           |

## Getting started

### Prerequisites

- Node.js 18+ (tested with Node 22)
- A MongoDB Atlas cluster (the connection string is built in `src/config/env.js`)
- An SMTP mailbox for sending OTP emails (configured for Hostinger in `src/services/email.service.js`)

### 1. Backend

```bash
cp .env.example .env      # then fill in the values
npm install
npm run dev               # http://localhost:3000
```

| Variable                 | Description                                   |
| ------------------------ | --------------------------------------------- |
| `PORT`                   | API port (default `3000`)                     |
| `DB_USER`, `DB_PASSWORD` | MongoDB Atlas credentials                     |
| `JWT_SECRET`             | Secret used to sign access and refresh tokens |
| `SMTP_USER`, `SMTP_PASS` | SMTP login used to send OTP emails            |

### 2. Frontend

```bash
cd client
npm install
npm run dev               # http://localhost:5173
```

The Vite dev server proxies `/api` to `http://localhost:3000`, so the browser sees one origin and the `SameSite=strict` refresh cookie works without any CORS setup. To point at a different API during development:

```bash
VITE_API_PROXY_TARGET=http://localhost:4000 npm run dev
```

| Script                  | What it does                                          |
| ----------------------- | ----------------------------------------------------- |
| `npm run dev`           | Start the Vite dev server                             |
| `npm run build`         | Type-check and build to `client/dist`                 |
| `npm run preview`       | Serve the production build locally                    |
| `npm run typecheck`     | Run `tsc --noEmit`                                    |
| `npm test`              | Run the Jest test suite                               |
| `npm run test:watch`    | Re-run tests on change                                |
| `npm run test:coverage` | Run tests with a coverage report in `client/coverage` |

### Production

Serve `client/dist` from the same origin as the API (for example with `express.static` in `src/app.js`, or behind a reverse proxy that routes `/api` to Node). If the frontend is hosted on a different domain you will need CORS with `credentials: true` and a `SameSite=None` cookie.

## Frontend pages

| Route                  | Access          | Description                                                                     |
| ---------------------- | --------------- | ------------------------------------------------------------------------------- |
| `/register`            | Signed-out only | Username, email, password + confirmation; redirects to verification             |
| `/verify-email?email=` | Anyone          | Email (pre-filled) + 6-digit OTP; redirects to login                            |
| `/login`               | Signed-out only | Email + password; links to verification if the email is unverified              |
| `/dashboard`           | Signed-in only  | Profile, access-token expiry, reload profile, sign out, sign out of all devices |

Client-side validation: usernames are 3–30 letters/numbers/underscores, and new passwords need at least 8 characters with a letter and a number (login only checks that a password was entered, so older accounts still work).

## Tests

The Jest suite lives in `client/src/__tests__/` and runs in a jsdom environment via `ts-jest`. It currently has **10 suites and 61 tests, all passing**, with about **95% statement coverage** (92% of branches); `tsc --noEmit` reports no type errors.

| File                       | Covers                                                                                                      |
| -------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `http.test.ts`             | fetch wrapper: cookies, Bearer header, JSON body, backend error messages, non-JSON errors, network failures |
| `authApi.test.ts`          | every API function hits the right path and method                                                           |
| `validation.test.ts`       | field and form validators                                                                                   |
| `jwt.test.ts`              | JWT payload decoding and expiry                                                                             |
| `AuthContext.test.tsx`     | session restore, login, logout (even when the API fails), logout-all, automatic refresh after a 401         |
| `LoginPage.test.tsx`       | validation, redirect after login, return to requested page, server errors, unverified-email link            |
| `RegisterPage.test.tsx`    | validation, password mismatch, hand-off to verification, 409 conflict                                       |
| `VerifyEmailPage.test.tsx` | email pre-fill, digit-only OTP input, success redirect, wrong code                                          |
| `RouteGuards.test.tsx`     | loading state, redirects for protected and public-only routes                                               |
| `DashboardPage.test.tsx`   | profile display, reload profile, sign out, sign out everywhere                                              |

```bash
cd client
npm test
```
