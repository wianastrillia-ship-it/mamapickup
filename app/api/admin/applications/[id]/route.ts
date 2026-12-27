import { FieldValue } from "firebase-admin/firestore";
import { requireAdmin } from "@/lib/requireAdmin";
import { adminDb } from "@/lib/firebaseAdmin";

type Result = { status: number; error?: string };

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const adminUid = await requireAdmin(request);
  if (!adminUid) {
    return Response.json({ error: "not_admin" }, { status: 403 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const decision = body?.decision;
  if (decision !== "approve" && decision !== "reject") {
    return Response.json({ error: "bad_request" }, { status: 400 });
  }

  const db = adminDb();
  const appRef = db.collection("applications").doc(id);
  const userRef = db.collection("users").doc(id);

  const result = await db.runTransaction<Result>(async (tx) => {
    const appSnap = await tx.get(appRef);
    const userSnap = await tx.get(userRef);

    if (!appSnap.exists) {
      return { status: 404, error: "not_found" };
    }
    if (appSnap.data()!.status !== "pending") {
      return { status: 409, error: "already_reviewed" };
    }

    if (decision === "approve") {
      const existingRole = userSnap.data()?.role;
      if (existingRole && existingRole !== "driver") {
        return { status: 409, error: "role_exists" };
      }
      tx.set(userRef, { role: "driver" }, { merge: true });
    }

    tx.update(appRef, {
      status: decision === "approve" ? "approved" : "rejected",
      reviewedBy: adminUid,
      reviewedAt: FieldValue.serverTimestamp(),
    });
    return { status: 200 };
  });

  if (result.status === 200) {
    return Response.json({ ok: true });
  }
  return Response.json({ error: result.error }, { status: result.status });
}
