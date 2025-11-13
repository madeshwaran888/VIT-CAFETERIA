// apps/frontend/app/dashboard/student/page.tsx
"use client";

import { useEffect, useState } from "react";
import { collection, getDocs, query, where, doc, setDoc, addDoc, orderBy, limit } from "firebase/firestore";
import { db } from "../../../lib/firebase";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../../../lib/firebase";

type MenuItem = { 
  id: string; 
  name: string; 
  price: number; 
  available?: boolean;
  description?: string;
  image?: string;
};

type Restaurant = {
  id: string;
  name: string;
  address: string;
  phone?: string;
  rating?: number;
  image?: string;
  cuisine?: string;
};

type CartItem = {
  item: MenuItem;
  qty: number;
};

type Order = {
  id: string;
  restaurantId: string;
  restaurantName: string;
  items: Array<{ id: string; name: string; price: number; qty: number }>;
  total: number;
  status: string;
  createdAt: string;
};

export default function StudentDashboard() {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [selectedRest, setSelectedRest] = useState<Restaurant | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'restaurants' | 'orders'>('restaurants');
  const [user, setUser] = useState<any>(null);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setUser(user);
        loadData();
      } else {
        router.push('/login');
      }
    });
    return () => unsubscribe();
  }, [router]);

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Load restaurants
      const restSnaps = await getDocs(collection(db, "restaurants"));
      const restaurantsData = restSnaps.docs.map(d => ({ id: d.id, ...d.data() } as Restaurant));
      setRestaurants(restaurantsData);

      // Load recent orders
      if (user) {
        const ordersSnap = await getDocs(
          query(
            collection(db, "orders"),
            where("userId", "==", user.uid),
            orderBy("createdAt", "desc"),
            limit(5)
          )
        );
        const ordersData = ordersSnap.docs.map(d => ({ id: d.id, ...d.data() } as Order));
        setOrders(ordersData);
      }
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const openRestaurant = async (rest: Restaurant) => {
    setSelectedRest(rest);
    try {
      const menuSnap = await getDocs(collection(db, "restaurants", rest.id, "menuItems"));
      const menuData = menuSnap.docs.map(d => ({ id: d.id, ...d.data() } as MenuItem));
      setMenu(menuData);
    } catch (error) {
      console.error("Error loading menu:", error);
      setMenu([]);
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

  const placeOrder = async () => {
    if (!selectedRest) return alert("Select a restaurant");
    if (cart.length === 0) return alert("Cart is empty");
    if (!user) return alert("Please log in");

    try {
      const order = {
        userId: user.uid,
        restaurantId: selectedRest.id,
        restaurantName: selectedRest.name,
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
        payment: { method: "UPI", status: "pending" },
        createdAt: new Date().toISOString(),
      };

      const orderDoc = await addDoc(collection(db, "orders"), order);
      
      // Clear cart
      setCart([]);
      
      // Redirect to payment
      router.push(`/pay/upi?orderId=${orderDoc.id}&amount=${order.total}&restaurant=${selectedRest.name}`);
    } catch (error) {
      console.error("Error placing order:", error);
      alert("Failed to place order. Please try again.");
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap = {
      pending: { class: "badge-warning", text: "Pending" },
      confirmed: { class: "badge-info", text: "Confirmed" },
      preparing: { class: "badge-info", text: "Preparing" },
      ready: { class: "badge-success", text: "Ready" },
      delivered: { class: "badge-success", text: "Delivered" },
      cancelled: { class: "badge-danger", text: "Cancelled" }
    };
    
    const statusInfo = statusMap[status as keyof typeof statusMap] || statusMap.pending;
    return <span className={`badge ${statusInfo.class}`}>{statusInfo.text}</span>;
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: "var(--space-2xl) 0" }}>
        <div style={{ textAlign: "center" }}>
          <div className="spinner" style={{ fontSize: "2rem", marginBottom: "var(--space-md)" }}></div>
          <p>Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: "var(--space-xl) 0" }}>
      <div style={{ marginBottom: "var(--space-xl)" }}>
        <h1 style={{ fontSize: "var(--font-size-3xl)", marginBottom: "var(--space-sm)" }}>
          Student Dashboard
        </h1>
        <p className="text-muted">
          Order food from campus restaurants and track your orders
        </p>
      </div>

      {/* Tab Navigation */}
      <div style={{ 
        display: "flex", 
        gap: "var(--space-sm)", 
        marginBottom: "var(--space-xl)",
        borderBottom: "1px solid var(--border-light)"
      }}>
        <button
          onClick={() => setActiveTab('restaurants')}
          style={{
            padding: "var(--space-sm) var(--space-md)",
            border: "none",
            background: "none",
            borderBottom: activeTab === 'restaurants' ? "2px solid var(--primary)" : "2px solid transparent",
            color: activeTab === 'restaurants' ? "var(--primary)" : "var(--text-muted)",
            cursor: "pointer",
            fontWeight: activeTab === 'restaurants' ? "600" : "400"
          }}
        >
          Restaurants
        </button>
        <button
          onClick={() => setActiveTab('orders')}
          style={{
            padding: "var(--space-sm) var(--space-md)",
            border: "none",
            background: "none",
            borderBottom: activeTab === 'orders' ? "2px solid var(--primary)" : "2px solid transparent",
            color: activeTab === 'orders' ? "var(--primary)" : "var(--text-muted)",
            cursor: "pointer",
            fontWeight: activeTab === 'orders' ? "600" : "400"
          }}
        >
          My Orders
        </button>
      </div>

      {activeTab === 'restaurants' ? (
        <div className="dashboard-grid" style={{ display: "grid", gridTemplateColumns: "1fr 400px", gap: "var(--space-xl)" }}>
          {/* Restaurants List */}
          <div>
            <h2 style={{ marginBottom: "var(--space-lg)" }}>Available Restaurants</h2>
            <div className="grid grid-cols-1 gap-4">
              {restaurants.length === 0 ? (
                <div className="card text-center">
                  <p className="text-muted">No restaurants available</p>
                </div>
              ) : (
                restaurants.map(rest => (
                  <div 
                    key={rest.id} 
                    className={`card ${selectedRest?.id === rest.id ? 'shadow-md' : ''}`}
                    style={{ 
                      cursor: "pointer",
                      border: selectedRest?.id === rest.id ? "2px solid var(--primary)" : "1px solid var(--border-light)"
                    }}
                    onClick={() => openRestaurant(rest)}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "var(--space-md)" }}>
                      <div style={{ fontSize: "2rem" }}>
                        {rest.cuisine === 'indian' ? '🍛' : rest.cuisine === 'fast-food' ? '🍕' : '🍽️'}
                      </div>
                      <div style={{ flex: 1 }}>
                        <h3 style={{ marginBottom: "var(--space-xs)" }}>{rest.name}</h3>
                        <p className="text-muted" style={{ marginBottom: "var(--space-xs)" }}>
                          {rest.address}
                        </p>
                        {rest.phone && (
                          <p className="text-muted" style={{ fontSize: "var(--font-size-sm)" }}>
                            📞 {rest.phone}
                          </p>
                        )}
                      </div>
                      <button 
                        className="btn btn-outline"
                        onClick={(e) => {
                          e.stopPropagation();
                          openRestaurant(rest);
                        }}
                      >
                        View Menu
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Menu and Cart */}
          <div>
            {selectedRest ? (
              <>
                {/* Menu */}
                <div className="card" style={{ marginBottom: "var(--space-lg)" }}>
                  <div className="card-header">
                    <h3>{selectedRest.name} Menu</h3>
                    <p className="text-muted">{menu.length} items available</p>
                  </div>
                  <div className="card-body">
                    {menu.length === 0 ? (
                      <p className="text-muted">No menu items available</p>
                    ) : (
                      <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-md)" }}>
                        {menu.map(item => (
                          <div 
                            key={item.id} 
                            style={{ 
                              display: "flex", 
                              justifyContent: "space-between", 
                              alignItems: "center",
                              padding: "var(--space-sm)",
                              borderRadius: "var(--radius-md)",
                              background: item.available ? "transparent" : "var(--bg-tertiary)",
                              opacity: item.available ? 1 : 0.6
                            }}
                          >
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: "600", marginBottom: "var(--space-xs)" }}>
                                {item.name}
                              </div>
                              {item.description && (
                                <div className="text-muted" style={{ fontSize: "var(--font-size-sm)" }}>
                                  {item.description}
                                </div>
                              )}
                              <div style={{ fontWeight: "600", color: "var(--primary)" }}>
                                ₹{item.price}
                              </div>
                            </div>
                            <button 
                              className="btn btn-primary btn-sm"
                              onClick={() => addToCart(item)}
                              disabled={!item.available}
                            >
                              Add
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Cart */}
                <div className="card">
                  <div className="card-header">
                    <h3>Your Cart</h3>
                    <p className="text-muted">{cart.length} items</p>
                  </div>
                  <div className="card-body">
                    {cart.length === 0 ? (
                      <p className="text-muted">Your cart is empty</p>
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
                              <div>
                                <div style={{ fontWeight: "600" }}>
                                  {cartItem.item.name}
                                </div>
                                <div className="text-muted" style={{ fontSize: "var(--font-size-sm)" }}>
                                  ₹{cartItem.item.price} × {cartItem.qty}
                                </div>
                              </div>
                              <div style={{ display: "flex", alignItems: "center", gap: "var(--space-sm)" }}>
                                <button
                                  className="btn btn-sm"
                                  onClick={() => updateQuantity(cartItem.item.id, cartItem.qty - 1)}
                                  style={{ padding: "var(--space-xs)", minWidth: "2rem" }}
                                >
                                  -
                                </button>
                                <span style={{ minWidth: "1.5rem", textAlign: "center" }}>
                                  {cartItem.qty}
                                </span>
                                <button
                                  className="btn btn-sm"
                                  onClick={() => updateQuantity(cartItem.item.id, cartItem.qty + 1)}
                                  style={{ padding: "var(--space-xs)", minWidth: "2rem" }}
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
                            onClick={placeOrder}
                          >
                            Place Order
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="card text-center">
                <div style={{ fontSize: "3rem", marginBottom: "var(--space-md)" }}>🍽️</div>
                <h3 style={{ marginBottom: "var(--space-sm)" }}>Select a Restaurant</h3>
                <p className="text-muted">
                  Choose a restaurant from the list to view their menu and place an order
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Orders Tab */
        <div>
          <h2 style={{ marginBottom: "var(--space-lg)" }}>Recent Orders</h2>
          {orders.length === 0 ? (
            <div className="card text-center">
              <div style={{ fontSize: "3rem", marginBottom: "var(--space-md)" }}>📦</div>
              <h3 style={{ marginBottom: "var(--space-sm)" }}>No Orders Yet</h3>
              <p className="text-muted">
                Start ordering from campus restaurants to see your order history here
              </p>
              <button 
                className="btn btn-primary"
                onClick={() => setActiveTab('restaurants')}
                style={{ marginTop: "var(--space-md)" }}
              >
                Browse Restaurants
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {orders.map(order => (
                <div key={order.id} className="card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div style={{ flex: 1 }}>
                      <h3 style={{ marginBottom: "var(--space-xs)" }}>{order.restaurantName}</h3>
                      <p className="text-muted" style={{ marginBottom: "var(--space-sm)" }}>
                        Order #{order.id.slice(-8)}
                      </p>
                      <div style={{ marginBottom: "var(--space-sm)" }}>
                        {order.items.map((item, index) => (
                          <span key={index} style={{ fontSize: "var(--font-size-sm)" }}>
                            {item.name} × {item.qty}
                            {index < order.items.length - 1 && ", "}
                          </span>
                        ))}
                      </div>
                      <div style={{ fontWeight: "600", color: "var(--primary)" }}>
                        ₹{order.total}
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      {getStatusBadge(order.status)}
                      <div className="text-muted" style={{ fontSize: "var(--font-size-sm)", marginTop: "var(--space-xs)" }}>
                        {new Date(order.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
