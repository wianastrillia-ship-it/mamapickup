# Mamapickup

A prototype of a safe child pickup handover flow, designed from a parent's point of view.

Live demo: [mamapickup.vercel.app](https://mamapickup.vercel.app)

**Prototype only. All data is sample data. There are no real drivers, no real children, and no real verification.**

## Demo

A 30-second walkthrough with two accounts: the driver advances the trip, a wrong code is rejected, the correct code completes the handover, and the parent screen updates live.

The demo video was recorded before the check moved to the server; the screens are the same.

https://github.com/user-attachments/assets/e7928e86-b83b-4a42-a324-64cb76f03d5a

## Why I built it

As a mother, there are days when I have to trust someone else to bring my child home, and I wanted to explore what would make that feel safe. The idea is a pickup service with women partners, where handing the child over is a core feature, not an add-on.

## What the prototype shows

- Sign-in with Google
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

- Real partner and background verification
- Real emergency calling
- Real report submission
- SMS verification of the receiver
- The code is a bearer token for the assigned driver: whoever holds it can confirm the handover as that driver, and it is not tied to the receiver's identity.
- There is no way yet to send the code to the receiver inside the app; the parent forwards the QR code (for example as a screenshot).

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

The "parent" and "driver" roles are set manually in the Firestore console, not by users.

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Security notes

### Enforced

- Roles can only be set by the project owner in the console.
- Only the signed-in parent and driver of a trip can read it.
- Only the assigned driver can change the status, and only to "picked_up", "on_the_way", or "arrived". The browser cannot write "handed_over".
- Handover is confirmed only by the `/api/handover/confirm` server route using the Firebase Admin SDK. It checks that the caller is signed in, is the assigned driver, the trip is "arrived", and the code is unused and not expired. At most 5 wrong attempts are allowed before the code is locked.
- The handover code lives in a separate private document that only the parent can read. It is no longer copied into the trip document.
- Trips cannot be created or deleted from the app.
- The status cannot be changed after "handed_over".
- The Firestore rules are in the repo as `firestore.rules` and are published manually in the Firebase console.
- The server check runs as a Next.js route on Vercel with the Firebase Admin SDK, so Cloud Functions are not needed.

### Not enforced yet

- Nothing generates codes yet; the code, expiry, and attempts are set by hand in the sample data.
- The security rules are not covered by automated tests yet.
- The receiver is shown as a name and a masked phone number, and is not verified by SMS.
- Partner identity, vehicle, and background checks are not real.

**Do not use real children's data with this prototype until these points are hardened.**
