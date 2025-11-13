"use client";
import { useEffect, useState } from "react";
import { auth } from "../../lib/firebase";
import { useAuthState } from "react-firebase-hooks/auth";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function DashboardSelector() {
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
    <div className="max-w-4xl mx-auto px-6 py-10">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-4">Choose Your Dashboard</h1>
        <p className="text-gray-600">
          Welcome {user.email?.split('@')[0]}! Please select your dashboard type:
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Student Dashboard */}
        <Link href="/dashboard/student" className="block">
          <div className="p-8 bg-white border-2 border-gray-200 rounded-lg hover:border-blue-500 hover:shadow-lg transition-all cursor-pointer">
            <div className="text-center">
              <div className="text-6xl mb-4">🎓</div>
              <h2 className="text-2xl font-bold mb-2">Student Dashboard</h2>
              <p className="text-gray-600 mb-4">
                Browse restaurants, place orders, and track your food delivery
              </p>
              <div className="bg-blue-50 p-3 rounded text-sm text-blue-800">
                <strong>Features:</strong>
                <ul className="mt-2 text-left">
                  <li>• Browse restaurant menus</li>
                  <li>• Place and track orders</li>
                  <li>• View order history</li>
                  <li>• Manage profile settings</li>
                </ul>
              </div>
            </div>
          </div>
        </Link>

        {/* Restaurant Owner Dashboard */}
        <Link href="/owner/dashboard" className="block">
          <div className="p-8 bg-white border-2 border-gray-200 rounded-lg hover:border-green-500 hover:shadow-lg transition-all cursor-pointer">
            <div className="text-center">
              <div className="text-6xl mb-4">🏪</div>
              <h2 className="text-2xl font-bold mb-2">Restaurant Owner</h2>
              <p className="text-gray-600 mb-4">
                Manage your restaurant, menu items, orders, and bank details
              </p>
              <div className="bg-green-50 p-3 rounded text-sm text-green-800">
                <strong>Features:</strong>
                <ul className="mt-2 text-left">
                  <li>• Register your restaurant</li>
                  <li>• Manage menu items</li>
                  <li>• Process incoming orders</li>
                  <li>• Add bank account details</li>
                  <li>• Send email notifications</li>
                </ul>
              </div>
            </div>
          </div>
        </Link>
      </div>

      <div className="text-center mt-8">
        <p className="text-sm text-gray-500">
          You can switch between dashboards anytime from the navigation menu
        </p>
      </div>
    </div>
  );
}