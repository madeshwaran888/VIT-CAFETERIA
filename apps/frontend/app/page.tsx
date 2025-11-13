import Link from "next/link";

export default function Home() {
  return (
    <>
      {/* Hero Section */}
      <section className="hero">
        <div className="container">
          <div className="hero-inner">
            <div className="hero-content">
              <h1>Order Food from Campus Restaurants</h1>
              <p>
                Skip the lines and order your favorite meals directly from VIT's campus restaurants.
                Fast, convenient, and delicious food delivered right to your location.
              </p>
              <div className="hero-actions">
                <Link href="/signup" className="btn btn-primary btn-lg">
                  Get Started
                </Link>
                <Link href="/restaurants" className="btn btn-outline btn-lg">
                  Browse Restaurants
                </Link>
              </div>
            </div>

            <div className="hero-visual">
              <div className="card" style={{ textAlign: "center", padding: "var(--space-xl)" }}>
                <div style={{ fontSize: "4rem", marginBottom: "var(--space-md)" }}>🍽️</div>
                <h3 style={{ marginBottom: "var(--space-sm)" }}>Quick & Easy</h3>
                <p className="text-muted">
                  Order in just a few taps and track your food in real-time
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
