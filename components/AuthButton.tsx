"use client";

import { useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase";

export default function AuthButton() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [signInError, setSignInError] = useState<"failed" | null>(null);
  const [signOutFailed, setSignOutFailed] = useState(false);

  useEffect(
    () =>
      onAuthStateChanged(auth, (currentUser) => {
        setUser(currentUser);
        if (currentUser) {
          setSignInError(null);
        }
        setIsLoading(false);
      }),
    [],
  );

  async function handleSignIn() {
    setSignInError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        (error.code === "auth/popup-closed-by-user" ||
          error.code === "auth/cancelled-popup-request")
      ) {
        return;
      }

      setSignInError("failed");
    }
  }

  async function handleSignOut() {
    setSignOutFailed(false);
    try {
      await signOut(auth);
    } catch {
      setSignOutFailed(true);
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-end">
        <p className="text-xs text-[#897969]">Checking sign-in...</p>
      </div>
    );
  }

  if (user) {
    return (
      <div className="flex flex-col items-end gap-2">
        <p className="text-xs text-[#765b40]">
          Signed in as{" "}
          {user.displayName || user.email || "Google account"}
        </p>
        {signOutFailed && (
          <p role="alert" className="text-xs text-[#a33f32]">
            Sign-out failed. Please try again.
          </p>
        )}
        <button
          type="button"
          onClick={handleSignOut}
          className="rounded-lg border border-[#b39b82] bg-transparent px-3 py-1.5 text-xs font-semibold text-[#765b40] transition-colors hover:bg-[#f5ede4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a7451]"
        >
          Sign out
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end gap-2">
      {signInError === "failed" && (
        <p role="alert" className="text-xs text-[#a33f32]">
          Sign-in failed. Please try again.
        </p>
      )}
      <button
        type="button"
        onClick={handleSignIn}
        className="min-h-12 rounded-xl border border-[#b39b82] bg-transparent px-4 py-3 text-sm font-semibold text-[#765b40] transition-colors hover:bg-[#f5ede4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9a7451]"
      >
        Sign in with Google
      </button>
    </div>
  );
}