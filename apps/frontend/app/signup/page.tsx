"use client";

import { useState } from "react";
import { createUserWithEmailAndPassword, signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../../lib/firebase";
import { createUserProfile, getUserProfile } from "../../lib/supabase";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { isVITEmail, getVITCampus, getVITUserRole } from "../../lib/vit-auth";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<"student" | "restaurant_owner">("student");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  const router = useRouter();

  const validateForm = () => {
    if (!name.trim()) {
      setError("Full name is required");
      return false;
    }
    if (!email) {
      setError("Email is required");
      return false;
    }
    if (!email.includes("@")) {
      setError("Please enter a valid email address");
      return false;
    }
    // Enforce VIT emails only
    if (!isVITEmail(email)) {
      setError("Only VIT email addresses are allowed");
      return false;
    }
    if (!phone) {
      setError("Phone number is required");
      return false;
    }
    if (phone.length !== 10 || !/^\d{10}$/.test(phone)) {
      setError("Phone number must be exactly 10 digits");
      return false;
    }
    if (!password) {
      setError("Password is required");
      return false;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return false;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return false;
    }
    
    return true;
  };

  // Removed VIT verification flow

  const handleGoogleSignUp = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      
      // Check if user profile exists in Supabase
      const existingProfile = await getUserProfile(user.uid);
      
      if (!existingProfile) {
        // Create new user profile for Google sign-up users
        const isVITUser = isVITEmail(user.email || '');
        await createUserProfile({
          firebase_uid: user.uid,
          email: user.email || '',
          name: user.displayName || 'User',
          phone: '', // Google sign-up doesn't provide phone, user needs to add it later
          role: isVITUser ? 'student' : 'student',
          campus: isVITUser ? getVITCampus(user.email || '') : undefined,
          is_vit_user: isVITUser,
        });
      }
      
      // Redirect to appropriate dashboard
      router.push("/dashboard/student");
    } catch (error: any) {
      let errorMessage = "Google sign-up failed";
      
      switch (error.code) {
        case "auth/popup-closed-by-user":
          errorMessage = "Sign-up popup was closed";
          break;
        case "auth/cancelled-popup-request":
          errorMessage = "Sign-up cancelled";
          break;
        case "auth/popup-blocked":
          errorMessage = "Pop-up blocked. Please allow pop-ups for this site";
          break;
        default:
          errorMessage = error.message || "Google sign-up failed";
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validateForm()) return;

    try {
      setLoading(true);

      const userCred = await createUserWithEmailAndPassword(auth, email, password);
      const uid = userCred.user.uid;

      // Determine role based on email or selection
      let userRole = role;
      if (isVITEmail(email)) {
        userRole = getVITUserRole(email) === 'student' ? 'student' : 'restaurant_owner';
      }

      // Save user profile to Supabase
      try {
        await createUserProfile({
          firebase_uid: uid,
          email,
          name: name.trim(),
          phone: phone,
          role: userRole,
          campus: isVITEmail(email) ? getVITCampus(email) : undefined,
          is_vit_user: isVITEmail(email),
        });
        console.log('✅ User profile saved to Supabase');
      } catch (supabaseError: any) {
        console.error('❌ Supabase error:', supabaseError);
        // Don't block signup if Supabase fails, just log it
        setError(`Account created but profile save failed: ${supabaseError.message}`);
      }

      // Redirect to appropriate dashboard
      if (userRole === "restaurant_owner") {
        router.push("/dashboard/restaurant");
      } else {
        router.push("/dashboard/student");
      }
    } catch (err: any) {
      let errorMessage = "Signup failed";
      
      switch (err.code) {
        case "auth/email-already-in-use":
          errorMessage = "An account with this email already exists";
          break;
        case "auth/invalid-email":
          errorMessage = "Invalid email address";
          break;
        case "auth/weak-password":
          errorMessage = "Password is too weak";
          break;
        default:
          errorMessage = err.message || "Signup failed";
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-container">
      <div style={{ textAlign: "center", marginBottom: "var(--space-xl)" }}>
        <h1 style={{ fontSize: "var(--font-size-2xl)", marginBottom: "var(--space-sm)" }}>
          Join Cafeteria
        </h1>
        <p className="text-muted">
          Create your account to start ordering from campus restaurants
        </p>
      </div>

      {/* VIT-only signup enforced below; removed VIT verification flow. */}

      {/* Google Sign-Up Button */}
      <div style={{ marginBottom: "var(--space-lg)" }}>
        <button
          type="button"
          onClick={handleGoogleSignUp}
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
              Creating account...
            </>
          ) : (
            <>
              🔍 Sign up with Google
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

      <form onSubmit={handleSignup} className="form">
        <div className="form-group">
          <label className="form-label">Full Name</label>
          <input
            type="text"
            className="form-input"
            placeholder="Enter your full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            disabled={loading}
          />
          <div className="form-help">
            Enter your full name as it appears on your ID
          </div>
        </div>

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
              ✅ Valid VIT email detected - {getVITCampus(email)}
            </div>
          )}
          <div className="form-help">
            Only @vit.ac.in and @vitstudent.ac.in emails are accepted
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Phone Number</label>
          <div style={{ display: "flex" }}>
            <span style={{
              display: "inline-flex",
              alignItems: "center",
              padding: "var(--space-sm) var(--space-md)",
              border: "1px solid var(--border)",
              borderRight: "none",
              borderRadius: "var(--radius-md) 0 0 var(--radius-md)",
              background: "var(--bg-tertiary)",
              color: "var(--text-muted)",
              fontSize: "var(--font-size-sm)"
            }}>
              +91
            </span>
            <input
              type="tel"
              className="form-input"
              placeholder="Enter 10-digit phone number"
              value={phone}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, "").slice(0, 10);
                setPhone(value);
              }}
              required
              disabled={loading}
              style={{ 
                borderRadius: "0 var(--radius-md) var(--radius-md) 0",
                borderLeft: "none"
              }}
              pattern="[0-9]{10}"
              minLength={10}
              maxLength={10}
            />
          </div>
          <div className="form-help">
            {phone.length > 0 && phone.length !== 10 ? (
              <span style={{ color: "var(--danger)" }}>
                ❌ Phone number must be exactly 10 digits ({phone.length}/10)
              </span>
            ) : phone.length === 10 ? (
              <span style={{ color: "var(--success)" }}>✅ Valid phone number</span>
            ) : (
              "This number will be used for order notifications and verification"
            )}
          </div>
        </div>

        {
          <>
            <div className="form-group">
              <label className="form-label">Password</label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPassword ? "text" : "password"}
                  className="form-input"
                  placeholder="Create a password"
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
              <div className="form-help">
                Password must be at least 6 characters long
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <div style={{ position: "relative" }}>
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  className="form-input"
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  disabled={loading}
                  style={{ paddingRight: "3rem" }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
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
                  {showConfirmPassword ? "🙈" : "👁️"}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Account Type</label>
              <select 
                className="form-select"
                value={role} 
                onChange={(e) => setRole(e.target.value as "student" | "restaurant_owner")}
                disabled={loading}
              >
                <option value="student">Student</option>
                <option value="restaurant_owner">Restaurant Owner</option>
              </select>
              <div className="form-help">
                {role === "student" 
                  ? "Order food from campus restaurants" 
                  : "Manage your restaurant and receive orders"
                }
              </div>
            </div>
          </>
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
              Creating Account...
            </>
          ) : (
            "Create Account"
          )}
        </button>

        {error && (
          <div className="form-error" style={{ textAlign: "center", marginTop: "var(--space-md)" }}>
            {error}
          </div>
        )}
      </form>

      <div style={{ textAlign: "center", marginTop: "var(--space-xl)" }}>
        <p className="text-muted">
          Already have an account?{" "}
          <Link href="/login" style={{ color: "var(--primary)", textDecoration: "none" }}>
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
