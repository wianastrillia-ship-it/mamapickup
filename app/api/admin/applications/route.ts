import { requireAdmin } from "@/lib/requireAdmin";
import { adminDb } from "@/lib/firebaseAdmin";

export async function GET(request: Request) {
  const adminUid = await requireAdmin(request);
  if (!adminUid) {
    return Response.json({ error: "not_admin" }, { status: 403 });
  }

  const snap = await adminDb()
    .collection("applications")
    .where("status", "==", "pending")
    .get();

  const applications = snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      name: data.name,
      phone: data.phone,
      vehicleType: data.vehicleType,
      plate: data.plate,
      createdAt: data.createdAt?.toMillis?.() ?? null,
    };
  });
  applications.sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));

  return Response.json({ applications });
}
