# Mamapickup

A prototype of a safe child pickup handover flow, designed from a parent's point of view.

Live demo: [mamapickup.vercel.app](https://mamapickup.vercel.app)

**Prototype only. All data is sample data. There are no real drivers, no real children, and no real verification.**

## Demo

A 30-second walkthrough with two accounts: the driver advances the trip, a wrong code is rejected, the correct code completes the handover, and the parent screen updates live.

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
- The driver screen confirms the handover by writing to Firestore, and Firestore security rules accept or reject it
- Signed-out visitors see a sample-data demo

## How the handover code is meant to work

The code is 8 characters and is only read by the parent. It is never sent to the driver's browser. The driver asks the receiving adult for the code and submits a guess; Firestore security rules, not browser code, check whether it is correct. Handover can only move the trip from "arrived" to "handed_over". This is a one-way change, so the code can only be used once.

## What is not built yet

- Real partner and background verification
- Real emergency calling
- Real report submission
- Limiting wrong code attempts
- Code expiry
- SMS verification of the receiver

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

The "parent" and "driver" roles are set manually in the Firestore console, not by users.

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Security notes

### Enforced by Firestore security rules

- Roles can only be set by the project owner in the console.
- A trip can only be read by its parent and its driver.
- The handover code can only be read by the parent.
- Only the trip's driver can update the status, and "handed_over" is accepted only with the correct code.
- Trips cannot be created or deleted from the app.
- The status cannot be changed after "handed_over".

### Not enforced yet

- Firestore rules cannot count failed attempts, so protection against guessing currently relies on the code length (8 characters).
- The codes do not expire.
- The receiver is shown as a name and a masked phone number, and is not verified by SMS.
- Partner identity, vehicle, and background checks are not real.
- Cloud Functions are not used because they need the paid Blaze plan, which I deferred.
- After a successful handover, the entered code stays stored in the trip document, where the driver can read it. This is harmless while the status is locked at "handed_over", but a production version should clear it with a server function.

**Do not use real children's data with this prototype until these points are hardened.**
