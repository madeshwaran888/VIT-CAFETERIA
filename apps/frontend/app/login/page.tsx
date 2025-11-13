// apps/frontend/app/login/page.tsx
"use client";

import { useState, useEffect } from "react";
import { signInWithEmailAndPassword, onAuthStateChanged, signInWithPopup } from "firebase/auth";
import { auth, db, googleProvider } from "../../lib/firebase";
import { useRouter } from "next/navigation";
import { doc, getDoc } from "firebase/firestore";
import Link from "next/link";
import { isVITEmail } from "../../lib/vit-auth";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();

  // ✅ Auto-redirect if already logged in
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          // fetch role from Firestore
          const snap = await getDoc(doc(db, "users", user.uid));
          const role = snap.exists() ? snap.data()?.role : "student";
          if (role === "restaurant_owner") {
            router.push("/dashboard/restaurant");
          } else {
            router.push("/dashboard/student");
          }
        } catch {
          router.push("/dashboard/student");
        }
      }
    });
    return () => unsub();
  }, [router]);

  const validateForm = () => {
    if (!email) {
      setErr("Email is required");
      return false;
    }
    if (!email.includes("@")) {
      setErr("Please enter a valid email address");
      return false;
    }
    if (!isVITEmail(email)) {
      setErr("Only VIT email addresses are allowed");
      return false;
    }
    if (!password) {
      setErr("Password is required");
      return false;
    }
    if (password.length < 6) {
      setErr("Password must be at least 6 characters");
      return false;
    }
    return true;
  };

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      setErr(null);
      
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      
      // Check if user document exists in Firestore
      const userDoc = await getDoc(doc(db, "users", user.uid));
      
      if (!userDoc.exists()) {
        // Create new user document for Google sign-in users
        const isVITUser = isVITEmail(user.email || '');
        await setDoc(doc(db, "users", user.uid), {
          email: user.email,
          name: user.displayName,
          photoURL: user.photoURL,
          role: isVITUser ? 'student' : 'student', // Default role, can be updated
          campus: isVITUser ? 'VIT' : null,
          isVITUser,
          provider: 'google',
          createdAt: new Date().toISOString(),
        });
      }
      
      // Fetch role to decide dashboard
      const snap = await getDoc(doc(db, "users", user.uid));
      const role = snap.exists() ? snap.data()?.role : "student";

      if (role === "restaurant_owner") {
        router.push("/dashboard/restaurant");
      } else {
        router.push("/dashboard/student");
      }
    } catch (error: any) {
      let errorMessage = "Google sign-in failed";
      
      switch (error.code) {
        case "auth/popup-closed-by-user":
          errorMessage = "Sign-in popup was closed";
          break;
        case "auth/cancelled-popup-request":
          errorMessage = "Sign-in cancelled";
          break;
        case "auth/popup-blocked":
          errorMessage = "Pop-up blocked. Please allow pop-ups for this site";
          break;
        default:
          errorMessage = error.message || "Google sign-in failed";
      }
      
      setErr(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    
    if (!validateForm()) return;
    
    setLoading(true);

    try {
      const uc = await signInWithEmailAndPassword(auth, email, password);

      // fetch role to decide dashboard
      const snap = await getDoc(doc(db, "users", uc.user.uid));
      const role = snap.exists() ? snap.data()?.role : "student";

      if (role === "restaurant_owner") {
        router.push("/dashboard/restaurant");
      } else {
        router.push("/dashboard/student");
      }
    } catch (error: any) {
      let errorMessage = "Login failed";
      
      switch (error.code) {
        case "auth/user-not-found":
          errorMessage = "No account found with this email";
          break;
        case "auth/wrong-password":
          errorMessage = "Incorrect password";
          break;
        case "auth/invalid-email":
          errorMessage = "Invalid email address";
          break;
        case "auth/too-many-requests":
          errorMessage = "Too many failed attempts. Please try again later";
          break;
        default:
          errorMessage = error.message || "Login failed";
      }
      
      setErr(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-container">
      <div style={{ textAlign: "center", marginBottom: "var(--space-xl)" }}>
        <h1 style={{ fontSize: "var(--font-size-2xl)", marginBottom: "var(--space-sm)" }}>
          Welcome Back
        </h1>
        <p className="text-muted">
          Sign in to your account to continue ordering
        </p>
      </div>

      {/* Only regular login is available. VIT email is enforced below. */}

      {/* Google Sign-In Button */}
      <div style={{ marginBottom: "var(--space-lg)" }}>
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          style={{
            width: "100%",
            padding: "var(--space-md)",
            border: "2px solid #db4437",
            borderRadius: "var(--radius-md)",
            background: "white",
            color: "#db4437",
            cursor: loading ? "not-allowed" : "pointer",
            fontWeight: "600",
            fontSize: "var(--font-size-md)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "var(--space-sm)",
            transition: "all 0.2s ease"
          }}
          onMouseOver={(e) => {
            if (!loading) {
              e.currentTarget.style.background = "#db4437";
              e.currentTarget.style.color = "white";
            }
          }}
          onMouseOut={(e) => {
            if (!loading) {
              e.currentTarget.style.background = "white";
              e.currentTarget.style.color = "#db4437";
            }
          }}
        >
          {loading ? (
            <>
              <span className="spinner" style={{ marginRight: "var(--space-sm)" }}></span>
              Signing in...
            </>
          ) : (
            <>
              🔍 Sign in with Google
            </>
          )}
        </button>
      </div>

      {/* Divider */}
      <div style={{ 
        margin: "var(--space-lg) 0", 
        display: "flex", 
        alignItems: "center",
        fontSize: "var(--font-size-sm)",
        color: "var(--text-muted)"
      }}>
        <div style={{ flex: 1, height: "1px", background: "var(--border-light)" }}></div>
        <span style={{ padding: "0 var(--space-md)" }}>or</span>
        <div style={{ flex: 1, height: "1px", background: "var(--border-light)" }}></div>
      </div>

      <form onSubmit={submit} className="form">
        <div className="form-group">
          <label className="form-label">Email Address</label>
          <input
            type="email"
            className="form-input"
            placeholder="Enter your VIT email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={loading}
          />
          {email && isVITEmail(email) && (
            <div className="form-help" style={{ color: "var(--success)" }}>
              ✅ Valid VIT email detected
            </div>
          )}
        </div>

        {
          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: "relative" }}>
              <input
                type={showPassword ? "text" : "password"}
                className="form-input"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
                style={{ paddingRight: "3rem" }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: "absolute",
                  right: "var(--space-sm)",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "var(--font-size-sm)",
                  color: "var(--text-muted)"
                }}
              >
                {showPassword ? "🙈" : "👁️"}
              </button>
            </div>
          </div>
        }

        <button 
          className="btn btn-primary w-full" 
          type="submit" 
          disabled={loading}
          style={{ marginTop: "var(--space-md)" }}
        >
          {loading ? (
            <>
              <span className="spinner" style={{ marginRight: "var(--space-sm)" }}></span>
              Signing In...
            </>
          ) : (
            "Sign In"
          )}
        </button>

        {err && (
          <div className="form-error" style={{ textAlign: "center", marginTop: "var(--space-md)" }}>
            {err}
          </div>
        )}
      </form>

      <div style={{ textAlign: "center", marginTop: "var(--space-xl)" }}>
        <p className="text-muted">
          Don't have an account?{" "}
          <Link href="/signup" style={{ color: "var(--primary)", textDecoration: "none" }}>
            Sign up here
          </Link>
        </p>
      </div>

      <div style={{ 
        marginTop: "var(--space-lg)", 
        padding: "var(--space-md)", 
        background: "var(--bg-tertiary)", 
        borderRadius: "var(--radius-md)",
        fontSize: "var(--font-size-sm)"
      }}>
        <p className="text-muted" style={{ marginBottom: "var(--space-sm)" }}>
          <strong>Demo Accounts:</strong>
        </p>
        <div style={{ fontSize: "var(--font-size-xs)" }}>
          <p><strong>Student:</strong> student@vit.ac.in / password123</p>
          <p><strong>Restaurant:</strong> owner@vit.ac.in / password123</p>
        </div>
      </div>
    </div>
  );
}
