// apps/frontend/hooks/useAuth.tsx
"use client";
import React, { useEffect, useState, useCallback } from "react";
import { onIdTokenChanged, User, getIdTokenResult } from "firebase/auth";
import { auth } from "../lib/firebase";

export type AuthState = {
  user: User | null;
  loading: boolean;
  vitVerified: boolean;
  refreshTokenClaims: () => Promise<void>;
};

export function useAuth(): AuthState {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [vitVerified, setVitVerified] = useState(false);

  const refreshTokenClaims = useCallback(async () => {
    if (!auth.currentUser) return;
    // force refresh token so custom claims propagate
    await auth.currentUser.getIdToken(true);
    const tokenResult = await getIdTokenResult(auth.currentUser);
    setVitVerified(Boolean(tokenResult.claims?.vitVerified));
  }, []);

  useEffect(() => {
    const unsub = onIdTokenChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        const tokenResult = await getIdTokenResult(u);
        // If backend function sets custom claim vitVerified on user creation,
        // ensure we read it. If missing, you can call refreshTokenClaims().
        setVitVerified(Boolean(tokenResult.claims?.vitVerified));
      } else {
        setVitVerified(false);
      }
      setLoading(false);
    });

    return () => unsub();
  }, [refreshTokenClaims]);

  return { user, loading, vitVerified, refreshTokenClaims };
}
