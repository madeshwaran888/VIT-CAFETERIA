"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function RestaurantRedirect() {
  const router = useRouter();
  
  useEffect(() => {
    // Redirect to the main restaurant dashboard
    router.replace("/dashboard/restaurant");
  }, [router]);
  
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p>Redirecting to restaurant dashboard...</p>
      </div>
    </div>
  );
}