"use client";

import { useEffect, useState } from "react";
import { collection, getDocs, doc, getDoc, addDoc } from "firebase/firestore";
import { db } from "../../../lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../../../lib/firebase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import OrderPlacementModal from "../../../components/OrderPlacementModal";
import { sendCustomerOrderConfirmation, sendRestaurantOrderNotification } from "../../../lib/sms";

type Restaurant = {
  id: string;
  name: string;
  address: string;
  phone?: string;
  rating?: number;
  cuisine?: string;
  description?: string;
  location?: string;
  coordinates?: { lat: number; lng: number };
};

type MenuItem = {
  id: string;
  name: string;
  price: number;
  available: boolean;
  description?: string;
  category?: string;
};

type CartItem = {
  item: MenuItem;
  qty: number;
};

export default function RestaurantDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [showCart, setShowCart] = useState(false);
  const [showOrderModal, setShowOrderModal] = useState(false);
  const [filterCategory, setFilterCategory] = useState("all");
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const loadData = async () => {
      const resolvedParams = await params;
      if (resolvedParams.id) {
        loadRestaurantData(resolvedParams.id);
      }
    };
    loadData();
  }, [params]);

  const loadRestaurantData = async (restaurantId: string) => {
    try {
      setLoading(true);
      
      // Load restaurant details
      const restaurantDoc = await getDoc(doc(db, "restaurants", restaurantId));
      if (restaurantDoc.exists()) {
        setRestaurant({ id: restaurantDoc.id, ...restaurantDoc.data() } as Restaurant);
      } else {
        router.push("/restaurants");
        return;
      }

      // Load menu items
      const menuSnap = await getDocs(collection(db, "restaurants", restaurantId, "menuItems"));
      const menuData = menuSnap.docs.map(d => ({ id: d.id, ...d.data() } as MenuItem));
      setMenuItems(menuData);
    } catch (error) {
      console.error("Error loading restaurant data:", error);
      router.push("/restaurants");
    } finally {
      setLoading(false);
    }
  };

  const addToCart = (item: MenuItem) => {
    if (!item.available) return;
    
    setCart((c) => {
      const existing = c.find(ci => ci.item.id === item.id);
      if (existing) {
        return c.map(ci => 
          ci.item.id === item.id ? { ...ci, qty: ci.qty + 1 } : ci
        );
      }
      return [...c, { item, qty: 1 }];
    });
  };

  const removeFromCart = (itemId: string) => {
    setCart((c) => c.filter(ci => ci.item.id !== itemId));
  };

  const updateQuantity = (itemId: string, qty: number) => {
    if (qty <= 0) {
      removeFromCart(itemId);
      return;
    }
    
    setCart((c) => c.map(ci => 
      ci.item.id === itemId ? { ...ci, qty } : ci
    ));
  };

  const handlePlaceOrder = () => {
    if (!user) {
      router.push("/login");
      return;
    }
    if (cart.length === 0) return alert("Cart is empty");
    if (!restaurant) return;

    setShowOrderModal(true);
  };

  const confirmOrder = async (orderData: {
    pickupLocation: { lat: number; lng: number; address: string };
    paymentMethod: 'cash' | 'bank_transfer';
    customerPhone: string;
    specialInstructions?: string;
  }) => {
    try {
      const order = {
        userId: user.uid,
        restaurantId: restaurant!.id,
        restaurantName: restaurant!.name,
        items: cart.map(c => ({ 
          id: c.item.id, 
          name: c.item.name, 
          price: c.item.price, 
          qty: c.qty 
        })),
        subtotal: cart.reduce((s, c) => s + c.item.price * c.qty, 0),
        tax: 0,
        total: cart.reduce((s, c) => s + c.item.price * c.qty, 0),
        status: "pending",
        payment: { 
          method: orderData.paymentMethod === 'cash' ? 'cash_on_delivery' : 'bank_transfer', 
          status: "pending" 
        },
        pickupLocation: orderData.pickupLocation,
        customerPhone: orderData.customerPhone,
        ...(orderData.specialInstructions && { specialInstructions: orderData.specialInstructions }),
        createdAt: new Date().toISOString(),
      };

      const orderDoc = await addDoc(collection(db, "orders"), order);
      console.log("Order placed successfully:", orderDoc.id);
      
      // Send SMS notifications
      const orderDetails = {
        items: order.items,
        total: order.total,
        paymentMethod: order.payment.method,
        pickupLocation: orderData.pickupLocation.address
      };

      // Send confirmation SMS to customer
      try {
        const customerSMS = await sendCustomerOrderConfirmation(
          orderData.customerPhone,
          restaurant!.name,
          orderDoc.id,
          orderDetails
        );
        console.log("Customer SMS result:", customerSMS);
      } catch (smsError) {
        console.warn("Failed to send customer SMS:", smsError);
      }

      // Send notification SMS to restaurant owner
      if (restaurant!.phone) {
        try {
          const restaurantSMS = await sendRestaurantOrderNotification(
            restaurant!.phone,
            restaurant!.name,
            orderDoc.id,
            {
              customerPhone: orderData.customerPhone,
              items: order.items,
              total: order.total,
              paymentMethod: order.payment.method,
              pickupLocation: orderData.pickupLocation.address,
              specialInstructions: orderData.specialInstructions
            }
          );
          console.log("Restaurant SMS result:", restaurantSMS);
        } catch (smsError) {
          console.warn("Failed to send restaurant SMS:", smsError);
        }
      } else {
        console.warn("Restaurant phone number not available for SMS notification");
      }
      
      // Clear cart and close modals
      setCart([]);
      setShowCart(false);
      setShowOrderModal(false);
      
      // Show success message
      alert("Order placed successfully! SMS notifications have been sent.");
      
      // Redirect based on payment method
      if (orderData.paymentMethod === 'cash') {
        router.push(`/orders/${orderDoc.id}?success=true`);
      } else {
        router.push(`/pay/bank-transfer?orderId=${orderDoc.id}&amount=${order.total}&restaurant=${restaurant!.name}`);
      }
    } catch (error) {
      console.error("Error placing order:", error);
      alert("Failed to place order. Please try again.");
    }
  };

  const getCuisineIcon = (cuisine?: string) => {
    switch (cuisine) {
      case 'indian': return '🍛';
      case 'fast-food': return '🍕';
      case 'chinese': return '🥢';
      case 'italian': return '🍝';
      case 'mexican': return '🌮';
      default: return '🍽️';
    }
  };

  const getCategories = () => {
    const categories = [...new Set(menuItems.map(item => item.category).filter(Boolean))];
    return categories;
  };

  const filteredMenuItems = menuItems.filter(item => {
    return filterCategory === "all" || item.category === filterCategory;
  });

  const getCartItemCount = () => {
    return cart.reduce((total, item) => total + item.qty, 0);
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: "var(--space-2xl) 0" }}>
        <div style={{ textAlign: "center" }}>
          <div className="spinner" style={{ fontSize: "2rem", marginBottom: "var(--space-md)" }}></div>
          <p>Loading restaurant...</p>
        </div>
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="container" style={{ padding: "var(--space-2xl) 0" }}>
        <div className="card text-center">
          <h2>Restaurant Not Found</h2>
          <p className="text-muted">The restaurant you're looking for doesn't exist.</p>
          <Link href="/restaurants" className="btn btn-primary">
            Browse Restaurants
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: "var(--space-xl) 0" }}>
      {/* Restaurant Header */}
      <div className="card" style={{ marginBottom: "var(--space-xl)" }}>
        <div style={{ display: "flex", gap: "var(--space-lg)", alignItems: "flex-start" }}>
          <div style={{ 
            fontSize: "4rem", 
            minWidth: "100px", 
            textAlign: "center",
            padding: "var(--space-lg)",
            background: "var(--bg-tertiary)",
            borderRadius: "var(--radius-lg)"
          }}>
            {getCuisineIcon(restaurant.cuisine)}
          </div>
          
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "var(--space-md)" }}>
              <div>
                <h1 style={{ fontSize: "var(--font-size-3xl)", marginBottom: "var(--space-sm)" }}>
                  {restaurant.name}
                </h1>
                {restaurant.cuisine && (
                  <span className="badge badge-info" style={{ marginBottom: "var(--space-sm)" }}>
                    {restaurant.cuisine.charAt(0).toUpperCase() + restaurant.cuisine.slice(1).replace('-', ' ')}
                  </span>
                )}
              </div>
              {restaurant.rating && (
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "var(--font-size-sm)", color: "var(--text-muted)" }}>Rating</div>
                  <div style={{ fontWeight: "600", color: "var(--accent)", fontSize: "var(--font-size-lg)" }}>
                    ⭐ {restaurant.rating.toFixed(1)}
                  </div>
                </div>
              )}
            </div>

            <p className="text-muted" style={{ marginBottom: "var(--space-sm)" }}>
              📍 {restaurant.address}
            </p>

            {restaurant.location && restaurant.location !== restaurant.address && (
              <p className="text-muted" style={{ marginBottom: "var(--space-sm)", fontSize: "var(--font-size-sm)" }}>
                🗺️ {restaurant.location}
              </p>
            )}

            {restaurant.coordinates && (
              <p className="text-muted" style={{ marginBottom: "var(--space-sm)", fontSize: "var(--font-size-xs)" }}>
                📍 Precise location: {restaurant.coordinates.lat.toFixed(4)}°N, {restaurant.coordinates.lng.toFixed(4)}°E
              </p>
            )}

            {restaurant.phone && (
              <p className="text-muted" style={{ marginBottom: "var(--space-sm)" }}>
                📞 +91 {restaurant.phone}
              </p>
            )}

            {restaurant.description && (
              <p style={{ marginBottom: "var(--space-md)" }}>
                {restaurant.description}
              </p>
            )}

            <div style={{ display: "flex", gap: "var(--space-sm)", flexWrap: "wrap" }}>
              <Link href="/restaurants" className="btn btn-outline">
                ← Back to Restaurants
              </Link>
              <button 
                className="btn btn-primary"
                onClick={() => setShowCart(true)}
                disabled={cart.length === 0}
              >
                View Cart ({getCartItemCount()})
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="restaurant-detail-grid" style={{ display: "grid", gridTemplateColumns: "1fr 400px", gap: "var(--space-xl)" }}>
        {/* Menu Section */}
        <div>
          {/* Category Filter */}
          {getCategories().length > 0 && (
            <div className="card" style={{ marginBottom: "var(--space-lg)" }}>
              <div className="form-group">
                <label className="form-label">Filter by Category</label>
                <select
                  className="form-select"
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                >
                  <option value="all">All Items</option>
                  {getCategories().map(category => category && (
                    <option key={category} value={category}>
                      {category.charAt(0).toUpperCase() + category.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Menu Items */}
          <div className="card">
            <div className="card-header">
              <h3>Menu</h3>
              <p className="text-muted">{filteredMenuItems.length} items available</p>
            </div>
            <div className="card-body">
              {filteredMenuItems.length === 0 ? (
                <div className="text-center">
                  <div style={{ fontSize: "3rem", marginBottom: "var(--space-md)" }}>🍽️</div>
                  <h4 style={{ marginBottom: "var(--space-sm)" }}>No Menu Items</h4>
                  <p className="text-muted">
                    {filterCategory !== "all" 
                      ? "No items in this category" 
                      : "This restaurant hasn't added any menu items yet"
                    }
                  </p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-md)" }}>
                  {filteredMenuItems.map(item => (
                    <div 
                      key={item.id} 
                      style={{ 
                        display: "flex", 
                        justifyContent: "space-between", 
                        alignItems: "center",
                        padding: "var(--space-md)",
                        borderRadius: "var(--radius-md)",
                        background: item.available ? "transparent" : "var(--bg-tertiary)",
                        opacity: item.available ? 1 : 0.6,
                        border: "1px solid var(--border-light)"
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-sm)", marginBottom: "var(--space-xs)" }}>
                          <h4 style={{ margin: 0 }}>{item.name}</h4>
                          {item.category && (
                            <span className="badge badge-info" style={{ fontSize: "var(--font-size-xs)" }}>
                              {item.category}
                            </span>
                          )}
                        </div>
                        {item.description && (
                          <p className="text-muted" style={{ marginBottom: "var(--space-xs)", fontSize: "var(--font-size-sm)" }}>
                            {item.description}
                          </p>
                        )}
                        <div style={{ fontWeight: "600", color: "var(--primary)", fontSize: "var(--font-size-lg)" }}>
                          ₹{item.price}
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "var(--space-sm)" }}>
                        {!item.available && (
                          <span className="badge badge-danger">Unavailable</span>
                        )}
                        <button 
                          className="btn btn-primary btn-sm"
                          onClick={() => addToCart(item)}
                          disabled={!item.available}
                        >
                          Add to Cart
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Cart Sidebar */}
        <div>
          <div className="card" style={{ position: "sticky", top: "var(--space-md)" }}>
            <div className="card-header">
              <h3>Your Cart</h3>
              <p className="text-muted">{cart.length} items</p>
            </div>
            <div className="card-body">
              {cart.length === 0 ? (
                <div className="text-center">
                  <div style={{ fontSize: "3rem", marginBottom: "var(--space-md)" }}>🛒</div>
                  <h4 style={{ marginBottom: "var(--space-sm)" }}>Cart is Empty</h4>
                  <p className="text-muted">Add items from the menu to get started</p>
                </div>
              ) : (
                <>
                  <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-sm)" }}>
                    {cart.map(cartItem => (
                      <div 
                        key={cartItem.item.id}
                        style={{ 
                          display: "flex", 
                          justifyContent: "space-between", 
                          alignItems: "center",
                          padding: "var(--space-sm)",
                          background: "var(--bg-tertiary)",
                          borderRadius: "var(--radius-md)"
                        }}
                      >
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: "600", fontSize: "var(--font-size-sm)" }}>
                            {cartItem.item.name}
                          </div>
                          <div className="text-muted" style={{ fontSize: "var(--font-size-xs)" }}>
                            ₹{cartItem.item.price} × {cartItem.qty}
                          </div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-xs)" }}>
                          <button
                            className="btn btn-sm"
                            onClick={() => updateQuantity(cartItem.item.id, cartItem.qty - 1)}
                            style={{ padding: "var(--space-xs)", minWidth: "1.5rem", fontSize: "var(--font-size-xs)" }}
                          >
                            -
                          </button>
                          <span style={{ minWidth: "1rem", textAlign: "center", fontSize: "var(--font-size-sm)" }}>
                            {cartItem.qty}
                          </span>
                          <button
                            className="btn btn-sm"
                            onClick={() => updateQuantity(cartItem.item.id, cartItem.qty + 1)}
                            style={{ padding: "var(--space-xs)", minWidth: "1.5rem", fontSize: "var(--font-size-xs)" }}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div style={{ 
                    marginTop: "var(--space-md)", 
                    paddingTop: "var(--space-md)", 
                    borderTop: "1px solid var(--border-light)" 
                  }}>
                    <div style={{ 
                      display: "flex", 
                      justifyContent: "space-between", 
                      fontWeight: "700",
                      fontSize: "var(--font-size-lg)",
                      marginBottom: "var(--space-md)"
                    }}>
                      <span>Total</span>
                      <span>₹{cart.reduce((s, c) => s + c.item.price * c.qty, 0)}</span>
                    </div>
                    <button 
                      className="btn btn-primary w-full"
                      onClick={handlePlaceOrder}
                    >
                      {user ? "Place Order" : "Login to Order"}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Order Placement Modal */}
      <OrderPlacementModal
        isOpen={showOrderModal}
        onClose={() => setShowOrderModal(false)}
        onConfirm={confirmOrder}
        cart={cart}
        restaurant={restaurant}
        total={cart.reduce((s, c) => s + c.item.price * c.qty, 0)}
      />
    </div>
  );
}