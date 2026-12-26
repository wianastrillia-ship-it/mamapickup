import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { adminAuth, adminDb } from "@/lib/firebaseAdmin";

const MAX_ATTEMPTS = 5;

type Result = { status: number; error?: string; attemptsLeft?: number };

export async function POST(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const idToken = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!idToken) {
    return Response.json({ error: "not_signed_in" }, { status: 401 });
  }

  let uid: string;
  try {
    uid = (await adminAuth().verifyIdToken(idToken)).uid;
  } catch {
    return Response.json({ error: "not_signed_in" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const tripId = typeof body?.tripId === "string" ? body.tripId : "";
  const code = typeof body?.code === "string" ? body.code.trim() : "";
  if (!tripId || !code) {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }

  const db = adminDb();
  const tripRef = db.collection("trips").doc(tripId);
  const codeRef = tripRef.collection("private").doc("handover");

  const result = await db.runTransaction<Result>(async (tx) => {
    const tripSnap = await tx.get(tripRef);
    const codeSnap = await tx.get(codeRef);
    if (!tripSnap.exists || !codeSnap.exists) {
      return { status: 404, error: "not_found" };
    }

    const trip = tripSnap.data()!;
    const handover = codeSnap.data()!;

    if (trip.driverId !== uid) {
      return { status: 403, error: "not_your_trip" };
    }
    if (trip.status !== "arrived") {
      return { status: 409, error: "not_arrived" };
    }
    if (handover.used) {
      return { status: 409, error: "already_used" };
    }

    const expiresAt = handover.expiresAt as Timestamp | undefined;
    if (!expiresAt || expiresAt.toMillis() < Date.now()) {
      return { status: 410, error: "code_expired" };
    }

    const attempts = typeof handover.attempts === "number" ? handover.attempts : 0;
    if (attempts >= MAX_ATTEMPTS) {
      return { status: 429, error: "too_many_attempts" };
    }

    if (handover.code !== code) {
      tx.update(codeRef, { attempts: attempts + 1 });
      return {
        status: 403,
        error: "wrong_code",
        attemptsLeft: MAX_ATTEMPTS - attempts - 1,
      };
    }

    tx.update(tripRef, {
      status: "handed_over",
      handedOverAt: FieldValue.serverTimestamp(),
    });
    tx.update(codeRef, { used: true });
    return { status: 200 };
  });

  if (result.status === 200) {
    return Response.json({ ok: true });
  }
  return Response.json(
    { error: result.error, attemptsLeft: result.attemptsLeft },
    { status: result.status }
  );
}