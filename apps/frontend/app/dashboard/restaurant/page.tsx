"use client";
import dynamic from 'next/dynamic';
import '../../dashboard-styles.css';

// Dynamically import the restaurant dashboard to avoid SSR issues
const RestaurantDashboardPro = dynamic(() => import('../../../components/RestaurantDashboardPro'), {
  ssr: false,
  loading: () => (
    <div className="container" style={{ padding: "2rem 0" }}>
      <div style={{ textAlign: "center" }}>
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p>Loading restaurant dashboard...</p>
      </div>
    </div>
  )
});

export default function RestaurantDashboardPage() {
  return <RestaurantDashboardPro />;
}