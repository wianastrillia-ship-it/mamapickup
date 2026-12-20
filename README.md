# Mamapickup

A prototype of a safe child pickup handover flow, designed from a parent's point of view.

Live demo: [mamapickup.vercel.app](https://mamapickup.vercel.app)

**Prototype only. All data is sample data. There are no real drivers, no real children, and no real verification.**

## Why I built it

As a mother, there are days when I have to trust someone else to bring my child home, and I wanted to explore what would make that feel safe. The idea is a pickup service with women partners, where handing the child over is a core feature, not an add-on.

## What the prototype shows

- Driver partner card
- Trip status timeline
- Handover code
- Emergency contact button
- Report a problem form
- Driver view that checks the handover code (client-side, with a limit of three attempts)

## How the handover code is meant to work

The adult receiving the child holds the code. The driver asks for it and enters it in the driver's app. The system checks it against the stored code and records the handover only after a match.

## What is not built yet

- Login
- Database
- Real partner and background verification
- Real emergency calling
- Real report submission

## Tech

Next.js, TypeScript, Tailwind CSS, deployed on Vercel.

## Run locally

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).
