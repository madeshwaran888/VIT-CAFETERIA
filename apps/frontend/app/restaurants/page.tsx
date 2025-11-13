"use client";
import { useEffect, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../../lib/firebase";
import Link from "next/link";

type Restaurant = {
  id: string;
  name: string;
  address?: string;
  location?: string;
  coordinates?: { lat: number; lng: number };
  phone?: string;
  rating?: number;
  cuisine?: string;
  image?: string;
  description?: string;
};

export default function RestaurantsPage() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCuisine, setFilterCuisine] = useState("all");
  // Removed map view - using list view only

  useEffect(() => {
    loadRestaurants();
  }, []);

  const loadRestaurants = async () => {
    try {
      setLoading(true);
      const snaps = await getDocs(collection(db, "restaurants"));
      const restaurantsData = snaps.docs.map(d => ({ id: d.id, ...d.data() } as Restaurant));
      setRestaurants(restaurantsData);
    } catch (error) {
      console.error("Error loading restaurants:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredRestaurants = restaurants.filter(restaurant => {
    const matchesSearch = restaurant.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (restaurant.address || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCuisine = filterCuisine === "all" || restaurant.cuisine === filterCuisine;
    return matchesSearch && matchesCuisine;
  });

  const getCuisineIcon = (cuisine?: string) => {
    // Removed emojis for professional look
    return '';
  };

  const getCuisineOptions = () => {
    const cuisines = [...new Set(restaurants.map(r => r.cuisine).filter(Boolean))];
    return cuisines;
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: "var(--space-2xl) 0" }}>
        <div style={{ textAlign: "center" }}>
          <div className="spinner" style={{ fontSize: "2rem", marginBottom: "var(--space-md)" }}></div>
          <p>Loading restaurants...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: "var(--space-xl) 0" }}>
      <div style={{ marginBottom: "var(--space-xl)" }}>
        <h1 style={{ fontSize: "var(--font-size-3xl)", marginBottom: "var(--space-sm)" }}>
          Campus Restaurants
        </h1>
        <p className="text-muted">
          Discover delicious food from restaurants across campus
        </p>
      </div>

      {/* Search and Filter */}
      <div className="card" style={{ marginBottom: "var(--space-xl)" }}>
        <div style={{ display: "flex", gap: "var(--space-md)", flexWrap: "wrap", alignItems: "end" }}>
          <div style={{ flex: 1, minWidth: "300px" }}>
            <label className="form-label">Search Restaurants</label>
            <input
              type="text"
              className="form-input"
              placeholder="Search by name or location..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div style={{ minWidth: "200px" }}>
            <label className="form-label">Cuisine Type</label>
            <select
              className="form-select"
              value={filterCuisine}
              onChange={(e) => setFilterCuisine(e.target.value)}
            >
              <option value="all">All Cuisines</option>
              {getCuisineOptions().map(cuisine => cuisine && (
                <option key={cuisine} value={cuisine}>
                  {cuisine.charAt(0).toUpperCase() + cuisine.slice(1).replace('-', ' ')}
                </option>
              ))}
            </select>
          </div>

        </div>
      </div>

      {/* Restaurants Grid */}
      {filteredRestaurants.length === 0 ? (
        <div className="card text-center">
          <h3 style={{ marginBottom: "var(--space-sm)" }}>No Restaurants Found</h3>
          <p className="text-muted">
            {searchTerm || filterCuisine !== "all" 
              ? "Try adjusting your search or filter criteria"
              : "No restaurants are currently available"
            }
          </p>
          {(searchTerm || filterCuisine !== "all") && (
            <button 
              className="btn btn-outline"
              onClick={() => {
                setSearchTerm("");
                setFilterCuisine("all");
              }}
              style={{ marginTop: "var(--space-md)" }}
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {filteredRestaurants.map((restaurant) => (
            <div key={restaurant.id} className="card">
              <div style={{ display: "flex", gap: "var(--space-lg)", alignItems: "flex-start" }}>
                {/* Restaurant Icon */}
                <div style={{ 
                  fontSize: "3rem", 
                  minWidth: "80px", 
                  textAlign: "center",
                  padding: "var(--space-md)",
                  background: "var(--bg-tertiary)",
                  borderRadius: "var(--radius-lg)"
                }}>
                  {getCuisineIcon(restaurant.cuisine)}
                </div>

                {/* Restaurant Info */}
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "var(--space-sm)" }}>
                    <div>
                      <h3 style={{ marginBottom: "var(--space-xs)" }}>{restaurant.name}</h3>
                      {restaurant.cuisine && (
                        <span className="badge badge-info" style={{ marginBottom: "var(--space-xs)" }}>
                          {restaurant.cuisine.charAt(0).toUpperCase() + restaurant.cuisine.slice(1).replace('-', ' ')}
                        </span>
                      )}
                    </div>
                    {restaurant.rating && (
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: "var(--font-size-sm)", color: "var(--text-muted)" }}>Rating</div>
                        <div style={{ fontWeight: "600", color: "var(--accent)" }}>
                          {restaurant.rating.toFixed(1)}/5
                        </div>
                      </div>
                    )}
                  </div>

                  <p className="text-muted" style={{ marginBottom: "var(--space-sm)" }}>
                    {restaurant.address}
                  </p>

                  {restaurant.location && restaurant.location !== restaurant.address && (
                    <p className="text-muted" style={{ marginBottom: "var(--space-sm)", fontSize: "var(--font-size-sm)" }}>
                      Location: {restaurant.location}
                    </p>
                  )}

                  {restaurant.coordinates && (
                    <p className="text-muted" style={{ marginBottom: "var(--space-sm)", fontSize: "var(--font-size-xs)" }}>
                      Coordinates: {restaurant.coordinates.lat.toFixed(4)}°N, {restaurant.coordinates.lng.toFixed(4)}°E
                    </p>
                  )}

                  {restaurant.phone && (
                    <p className="text-muted" style={{ marginBottom: "var(--space-sm)" }}>
                      Phone: +91 {restaurant.phone}
                    </p>
                  )}

                  {restaurant.description && (
                    <p style={{ marginBottom: "var(--space-md)", fontSize: "var(--font-size-sm)" }}>
                      {restaurant.description}
                    </p>
                  )}

                  <div style={{ display: "flex", gap: "var(--space-sm)", flexWrap: "wrap" }}>
                    <Link 
                      href={`/restaurants/${restaurant.id}`} 
                      className="btn btn-primary"
                    >
                      View Menu & Order
                    </Link>
                    <Link 
                      href={`/restaurants/${restaurant.id}`} 
                      className="btn btn-outline"
                    >
                      View Details
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Call to Action */}
      <div className="card text-center" style={{ marginTop: "var(--space-xl)", background: "var(--bg-tertiary)" }}>
        <h3 style={{ marginBottom: "var(--space-sm)" }}>Don't see your favorite restaurant?</h3>
        <p className="text-muted" style={{ marginBottom: "var(--space-md)" }}>
          Contact us to add more restaurants to our platform
        </p>
        <button className="btn btn-outline">
          Suggest a Restaurant
        </button>
      </div>
    </div>
  );
}
