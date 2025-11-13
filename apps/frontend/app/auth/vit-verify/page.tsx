"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { sendVITVerification, verifyVITEmail, isVITEmail, getVITCampus, getVITUserRole } from "../../../lib/vit-auth";
import Link from "next/link";

export default function VITVerificationPage() {
  const params = useSearchParams();
  const router = useRouter();
  const email = params?.get("email") || "";
  
  const [verificationCode, setVerificationCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [sentCode, setSentCode] = useState("");

  useEffect(() => {
    if (!email || !isVITEmail(email)) {
      router.push("/login");
    }
  }, [email, router]);

  const handleSendVerification = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const result = await sendVITVerification(email);
      
      if (result.success) {
        setVerificationSent(true);
        setSentCode(result.verificationCode || ""); // For demo purposes
      } else {
        setError(result.error || "Failed to send verification");
      }
    } catch (error: any) {
      setError(error.message || "Failed to send verification");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!verificationCode.trim()) {
      setError("Please enter the verification code");
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      const result = await verifyVITEmail(email, verificationCode);
      
      if (result.success) {
        setSuccess(true);
        // Redirect to appropriate dashboard after a short delay
        setTimeout(() => {
          const role = getVITUserRole(email);
          if (role === "restaurant_owner") {
            router.push("/dashboard/restaurant");
          } else {
            router.push("/dashboard/student");
          }
        }, 2000);
      } else {
        setError(result.error || "Invalid verification code");
      }
    } catch (error: any) {
      setError(error.message || "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  if (!email || !isVITEmail(email)) {
    return (
      <div className="container" style={{ padding: "var(--space-2xl) 0" }}>
        <div className="card text-center">
          <h2>Invalid VIT Email</h2>
          <p className="text-muted">Please use a valid VIT email address.</p>
          <Link href="/login" className="btn btn-primary">
            Back to Login
          </Link>
        </div>
      </div>
    );
  }

  const campus = getVITCampus(email);
  const role = getVITUserRole(email);

  return (
    <div className="container" style={{ padding: "var(--space-xl) 0" }}>
      <div className="form-container">
        <div style={{ textAlign: "center", marginBottom: "var(--space-xl)" }}>
          <div style={{ fontSize: "3rem", marginBottom: "var(--space-md)" }}>🎓</div>
          <h1 style={{ fontSize: "var(--font-size-2xl)", marginBottom: "var(--space-sm)" }}>
            VIT Email Verification
          </h1>
          <p className="text-muted">
            Verify your VIT email to access your account
          </p>
        </div>

        {/* VIT User Info */}
        <div className="card" style={{ marginBottom: "var(--space-lg)" }}>
          <div className="card-body">
            <h3 style={{ marginBottom: "var(--space-md)" }}>Account Information</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-sm)" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span className="text-muted">Email:</span>
                <span style={{ fontWeight: "600" }}>{email}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span className="text-muted">Campus:</span>
                <span style={{ fontWeight: "600" }}>{campus}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span className="text-muted">Role:</span>
                <span style={{ fontWeight: "600" }}>
                  {role === 'student' ? 'Student' : role === 'faculty' ? 'Faculty' : 'Staff'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {!verificationSent ? (
          /* Send Verification */
          <div className="card">
            <div className="card-body">
              <h3 style={{ marginBottom: "var(--space-md)" }}>Send Verification Code</h3>
              <p className="text-muted" style={{ marginBottom: "var(--space-lg)" }}>
                We'll send a verification code to your VIT email address. 
                Check your inbox and enter the code below.
              </p>
              
              <button 
                className="btn btn-primary w-full"
                onClick={handleSendVerification}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner" style={{ marginRight: "var(--space-sm)" }}></span>
                    Sending Code...
                  </>
                ) : (
                  "Send Verification Code"
                )}
              </button>

              {error && (
                <div className="form-error" style={{ textAlign: "center", marginTop: "var(--space-md)" }}>
                  {error}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Verify Code */
          <div className="card">
            <div className="card-body">
              <h3 style={{ marginBottom: "var(--space-md)" }}>Enter Verification Code</h3>
              <p className="text-muted" style={{ marginBottom: "var(--space-lg)" }}>
                We've sent a 6-digit verification code to <strong>{email}</strong>. 
                Please check your inbox and enter the code below.
              </p>

              {/* Demo Code Display */}
              {sentCode && (
                <div style={{ 
                  padding: "var(--space-md)", 
                  background: "var(--bg-tertiary)", 
                  borderRadius: "var(--radius-md)",
                  marginBottom: "var(--space-lg)",
                  textAlign: "center"
                }}>
                  <p style={{ margin: 0, fontSize: "var(--font-size-sm)", color: "var(--text-muted)" }}>
                    <strong>Demo Code:</strong> {sentCode}
                  </p>
                </div>
              )}

              <form onSubmit={handleVerifyCode}>
                <div className="form-group">
                  <label className="form-label">Verification Code</label>
                  <input
                    type="text"
                    placeholder="Enter 6-digit code"
                    value={verificationCode}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                      setVerificationCode(value);
                    }}
                    maxLength={6}
                    required
                    disabled={loading}
                    autoComplete="off"
                    style={{ 
                      textAlign: "center", 
                      fontSize: "18px",
                      letterSpacing: "0.2em",
                      color: "#000",
                      backgroundColor: "#fff",
                      border: "2px solid #ddd",
                      padding: "12px",
                      borderRadius: "8px",
                      width: "100%",
                      outline: "none"
                    }}
                  />
                </div>

                <button 
                  className="btn btn-primary w-full"
                  type="submit"
                  disabled={loading || verificationCode.length !== 6}
                >
                  {loading ? (
                    <>
                      <span className="spinner" style={{ marginRight: "var(--space-sm)" }}></span>
                      Verifying...
                    </>
                  ) : (
                    "Verify & Login"
                  )}
                </button>
              </form>

              {error && (
                <div className="form-error" style={{ textAlign: "center", marginTop: "var(--space-md)" }}>
                  {error}
                </div>
              )}

              {success && (
                <div style={{ 
                  marginTop: "var(--space-md)", 
                  padding: "var(--space-md)", 
                  background: "var(--success)", 
                  color: "white", 
                  borderRadius: "var(--radius-md)",
                  textAlign: "center"
                }}>
                  ✅ Verification successful! Redirecting to your dashboard...
                </div>
              )}

              <div style={{ textAlign: "center", marginTop: "var(--space-lg)" }}>
                <button 
                  className="btn btn-outline"
                  onClick={() => {
                    setVerificationSent(false);
                    setVerificationCode("");
                    setError(null);
                  }}
                >
                  Send New Code
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Help Section */}
        <div className="card" style={{ marginTop: "var(--space-lg)", background: "var(--bg-tertiary)" }}>
          <div style={{ textAlign: "center" }}>
            <h4 style={{ marginBottom: "var(--space-sm)" }}>Need Help?</h4>
            <p className="text-muted" style={{ fontSize: "var(--font-size-sm)", marginBottom: "var(--space-md)" }}>
              If you don't receive the verification code, check your spam folder or contact VIT IT support.
            </p>
            <div style={{ display: "flex", gap: "var(--space-sm)", justifyContent: "center", flexWrap: "wrap" }}>
              <Link href="/login" className="btn btn-outline btn-sm">
                Back to Login
              </Link>
              <button className="btn btn-outline btn-sm">
                Contact Support
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
