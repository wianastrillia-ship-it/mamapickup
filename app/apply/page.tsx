"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  onAuthStateChanged,
  type User,
} from "firebase/auth";
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import Link from "next/link";
import AuthButton from "@/components/AuthButton";
import { auth, db } from "@/lib/firebase";

type Application = {
  status: string;
  name: string;
};

type FieldErrors = Partial<
  Record<"name" | "phone" | "vehicleType" | "plate", string>
>;

export default function ApplyPage() {
  const [authState, setAuthState] = useState<
    "loading" | "signed-out" | "signed-in" | "error"
  >("loading");
  const [user, setUser] = useState<User | null>(null);
  const [applicationState, setApplicationState] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [application, setApplication] = useState<Application | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [vehicleType, setVehicleType] = useState("");
  const [plate, setPlate] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submissionError, setSubmissionError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    let authRevision = 0;
    let unsubscribeApplication: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(
      auth,
      (currentUser) => {
        const revision = ++authRevision;
        unsubscribeApplication?.();
        unsubscribeApplication = null;
        setUser(currentUser);
        setApplication(null);

        if (!currentUser) {
          setAuthState("signed-out");
          setApplicationState("ready");
          return;
        }

        setAuthState("signed-in");
        setApplicationState("loading");
        unsubscribeApplication = onSnapshot(
          doc(db, "applications", currentUser.uid),
          (snapshot) => {
            if (!active || revision !== authRevision) {
              return;
            }

            if (!snapshot.exists()) {
              setApplication(null);
            } else {
              const data = snapshot.data();
              setApplication({
                status:
                  typeof data.status === "string" ? data.status : "",
                name: typeof data.name === "string" ? data.name : "",
              });
            }
            setApplicationState("ready");
          },
          () => {
            if (active && revision === authRevision) {
              setApplicationState("error");
            }
          },
        );
      },
      () => {
        authRevision += 1;
        unsubscribeApplication?.();
        unsubscribeApplication = null;
        setUser(null);
        setAuthState("error");
      },
    );

    return () => {
      active = false;
      authRevision += 1;
      unsubscribeAuth();
      unsubscribeApplication?.();
    };
  }, []);

  async function submitApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
      return;
    }

    const values = {
      name: name.trim(),
      phone: phone.trim(),
      vehicleType: vehicleType.trim(),
      plate: plate.trim(),
    };
    const errors: FieldErrors = {};

    if (values.name.length < 1 || values.name.length > 80) {
      errors.name = "Enter your full name (1–80 characters).";
    }
    if (values.phone.length < 8 || values.phone.length > 20) {
      errors.phone = "Enter a phone number between 8 and 20 characters.";
    }
    if (values.vehicleType.length < 1 || values.vehicleType.length > 40) {
      errors.vehicleType = "Enter a vehicle type (1–40 characters).";
    }
    if (values.plate.length < 1 || values.plate.length > 15) {
      errors.plate = "Enter a plate number (1–15 characters).";
    }

    setFieldErrors(errors);
    setSubmissionError("");
    if (Object.keys(errors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      await setDoc(doc(db, "applications", user.uid), {
        ...values,
        status: "pending",
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      const errorCode =
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        typeof error.code === "string"
          ? error.code
          : "";
      setSubmissionError(
        errorCode === "permission-denied"
          ? "Could not submit. Please check your details and try again."
          : "Could not submit your application. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const whatsappNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim();
  const whatsappText = application
    ? `Hi, I just applied as a Mamapickup partner. My name is ${application.name}.`
    : "";

  return (
    <main className="min-h-screen bg-[#fff9f2] px-5 py-8 text-[#342a22] sm:py-12">
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <header className="space-y-2 px-1">
          <h1 className="text-3xl font-semibold tracking-tight text-[#342a22]">
            Become a Mamapickup partner
          </h1>
          <p className="text-sm leading-relaxed text-[#897969]">
            Apply to join our team of trusted drivers.
          </p>
        </header>

        {authState === "loading" && <p className="px-1">Loading...</p>}

        {authState === "signed-out" && (
          <section className="rounded-3xl border border-[#f0e5d9] bg-white p-5 shadow-[0_8px_24px_rgba(74,49,26,0.07)] sm:p-6">
            <AuthButton />
          </section>
        )}

        {authState === "error" && (
          <p role="alert" className="px-1 text-sm text-[#a33f32]">
            Something went wrong. Please try again.
          </p>
        )}

        {authState === "signed-in" && applicationState === "loading" && (
          <p className="px-1">Loading...</p>
        )}

        {authState === "signed-in" && applicationState === "error" && (
          <p role="alert" className="px-1 text-sm text-[#a33f32]">
            Could not load your application. Please try again.
          </p>
        )}

        {authState === "signed-in" &&
          applicationState === "ready" &&
          !application && (
            <section className="rounded-3xl border border-[#f0e5d9] bg-white p-5 shadow-[0_8px_24px_rgba(74,49,26,0.07)] sm:p-6">
              <form onSubmit={submitApplication} noValidate>
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="full-name"
                      className="block text-sm font-medium text-[#493a2e]"
                    >
                      Full name
                    </label>
                    <input
                      id="full-name"
                      type="text"
                      autoComplete="name"
                      maxLength={80}
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      aria-invalid={Boolean(fieldErrors.name)}
                      aria-describedby={
                        fieldErrors.name ? "full-name-error" : undefined
                      }
                      className="mt-2 w-full rounded-2xl border border-[#e5d8ca] bg-[#faf6f1] px-4 py-3 text-sm text-[#493a2e] outline-none transition focus:border-[#9a7451] focus:ring-2 focus:ring-[#9a7451]/20"
                    />
                    {fieldErrors.name && (
                      <p
                        id="full-name-error"
                        className="mt-2 text-sm text-[#a33f32]"
                      >
                        {fieldErrors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="phone-number"
                      className="block text-sm font-medium text-[#493a2e]"
                    >
                      Phone number
                    </label>
                    <input
                      id="phone-number"
                      type="tel"
                      autoComplete="tel"
                      maxLength={20}
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      aria-invalid={Boolean(fieldErrors.phone)}
                      aria-describedby={
                        fieldErrors.phone ? "phone-number-error" : undefined
                      }
                      className="mt-2 w-full rounded-2xl border border-[#e5d8ca] bg-[#faf6f1] px-4 py-3 text-sm text-[#493a2e] outline-none transition focus:border-[#9a7451] focus:ring-2 focus:ring-[#9a7451]/20"
                    />
                    {fieldErrors.phone && (
                      <p
                        id="phone-number-error"
                        className="mt-2 text-sm text-[#a33f32]"
                      >
                        {fieldErrors.phone}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="vehicle-type"
                      className="block text-sm font-medium text-[#493a2e]"
                    >
                      Vehicle type
                    </label>
                    <input
                      id="vehicle-type"
                      type="text"
                      placeholder="e.g. motorcycle"
                      maxLength={40}
                      value={vehicleType}
                      onChange={(event) => setVehicleType(event.target.value)}
                      aria-invalid={Boolean(fieldErrors.vehicleType)}
                      aria-describedby={
                        fieldErrors.vehicleType
                          ? "vehicle-type-error"
                          : undefined
                      }
                      className="mt-2 w-full rounded-2xl border border-[#e5d8ca] bg-[#faf6f1] px-4 py-3 text-sm text-[#493a2e] outline-none transition focus:border-[#9a7451] focus:ring-2 focus:ring-[#9a7451]/20"
                    />
                    {fieldErrors.vehicleType && (
                      <p
                        id="vehicle-type-error"
                        className="mt-2 text-sm text-[#a33f32]"
                      >
                        {fieldErrors.vehicleType}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="plate-number"
                      className="block text-sm font-medium text-[#493a2e]"
                    >
                      Plate number
                    </label>
                    <input
                      id="plate-number"
                      type="text"
                      autoComplete="off"
                      maxLength={15}
                      value={plate}
                      onChange={(event) => setPlate(event.target.value)}
                      aria-invalid={Boolean(fieldErrors.plate)}
                      aria-describedby={
                        fieldErrors.plate ? "plate-number-error" : undefined
                      }
                      className="mt-2 w-full rounded-2xl border border-[#e5d8ca] bg-[#faf6f1] px-4 py-3 text-sm text-[#493a2e] outline-none transition focus:border-[#9a7451] focus:ring-2 focus:ring-[#9a7451]/20"
                    />
                    {fieldErrors.plate && (
                      <p
                        id="plate-number-error"
                        className="mt-2 text-sm text-[#a33f32]"
                      >
                        {fieldErrors.plate}
                      </p>
                    )}
                  </div>
                </div>

                {submissionError && (
                  <p role="alert" className="mt-4 text-sm text-[#a33f32]">
                    {submissionError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-5 w-full rounded-2xl bg-[#9a7451] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#805d3d] focus:outline-none focus:ring-2 focus:ring-[#9a7451] focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-[#d7cabb] disabled:text-[#fffdfb]"
                >
                  {isSubmitting ? "Submitting..." : "Submit application"}
                </button>
              </form>
            </section>
          )}

        {authState === "signed-in" &&
          applicationState === "ready" &&
          application && (
            <section className="rounded-3xl border border-[#f0e5d9] bg-white p-5 shadow-[0_8px_24px_rgba(74,49,26,0.07)] sm:p-6">
              {application.status === "pending" && (
                <p>Your application is waiting for review.</p>
              )}
              {application.status === "approved" && (
                <>
                  <p>Your application is approved.</p>
                  <Link
                    href="/driver"
                    className="mt-4 inline-block text-sm font-semibold text-[#765b40] underline decoration-[#cdb69d] underline-offset-4 hover:text-[#493a2e]"
                  >
                    Go to driver view
                  </Link>
                </>
              )}
              {application.status === "rejected" && (
                <p>Your application was not approved.</p>
              )}
              {application.status !== "pending" &&
                application.status !== "approved" &&
                application.status !== "rejected" && (
                  <p>Could not read your application. Please try again.</p>
                )}
              {whatsappNumber && (
                <a
                  href={`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 block w-full rounded-2xl border border-[#b39b82] bg-transparent px-4 py-3 text-center text-sm font-semibold text-[#765b40] transition-colors hover:bg-[#f5ede4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a7451]"
                >
                  Message us on WhatsApp
                </a>
              )}
            </section>
          )}
      </div>
    </main>
  );
}
