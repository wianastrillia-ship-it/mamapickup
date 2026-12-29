"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import AuthButton from "@/components/AuthButton";
import { auth } from "@/lib/firebase";

type Application = {
  id: string;
  name: string;
  phone: string;
  vehicleType: string;
  plate: string;
  createdAt: number | null;
};

type AuthState = "loading" | "signed-out" | "signed-in" | "error";
type ListState = "loading" | "loaded" | "forbidden" | "error";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseApplications(value: unknown): Application[] | null {
  if (!isRecord(value) || !Array.isArray(value.applications)) {
    return null;
  }

  const applications: Application[] = [];
  for (const item of value.applications) {
    if (
      !isRecord(item) ||
      typeof item.id !== "string" ||
      typeof item.name !== "string" ||
      typeof item.phone !== "string" ||
      typeof item.vehicleType !== "string" ||
      typeof item.plate !== "string" ||
      (item.createdAt !== null &&
        (typeof item.createdAt !== "number" ||
          !Number.isFinite(item.createdAt)))
    ) {
      return null;
    }

    applications.push({
      id: item.id,
      name: item.name,
      phone: item.phone,
      vehicleType: item.vehicleType,
      plate: item.plate,
      createdAt: item.createdAt,
    });
  }

  return applications;
}

export default function AdminPage() {
  const [authState, setAuthState] = useState<AuthState>("loading");
  const [listState, setListState] = useState<ListState>("loading");
  const [applications, setApplications] = useState<Application[]>([]);
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());
  const [applicationErrors, setApplicationErrors] = useState<
    Record<string, string>
  >({});
  const requestRevision = useRef(0);

  const loadApplications = useCallback(async () => {
    const revision = ++requestRevision.current;
    setListState("loading");
    setApplications([]);
    setApplicationErrors({});

    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        setListState("error");
        return;
      }

      const idToken = await currentUser.getIdToken();
      const response = await fetch("/api/admin/applications", {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (revision !== requestRevision.current) {
        return;
      }

      if (response.status === 403) {
        setListState("forbidden");
        return;
      }
      if (!response.ok) {
        setListState("error");
        return;
      }

      const result: unknown = await response.json();
      const parsedApplications = parseApplications(result);
      if (!parsedApplications) {
        setListState("error");
        return;
      }

      setApplications(parsedApplications);
      setListState("loaded");
    } catch {
      if (revision === requestRevision.current) {
        setListState("error");
      }
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (user) => {
        requestRevision.current += 1;
        setListState("loading");
        setApplications([]);
        setApplicationErrors({});
        setAuthState(user ? "signed-in" : "signed-out");
        if (user) {
          void loadApplications();
        }
      },
      () => {
        requestRevision.current += 1;
        setListState("loading");
        setApplications([]);
        setAuthState("error");
      },
    );
    return unsubscribe;
  }, [loadApplications]);

  async function reviewApplication(
    id: string,
    decision: "approve" | "reject",
  ) {
    setProcessingIds((current) => new Set(current).add(id));
    setApplicationErrors((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });

    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        setApplicationErrors((current) => ({
          ...current,
          [id]: "Something went wrong. Try again.",
        }));
        return;
      }

      const idToken = await currentUser.getIdToken();
      const response = await fetch(
        `/api/admin/applications/${encodeURIComponent(id)}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${idToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ decision }),
        },
      );

      if (response.ok) {
        setApplications((current) =>
          current.filter((application) => application.id !== id),
        );
        return;
      }

      const result: unknown = await response.json().catch(() => null);
      const errorCode =
        isRecord(result) && typeof result.error === "string"
          ? result.error
          : "";
      const message =
        errorCode === "already_reviewed"
          ? "Already reviewed. Reload the list."
          : errorCode === "role_exists"
            ? "This account already has another role, so it cannot be approved as a driver."
            : errorCode === "not_found"
              ? "Application not found."
              : "Something went wrong. Try again.";
      setApplicationErrors((current) => ({ ...current, [id]: message }));
    } catch {
      setApplicationErrors((current) => ({
        ...current,
        [id]: "Something went wrong. Try again.",
      }));
    } finally {
      setProcessingIds((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }
  }

  if (listState === "forbidden") {
    return (
      <main className="min-h-screen bg-[#fff9f2] px-5 py-8 text-[#342a22] sm:py-12">
        <div className="mx-auto flex w-full max-w-md flex-col gap-6">
          {authState === "signed-in" && (
            <div className="flex justify-end px-1">
              <AuthButton />
            </div>
          )}
          <p>This page is for admins only.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#fff9f2] px-5 py-8 text-[#342a22] sm:py-12">
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        {authState === "signed-in" && (
          <div className="flex justify-end px-1">
            <AuthButton />
          </div>
        )}
        <header className="flex items-center justify-between px-1">
          <h1 className="text-3xl font-semibold tracking-tight text-[#342a22]">
            Admin
          </h1>
          {authState === "signed-in" && (
            <button
              type="button"
              onClick={() => void loadApplications()}
              disabled={listState === "loading"}
              className="rounded-lg border border-[#b39b82] bg-transparent px-3 py-1.5 text-xs font-semibold text-[#765b40] transition-colors hover:bg-[#f5ede4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a7451] disabled:cursor-not-allowed disabled:opacity-60"
            >
              Reload
            </button>
          )}
        </header>

        {authState === "loading" && <p className="px-1">Loading...</p>}

        {authState === "signed-out" && (
          <section className="rounded-3xl border border-[#f0e5d9] bg-white p-5 shadow-[0_8px_24px_rgba(74,49,26,0.07)] sm:p-6">
            <AuthButton />
          </section>
        )}

        {authState === "error" && (
          <p role="alert" className="px-1 text-sm text-[#a33f32]">
            Something went wrong. Try again.
          </p>
        )}

        {authState === "signed-in" && listState === "loading" && (
          <p className="px-1">Loading applications...</p>
        )}

        {authState === "signed-in" && listState === "error" && (
          <p role="alert" className="px-1 text-sm text-[#a33f32]">
            Something went wrong. Try again.
          </p>
        )}

        {authState === "signed-in" &&
          listState === "loaded" &&
          applications.length === 0 && (
            <p className="px-1">No pending applications.</p>
          )}

        {authState === "signed-in" &&
          listState === "loaded" &&
          applications.map((application) => {
            const isProcessing = processingIds.has(application.id);
            const digitsOnlyPhone = application.phone.replace(/\D/g, "");
            const whatsappPhone = digitsOnlyPhone.startsWith("0")
              ? `62${digitsOnlyPhone.slice(1)}`
              : digitsOnlyPhone;
            return (
              <section
                key={application.id}
                aria-label={`Application from ${application.name}`}
                className="rounded-3xl border border-[#f0e5d9] bg-white p-5 shadow-[0_8px_24px_rgba(74,49,26,0.07)] sm:p-6"
              >
                <h2 className="text-lg font-semibold text-[#342a22]">
                  {application.name}
                </h2>
                <dl className="mt-3 space-y-2 text-sm text-[#897969]">
                  <div className="flex gap-2">
                    <dt className="font-medium text-[#493a2e]">Phone:</dt>
                    <dd>{application.phone}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="font-medium text-[#493a2e]">
                      Vehicle type:
                    </dt>
                    <dd>{application.vehicleType}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="font-medium text-[#493a2e]">Plate:</dt>
                    <dd>{application.plate}</dd>
                  </div>
                  <div className="flex gap-2">
                    <dt className="font-medium text-[#493a2e]">Submitted:</dt>
                    <dd>
                      {application.createdAt === null
                        ? "Date unavailable"
                        : new Date(application.createdAt).toLocaleDateString(
                            undefined,
                            { dateStyle: "short" },
                          )}
                    </dd>
                  </div>
                </dl>

                {applicationErrors[application.id] && (
                  <p role="alert" className="mt-4 text-sm text-[#a33f32]">
                    {applicationErrors[application.id]}
                  </p>
                )}

                <div className="mt-5 space-y-3">
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        void reviewApplication(application.id, "approve")
                      }
                      disabled={isProcessing}
                      className="w-full rounded-2xl bg-[#9a7451] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#805d3d] focus:outline-none focus:ring-2 focus:ring-[#9a7451] focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#d7cabb] disabled:text-[#fffdfb]"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void reviewApplication(application.id, "reject")
                      }
                      disabled={isProcessing}
                      className="w-full rounded-2xl border border-[#e5d8ca] bg-[#faf6f1] px-4 py-3 text-sm font-semibold text-[#765b40] transition hover:bg-[#f4ede4] focus:outline-none focus:ring-2 focus:ring-[#9a7451] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      Reject
                    </button>
                  </div>
                  {whatsappPhone.length >= 8 && (
                    <a
                      href={`https://wa.me/${whatsappPhone}?text=${encodeURIComponent("Hi, this is Mamapickup about your partner application.")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block w-full whitespace-nowrap rounded-2xl border border-[#e5d8ca] bg-[#faf6f1] px-4 py-3 text-center text-sm font-semibold text-[#765b40] transition hover:bg-[#f4ede4] focus:outline-none focus:ring-2 focus:ring-[#9a7451] focus:ring-offset-2"
                    >
                      Open WhatsApp
                    </a>
                  )}
                </div>
              </section>
            );
          })}
      </div>
    </main>
  );
}
