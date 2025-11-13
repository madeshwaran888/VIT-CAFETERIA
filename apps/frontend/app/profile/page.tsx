"use client";
import { useEffect, useState } from "react";
import { auth } from "../../lib/firebase";
import { useAuthState } from "react-firebase-hooks/auth";
import PhoneNumberForm from "../../components/PhoneNumberForm";
import { useRouter } from "next/navigation";

export default function ProfilePage() {
  const [user, loading] = useAuthState(auth);
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  if (loading) {
    return <div className="p-8">Loading...</div>;
  }

  if (!user) {
    return null;
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-10">
      <h1 className="text-2xl font-bold mb-6">Profile Settings</h1>
      
      <div className="space-y-6">
        {/* User Info */}
        <div className="bg-white border rounded-lg p-4">
          <h3 className="font-semibold mb-4">Account Information</h3>
          <div className="space-y-2 text-sm">
            <div>
              <span className="font-medium">Name:</span> {user.displayName || "Not provided"}
            </div>
            <div>
              <span className="font-medium">Email:</span> {user.email}
            </div>
            <div>
              <span className="font-medium">VIT Verified:</span> 
              <span className={user.email?.endsWith("@vit.ac.in") || user.email?.endsWith("@vitstudent.ac.in") ? "text-green-600" : "text-red-600"}>
                {user.email?.endsWith("@vit.ac.in") || user.email?.endsWith("@vitstudent.ac.in") ? " ✓ Verified" : " ✗ Not Verified"}
              </span>
            </div>
          </div>
        </div>

        {/* Phone Number */}
        <PhoneNumberForm />

        {/* Notification Preferences */}
        <div className="bg-white border rounded-lg p-4">
          <h3 className="font-semibold mb-4">Notification Preferences</h3>
          <div className="space-y-3">
            <label className="flex items-center space-x-2">
              <input type="checkbox" defaultChecked className="rounded" />
              <span className="text-sm">SMS notifications for order updates</span>
            </label>
            <label className="flex items-center space-x-2">
              <input type="checkbox" defaultChecked className="rounded" />
              <span className="text-sm">SMS notifications for promotions</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}