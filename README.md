# AOT student portal

Responsive student-services site and portal preview built with native HTML, CSS, and JavaScript. No framework, TypeScript, package installation, or build step is required at runtime.

## Run locally

Use Node.js 18+ and run `npm start`, then visit the local URL printed by the server. For development without Node, serve this directory with any static HTTP server.

Set `AOT_WHATSAPP_NUMBER` in the page as `window.AOT_WHATSAPP_NUMBER = '234...'` before `src/app.js` to enable direct WhatsApp links. Without a configured number, the page copies the prepared message where browser permissions allow it.

The site includes the public services, package estimator, demo admission tracking, student dashboard and application form, admin preview, responsive navigation, login/register preview, and contact-to-WhatsApp interactions. No backend or live integrations are connected. Demo rows and progression are illustrative, admin changes and file selection remain local, and admission chance is intentionally not calculated without verified institution requirements and a validated method.

Run `npm test` for lightweight renderer and static-runtime checks.

## Student portal demo (frontend only)

Everything under `src/store.js`, `src/admission-view.js`, `src/dashboard-view.js`,
`src/picker-view.js` and `src/data.js` is a frontend demo. There is no backend, no
database, no real authentication, no email/SMS one-time code and no payment provider.
The public landing page in `src/vanilla-view.js` is unchanged.

### Demo sign-in

- Email: `demo.student@aot.test`
- Password: `demo-pass-2026`

The pair is printed on the sign-in card in the UI and exists only to demonstrate the
screen. It protects nothing and is not stored anywhere. Use the "Demo sign in" button in
the portal header to reach it. Any other combination is rejected on purpose.

### What the demo covers

- **Research consultation**: search the sample catalogue, shortlist up to 5 institutions
  and up to 10 courses per institution, then "request advisor review" (recorded in the tab
  only, nothing is sent). Course requirements are labelled illustrative, not verified.
- **Admission processing** (`Start application` in the dashboard, 5 steps): account and
  contact details, profile image preview, institutions and courses, selectable services
  with demo fees, review and mock checkout with a demo reference number.
- **Student dashboard**: application status, five-stage progress (submitted, screening,
  admission letter, campus clearance, enrolled), shortlist, selected services with fees,
  demo receipt and a simulation button for the next advisor update.
- **Admin preview**: the existing staff table with a stage selector. Changes are never saved.
  Face ID or face recognition for admins is future scope and is not implemented here.

### Data handling

- All portal state lives in memory for the current tab. Nothing is written to
  `localStorage`, `sessionStorage`, cookies or a server, so a refresh clears the demo.
- No JAMB password or JAMB portal credential is collected, stored or transmitted. The only
  password field is the demo account password, which is held in memory for the tab and
  cleared on unload.
- Fee amounts, institution names, courses and requirements are fictional samples.

### Before this becomes real (backend work)

1. Passwords handled by a real identity provider: Argon2id or bcrypt hashing server-side,
   short-lived sessions in HttpOnly cookies, and passkeys/WebAuthn as the default second
   factor for students and admins.
2. JAMB checks done by a server-side integration that accepts a verification token or
   one-time code and never asks the student for their JAMB password. Anything else is a
   credential-harvesting risk.
3. Payments through a licensed provider (Paystack/Flutterwave), with amounts set
   server-side, webhook-verified status, and a proper receipt record.
4. Uploads through signed object storage URLs with file type and size checks, not data URLs.
5. Advisor and admin actions logged server-side with role checks before any status change.
6. Admin biometrics (Face ID as device unlock first, then a scoped session) only after the
   auth provider is in place.

### Tests

`npm test` runs `node --test` over `test/`. Coverage includes the 5-institution and
10-course caps, wizard gating, fee totals, mock checkout, dashboard progress, the absence of
JAMB password fields and the absence of browser storage writes.
