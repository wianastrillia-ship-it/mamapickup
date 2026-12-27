import { adminAuth, adminDb } from "@/lib/firebaseAdmin";

export async function requireAdmin(request: Request): Promise<string | null> {
  const header = request.headers.get("authorization") ?? "";
  const idToken = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!idToken) return null;

  try {
    const { uid } = await adminAuth().verifyIdToken(idToken);
    const userSnap = await adminDb().collection("users").doc(uid).get();
    return userSnap.data()?.role === "admin" ? uid : null;
  } catch {
    return null;
  }
}
