"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth, db } from "../lib/firebase";
import { doc, getDoc } from "firebase/firestore";
import { useRouter } from "next/navigation";

interface User {
  uid: string;
  email: string;
  role: string;
}

export default function Header() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));
          const userData = userDoc.exists() ? userDoc.data() : { role: "student" };
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email || "",
            role: userData.role || "student"
          });
        } catch (error) {
          console.error("Error fetching user data:", error);
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email || "",
            role: "student"
          });
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      router.push("/");
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const getDashboardLink = () => {
    if (!user) return "/login";
    return user.role === "restaurant_owner" ? "/dashboard/restaurant" : "/dashboard/student";
  };

  const getUserDisplayName = () => {
    if (!user) return "";
    return user.email.split("@")[0];
  };

  return (
    <header className="site-header">
      <div className="wrap">
        <Link href="/" className="site-title">
          <Image src="/logo.png" alt="Cafeteria Logo" width={36} height={36} />
          Cafeteria
        </Link>
        
        <nav className="header-nav">
          <Link href="/restaurants">Restaurants</Link>
          
          {loading ? (
            <div className="spinner" style={{ color: "white" }}></div>
          ) : user ? (
            <div style={{ position: "relative" }}>
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                style={{
                  background: "rgba(255, 255, 255, 0.1)",
                  border: "none",
                  color: "white",
                  padding: "var(--space-sm) var(--space-md)",
                  borderRadius: "var(--radius-md)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--space-sm)"
                }}
              >
                <span>👤</span>
                {getUserDisplayName()}
                <span>▼</span>
              </button>
              
              {showUserMenu && (
                <div
                  style={{
                    position: "absolute",
                    top: "100%",
                    right: 0,
                    marginTop: "var(--space-xs)",
                    background: "white",
                    border: "1px solid var(--border-light)",
                    borderRadius: "var(--radius-md)",
                    boxShadow: "var(--shadow-lg)",
                    minWidth: "200px",
                    zIndex: 1000
                  }}
                >
                  <div style={{ padding: "var(--space-sm)" }}>
                    <div style={{ fontSize: "var(--font-size-sm)", color: "var(--text-muted)" }}>
                      {user.email}
                    </div>
                    <div style={{ fontSize: "var(--font-size-xs)", color: "var(--text-light)", marginTop: "var(--space-xs)" }}>
                      {user.role === "restaurant_owner" ? "Restaurant Owner" : "Student"}
                    </div>
                  </div>
                  <div style={{ borderTop: "1px solid var(--border-light)" }}>
                    <Link
                      href={getDashboardLink()}
                      style={{
                        display: "block",
                        padding: "var(--space-sm) var(--space-md)",
                        color: "var(--text-primary)",
                        textDecoration: "none",
                        fontSize: "var(--font-size-sm)"
                      }}
                      onClick={() => setShowUserMenu(false)}
                    >
                      Dashboard
                    </Link>
                    <Link
                      href="/profile"
                      style={{
                        display: "block",
                        padding: "var(--space-sm) var(--space-md)",
                        color: "var(--text-primary)",
                        textDecoration: "none",
                        fontSize: "var(--font-size-sm)"
                      }}
                      onClick={() => setShowUserMenu(false)}
                    >
                      Profile Settings
                    </Link>
                    <button
                      onClick={handleSignOut}
                      style={{
                        width: "100%",
                        padding: "var(--space-sm) var(--space-md)",
                        border: "none",
                        background: "none",
                        color: "var(--text-primary)",
                        fontSize: "var(--font-size-sm)",
                        cursor: "pointer",
                        textAlign: "left"
                      }}
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/login">Login</Link>
              <Link href="/signup" className="btn btn-secondary">Sign Up</Link>
            </>
          )}
        </nav>
      </div>
      
      {/* Click outside to close user menu */}
      {showUserMenu && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 999
          }}
          onClick={() => setShowUserMenu(false)}
        />
      )}
    </header>
  );
}
