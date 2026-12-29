# Mamapickup

A prototype of a safe child pickup handover flow, designed from a parent's point of view.

Live demo: [mamapickup.vercel.app](https://mamapickup.vercel.app)

**Prototype only. All data is sample data. There are no real drivers, no real children, and no real verification.**

## Demo

A short walkthrough with two screens, the parent screen and the driver's phone: the driver advances the trip, a wrong code is rejected, the driver scans the parent's QR code, the server confirms the handover, and the parent screen updates live.

The demo shows the parent screen and the driver's phone: the driver enters a wrong code, then scans the parent's QR code, and the server confirms the handover.

https://github.com/user-attachments/assets/96fa6e8e-0a10-4c43-ad16-a6c14e351592

## Why I built it

As a mother, there are days when I have to trust someone else to bring my child home, and I wanted to explore what would make that feel safe. The idea is a pickup service with women partners, where handing the child over is a core feature, not an add-on.

## What the prototype shows

- Partner  onboarding: a driver applies on/apply with sample data, and an admin approves or rejects on/admin. The server grants the driver role

<img width="673" height="839" alt="Partner application form" src="https://github.com/user-attachments/assets/9aba2bde-5edd-4d47-bd96-fdfe31151239" />

<img width="668" height="756" alt="Admin review card" src="https://github.com/user-attachments/assets/fe9fb202-c571-4ffa-849c-dc0b5104976b" />

- Sign-in with Google
- A partner application page at `/apply`, where a signed-in user submits their name, phone, vehicle type, and plate. One application per account is stored in the `applications` collection with a "pending" status. After submitting, an optional WhatsApp button opens a prefilled chat.
- An admin page at `/admin`, where an admin can view pending applications and approve or reject them. Admins can open a WhatsApp chat with an applicant from their application card using the phone number they provided.
- Driver partner card
- Trip status timeline
- Handover code
- Emergency contact button
- Report a problem form
- The parent screen reads the trip and its status from Firestore in real time
- The driver screen submits the handover code to the `/api/handover/confirm` server route, which checks the code and records the handover using the Firebase Admin SDK
- The parent screen shows the handover code as text and as a QR code. The driver screen can scan the QR code with the phone camera (the scan only fills in the code field, and the driver still presses Confirm) or type the code manually. Camera access needs HTTPS or localhost.
- Signed-out visitors see a sample-data demo

## How the handover code is meant to work

The code is 8 characters and is stored in a private document that only the parent can read. The parent can show it as text or a QR code for the receiving adult. The driver asks the receiving adult for the code and submits a guess; the `/api/handover/confirm` server route uses the Firebase Admin SDK to check it, not Firestore rules or browser code. Handover can only move the trip from "arrived" to "handed_over". This is a one-way change, so the code can only be used once.

## What is not built yet

- Review is manual, one application at a time.
- Real partner and background verification
- Real emergency calling
- Real report submission
- SMS verification of the receiver
- The code is a bearer token for the assigned driver: whoever holds it can confirm the handover as that driver, and it is not tied to the receiver's identity.
- There is no way yet to send the code to the receiver inside the app; the parent forwards the QR code (for example as a screenshot).
- Applicants are not identity-checked: there is no ID photo or selfie, and phone numbers, vehicles, and plates are not verified.
- Applicants are not notified of a decision, and a rejected applicant cannot apply again with the same account.
- There is no rate limiting on applications beyond one application per account.

## Tech

Next.js, TypeScript, Tailwind CSS, Firebase Authentication and Cloud Firestore, deployed on Vercel.

## Run locally

The app requires your own Firebase project and a `.env.local` file containing these variable names:

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `FIREBASE_SERVICE_ACCOUNT_BASE64` — base64-encoded Firebase service account JSON, for server use only. Store it in `.env.local` and never commit it.
- `NEXT_PUBLIC_WHATSAPP_NUMBER` (optional) — digits only, including the country code, with no plus sign. This value is public in the browser by design, so use a dedicated number rather than a personal one. If empty, the WhatsApp button is hidden.

The "parent" role is set manually in the Firestore console, not by users. The "driver" role is granted when an admin approves an application at /admin (it can also be set by hand).
The "admin" role is also set manually in the Firebase console.

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Security notes

### Enforced

- The browser cannot write roles. The parent and admin roles are set by hand in the Firebase console; the driver role is set by the server when an admin approves an application.
- The "admin" role is set manually in the Firebase console.
- Only the signed-in parent and driver of a trip can read it.
- Only the assigned driver can change the status, and only to "picked_up", "on_the_way", or "arrived". The browser cannot write "handed_over".
- Handover is confirmed only by the `/api/handover/confirm` server route using the Firebase Admin SDK. It checks that the caller is signed in, is the assigned driver, the trip is "arrived", and the code is unused and not expired. At most 5 wrong attempts are allowed before the code is locked.
- The handover code lives in a separate private document that only the parent can read. It is no longer copied into the trip document.
- Trips cannot be created or deleted from the app.
- The status cannot be changed after "handed_over".
- The Firestore rules are in the repo as `firestore.rules` and are published manually in the Firebase console.
- A signed-in user can create only their own application (the document ID must match their UID), with a fixed set of fields, a "pending" status, a server-set timestamp, and limited text lengths. Users can read only their own application and cannot update or delete it.
- Admin actions go through `/api/admin/applications` and `/api/admin/applications/[id]`. Each route checks that the caller is signed in and has the "admin" role in the `users` collection; this check runs on the server.
- Approving an application sets the "driver" role on the server; the browser cannot write to the `users` collection. An account with another role (for example, parent or admin) cannot be overwritten, and an application that has already been reviewed cannot be reviewed again.
- The server check runs as a Next.js route on Vercel with the Firebase Admin SDK, so Cloud Functions are not needed.

### Not enforced yet

- Nothing generates codes yet; the code, expiry, and attempts are set by hand in the sample data.
- The security rules are not covered by automated tests yet.
- The receiver is shown as a name and a masked phone number, and is not verified by SMS.
- Partner identity, vehicle, and background checks are not real.

**Do not use real children's data with this prototype until these points are hardened.**
