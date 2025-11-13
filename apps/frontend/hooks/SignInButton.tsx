// apps/frontend/components/SignInButton.tsx
"use client";
import React, { useState } from "react";
import { signInWithGooglePopup } from "../lib/firebase";
import { auth } from "../lib/firebase";
import { useRouter } from "next/navigation";

export default function SignInButton() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const result = await signInWithGooglePopup();
      const user = result.user;
      const email = user.email || "";
      const domainOk =
        email.toLowerCase().endsWith("@vit.ac.in") ||
        email.toLowerCase().endsWith("@vitstudent.ac.in");

      if (!domainOk) {
        setError("Only @vit.ac.in accounts are allowed. Please sign in with a VIT account.");
        // sign out immediately to be safe
        await auth.signOut();
        setLoading(false);
        return;
      }

      // Force refresh token to pick up custom claims set by Cloud Function
      await user.getIdToken(true);

      // Redirect to dashboard or protected route
      router.replace("/dashboard");
    } catch (err: any) {
      console.error("Sign-in failed", err);
      setError(err?.message || "Sign-in failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        className="inline-flex items-center px-5 py-3 bg-sky-600 hover:bg-sky-700 text-white rounded-lg shadow-md transition"
        onClick={handleSignIn}
        disabled={loading}
      >
        <svg className="w-5 h-5 mr-3" viewBox="0 0 48 48" fill="none" aria-hidden>
          <path d="M..." fill="#fff" /> {/* optional Google icon path or use an <img> */}
        </svg>
        {loading ? "Signing in..." : "Sign in with Google"}
      </button>

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
    </div>
  );
}
