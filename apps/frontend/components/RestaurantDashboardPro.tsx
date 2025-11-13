"use client";

import { useState, useEffect } from "react";
import { collection, addDoc, getDocs, doc, updateDoc, query, where, onSnapshot, orderBy } from "firebase/firestore";
import { db, auth } from "../lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { useRouter } from "next/navigation";
import HybridLocationPicker from "./HybridLocationPicker";
import { sendRegistrationConfirmation } from "../lib/sms";
import Link from "next/link";

type Restaurant = {
  id: string;
  name: string;
  address: string;
  phone?: string;
  ownerId?: string;
  coordinates?: { lat: number; lng: number };
  location?: string;
  paymentDetails?: {
    method: 'upi' | 'bank' | 'both';
    upi?: { id: string; verified: boolean } | null;
    bank?: {
      accountNumber: string;
      ifscCode: string;
      bankName: string;
      accountHolderName: string;
      verified: boolean;
    } | null;
  };
};

type MenuItem = {
  id: string;
  name: string;
  price: number;
  available: boolean;
  description?: string;
};

type Order = {
  id: string;
  restaurantId: string;
  restaurantName: string;
  customerPhone: string;
  items: Array<{ name: string; qty: number; price: number }>;
  total: number;
  status: string;
  createdAt: any;
  pickupLocation: { address: string; lat: number; lng: number };
  payment: { method: string; status: string };
};

function OrdersSection({ selectedRestaurant }: { selectedRestaurant: Restaurant | null }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selectedRestId, setSelectedRestId] = useState<string>('');

  // Load user's restaurants
  useEffect(() => {
    const loadRestaurants = async () => {
      const currentUser = auth.currentUser;
      if (!currentUser) return;
      
      try {
        const snap = await getDocs(collection(db, "restaurants"));
        const data = snap.docs
          .map(d => ({ id: d.id, ...d.data() } as Restaurant))
          .filter(r => r.ownerId === currentUser.uid);
        setRestaurants(data);
        
        // Auto-select first restaurant if available
        if (data.length > 0 && !selectedRestId) {
          setSelectedRestId(data[0].id);
        }
      } catch (error) {
        console.error("Error loading restaurants:", error);
      }
    };
    
    loadRestaurants();
  }, []);

  useEffect(() => {
    if (!selectedRestId) {
      setOrders([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    
    // Real-time listener for orders
    const q = query(
      collection(db, 'orders'),
      where('restaurantId', '==', selectedRestId),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const ordersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Order[];
      setOrders(ordersData);
      setLoading(false);
    }, (error) => {
      console.error('Error fetching orders:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [selectedRestId]);

  const selectedRestaurantData = restaurants.find(r => r.id === selectedRestId);

  if (restaurants.length === 0) {
    return (
      <div style={{ background: 'white', borderRadius: '8px', padding: '3rem', textAlign: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '0.5rem' }}>No Restaurants</h2>
        <p style={{ color: '#6b7280' }}>Please register a restaurant first to view orders</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div style={{ background: 'white', borderRadius: '8px', padding: '3rem', textAlign: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p>Loading orders...</p>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div style={{ background: 'white', borderRadius: '8px', padding: '3rem', textAlign: 'center', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '0.5rem' }}>No Orders Yet</h2>
        <p style={{ color: '#6b7280' }}>Orders for {selectedRestaurantData?.name || 'this restaurant'} will appear here</p>
      </div>
    );
  }

  return (
    <div style={{ background: 'white', borderRadius: '8px', padding: '2rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
      <div style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 'bold', marginBottom: '1rem' }}>
          Restaurant Orders
        </h2>
        
        {/* Restaurant Selector */}
        <div style={{ marginBottom: '1rem' }}>
          <label style={{ display: 'block', fontWeight: '500', marginBottom: '0.5rem', color: '#374151' }}>
            Select Restaurant:
          </label>
          <select
            value={selectedRestId}
            onChange={(e) => setSelectedRestId(e.target.value)}
            style={{
              width: '100%',
              maxWidth: '400px',
              padding: '0.75rem',
              border: '2px solid #e5e7eb',
              borderRadius: '8px',
              fontSize: '1rem',
              fontWeight: '500',
              backgroundColor: 'white',
              cursor: 'pointer'
            }}
          >
            {restaurants.map((rest) => (
              <option key={rest.id} value={rest.id}>
                {rest.name}
              </option>
            ))}
          </select>
        </div>
        
        {selectedRestaurantData && (
          <p style={{ fontSize: '0.875rem', color: '#6b7280' }}>
            Viewing orders for: <strong>{selectedRestaurantData.name}</strong>
          </p>
        )}
      </div>
      
      <div style={{ display: 'grid', gap: '1rem' }}>
        {orders.map((order) => (
          <div key={order.id} style={{
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            padding: '1.5rem',
            background: '#f9fafb'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ fontWeight: '600', fontSize: '1.125rem', marginBottom: '0.25rem' }}>
                  Order #{order.id.slice(-8).toUpperCase()}
                </h3>
                <p style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                  {new Date(order.createdAt).toLocaleString('en-IN')}
                </p>
              </div>
              <span style={{
                padding: '0.25rem 0.75rem',
                borderRadius: '9999px',
                fontSize: '0.875rem',
                fontWeight: '600',
                backgroundColor: order.status === 'delivered' ? '#dcfce7' : order.status === 'ready' ? '#f3e8ff' : order.status === 'preparing' ? '#fed7aa' : order.status === 'confirmed' ? '#dbeafe' : '#f3f4f6',
                color: order.status === 'delivered' ? '#166534' : order.status === 'ready' ? '#6b21a8' : order.status === 'preparing' ? '#9a3412' : order.status === 'confirmed' ? '#1e40af' : '#374151'
              }}>
                {order.status}
              </span>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <p style={{ fontWeight: '500', marginBottom: '0.5rem' }}>Items:</p>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {order.items.map((item, idx) => (
                  <li key={idx} style={{ fontSize: '0.875rem', color: '#374151', marginBottom: '0.25rem' }}>
                    {item.name} × {item.qty} - ₹{item.price * item.qty}
                  </li>
                ))}
              </ul>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1rem', borderTop: '1px solid #e5e7eb' }}>
              <div>
                <p style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                  Customer: +91 {order.customerPhone}
                </p>
                <p style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                  Payment: {order.payment?.method === 'cash_on_delivery' ? 'Cash on Delivery' : 'Bank Transfer'}
                </p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontSize: '1.25rem', fontWeight: 'bold', color: '#111827' }}>
                  ₹{order.total}
                </p>
                <Link
                  href={`/orders/${order.id}`}
                  style={{
                    fontSize: '0.875rem',
                    color: '#2563eb',
                    textDecoration: 'none',
                    fontWeight: '500'
                  }}
                >
                  View Details
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function RestaurantDashboardPro() {
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [coordinates, setCoordinates] = useState<{ lat: number; lng: number } | null>(null);
  const [locationAddress, setLocationAddress] = useState("");
  
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'bank' | 'both'>('upi');
  const [upiId, setUpiId] = useState("");
  const [bankAccountNumber, setBankAccountNumber] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountHolderName, setAccountHolderName] = useState("");
  
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selectedRest, setSelectedRest] = useState<Restaurant | null>(null);
  const [menuName, setMenuName] = useState("");
  const [menuPrice, setMenuPrice] = useState("");
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'restaurants' | 'menu' | 'orders'>('restaurants');
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        setLoading(false);
        await loadRestaurants();
      } else {
        setUser(null);
        setLoading(false);
        router.push('/login');
      }
    });
    return () => unsubscribe();
  }, [router]);

  const loadRestaurants = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;
    
    try {
      const snap = await getDocs(collection(db, "restaurants"));
      const data = snap.docs
        .map(d => ({ id: d.id, ...d.data() } as Restaurant))
        .filter(r => r.ownerId === currentUser.uid);
      setRestaurants(data);
    } catch (error) {
      console.error("Error loading restaurants:", error);
    }
  };

  const registerRestaurant = async () => {
    if (!user) return alert("Please log in");
    if (!name.trim() || !address.trim() || phone.length !== 10 || !coordinates) {
      return alert("Please complete all required fields");
    }

    if (paymentMethod === 'upi' && !upiId.trim()) return alert("UPI ID required");
    if (paymentMethod === 'bank' && (!bankAccountNumber.trim() || !ifscCode.trim() || !bankName.trim() || !accountHolderName.trim())) {
      return alert("Complete bank details required");
    }
    if (paymentMethod === 'both' && (!upiId.trim() || !bankAccountNumber.trim() || !ifscCode.trim() || !bankName.trim() || !accountHolderName.trim())) {
      return alert("Complete all payment details");
    }

    try {
      const restaurantData = {
        name: name.trim(),
        address: address.trim(),
        phone: phone.trim(),
        coordinates,
        location: locationAddress,
        ownerId: user.uid,
        ownerEmail: user.email,
        paymentSetupComplete: true,
        paymentDetails: {
          method: paymentMethod,
          upi: (paymentMethod === 'upi' || paymentMethod === 'both') ? { id: upiId.trim(), verified: false } : null,
          bank: (paymentMethod === 'bank' || paymentMethod === 'both') ? {
            accountNumber: bankAccountNumber.trim(),
            ifscCode: ifscCode.toUpperCase().trim(),
            bankName: bankName.trim(),
            accountHolderName: accountHolderName.trim(),
            verified: false
          } : null
        },
        createdAt: new Date().toISOString()
      };

      await addDoc(collection(db, "restaurants"), restaurantData);
      alert("Restaurant registered successfully");
      
      setName("");
      setAddress("");
      setPhone("");
      setCoordinates(null);
      setLocationAddress("");
      setPaymentMethod('upi');
      setUpiId("");
      setBankAccountNumber("");
      setIfscCode("");
      setBankName("");
      setAccountHolderName("");
      
      await loadRestaurants();
    } catch (error) {
      console.error("Error:", error);
      alert("Registration failed");
    }
  };

  const loadMenuItems = async (restaurantId: string) => {
    try {
      const snap = await getDocs(collection(db, "restaurants", restaurantId, "menuItems"));
      setMenuItems(snap.docs.map(d => ({ id: d.id, ...d.data() } as MenuItem)));
    } catch (error) {
      console.error("Error loading menu:", error);
    }
  };

  const addMenuItem = async () => {
    if (!selectedRest || !menuName.trim() || !menuPrice) return alert("Complete all fields");
    try {
      await addDoc(collection(db, "restaurants", selectedRest.id, "menuItems"), {
        name: menuName.trim(),
        price: parseFloat(menuPrice),
        available: true,
        createdAt: new Date().toISOString()
      });
      setMenuName("");
      setMenuPrice("");
      loadMenuItems(selectedRest.id);
    } catch (error) {
      alert("Failed to add item");
    }
  };

  const toggleMenuItemAvailability = async (itemId: string, available: boolean) => {
    if (!selectedRest) return;
    try {
      await updateDoc(doc(db, "restaurants", selectedRest.id, "menuItems", itemId), { available: !available });
      loadMenuItems(selectedRest.id);
    } catch (error) {
      alert("Failed to update");
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '3rem', textAlign: 'center' }}>
        <div style={{ display: 'inline-block', width: '40px', height: '40px', border: '3px solid #f3f3f3', borderTop: '3px solid #3498db', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
        <p style={{ marginTop: '1rem', color: '#666' }}>Loading...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div style={{ padding: '3rem', textAlign: 'center' }}>
        <h2>Authentication Required</h2>
        <button onClick={() => router.push('/login')} style={{ marginTop: '1rem', padding: '0.5rem 1.5rem', background: '#003366', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
          Login
        </button>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: '#f5f7fa' }}>
      {/* Header */}
      <div style={{ background: 'white', borderBottom: '1px solid #e5e7eb', padding: '1.5rem 0' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 1.5rem' }}>
          <h1 style={{ fontSize: '1.875rem', fontWeight: '700', color: '#111827', margin: 0 }}>Restaurant Dashboard</h1>
          <p style={{ color: '#6b7280', marginTop: '0.25rem' }}>Manage restaurants, menus, and orders</p>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ background: 'white', borderBottom: '1px solid #e5e7eb' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 1.5rem', display: 'flex', gap: '2rem' }}>
          {['restaurants', 'menu', 'orders'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as any)}
              style={{
                padding: '1rem 0',
                border: 'none',
                background: 'none',
                borderBottom: activeTab === tab ? '2px solid #3b82f6' : '2px solid transparent',
                color: activeTab === tab ? '#3b82f6' : '#6b7280',
                fontWeight: activeTab === tab ? '600' : '400',
                cursor: 'pointer',
                textTransform: 'capitalize'
              }}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem 1.5rem' }}>
        
        {activeTab === 'restaurants' && (
          <div>
            {/* Registration Form */}
            <div style={{ background: 'white', borderRadius: '8px', padding: '2rem', marginBottom: '2rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1.5rem' }}>Register New Restaurant</h2>
              
              <div style={{ maxWidth: '600px' }}>
                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>Restaurant Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter restaurant name"
                    style={{ 
                      width: '100%', 
                      padding: '0.875rem 1rem', 
                      border: '2px solid #e5e7eb', 
                      borderRadius: '8px', 
                      fontSize: '1rem',
                      transition: 'all 0.2s',
                      outline: 'none',
                      background: '#ffffff'
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                    onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                  />
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>Address</label>
                  <textarea
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Enter complete address"
                    rows={3}
                    style={{ 
                      width: '100%', 
                      padding: '0.875rem 1rem', 
                      border: '2px solid #e5e7eb', 
                      borderRadius: '8px', 
                      fontSize: '1rem', 
                      resize: 'vertical',
                      transition: 'all 0.2s',
                      outline: 'none',
                      background: '#ffffff',
                      fontFamily: 'inherit'
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                    onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                  />
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>Phone Number</label>
                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    <span style={{ 
                      padding: '0.875rem 1rem', 
                      border: '2px solid #e5e7eb', 
                      borderRadius: '8px', 
                      background: '#f9fafb',
                      fontWeight: '500',
                      color: '#6b7280'
                    }}>+91</span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                      placeholder="10-digit number"
                      maxLength={10}
                      style={{ 
                        flex: 1, 
                        padding: '0.875rem 1rem', 
                        border: '2px solid #e5e7eb', 
                        borderRadius: '8px', 
                        fontSize: '1rem',
                        transition: 'all 0.2s',
                        outline: 'none',
                        background: '#ffffff'
                      }}
                      onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                      onBlur={(e) => e.target.style.borderColor = '#e5e7eb'}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>Location</label>
                  <div style={{ 
                    border: '2px solid #e5e7eb', 
                    borderRadius: '8px', 
                    padding: '1.25rem',
                    background: '#ffffff'
                  }}>
                    <HybridLocationPicker
                      onLocationSelect={(location) => {
                        setCoordinates({ lat: location.lat, lng: location.lng });
                        setLocationAddress(location.address);
                      }}
                      initialLocation={coordinates || undefined}
                    />
                  </div>
                </div>

                {/* Payment Method */}
                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', marginBottom: '0.5rem', color: '#374151' }}>Payment Method</label>
                  <div style={{ display: 'flex', gap: '0.75rem' }}>
                    {['upi', 'bank', 'both'].map(method => (
                      <label 
                        key={method} 
                        style={{ 
                          flex: 1, 
                          padding: '1rem', 
                          border: paymentMethod === method ? '2px solid #3b82f6' : '2px solid #e5e7eb', 
                          borderRadius: '8px', 
                          cursor: 'pointer', 
                          textAlign: 'center', 
                          background: paymentMethod === method ? '#eff6ff' : 'white',
                          transition: 'all 0.2s',
                          boxShadow: paymentMethod === method ? '0 0 0 3px rgba(59, 130, 246, 0.1)' : 'none'
                        }}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={method}
                          checked={paymentMethod === method}
                          onChange={(e) => setPaymentMethod(e.target.value as any)}
                          style={{ display: 'none' }}
                        />
                        <span style={{ textTransform: 'uppercase', fontWeight: '600', fontSize: '0.875rem', color: paymentMethod === method ? '#3b82f6' : '#6b7280' }}>{method}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* UPI Details */}
                {(paymentMethod === 'upi' || paymentMethod === 'both') && (
                  <div style={{ marginBottom: '1.5rem', padding: '1.25rem', background: '#f0f9ff', borderRadius: '8px', border: '1px solid #bfdbfe' }}>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', marginBottom: '0.5rem', color: '#1e40af' }}>UPI ID</label>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="yourname@paytm"
                      style={{ 
                        width: '100%', 
                        padding: '0.875rem 1rem', 
                        border: '2px solid #bfdbfe', 
                        borderRadius: '8px', 
                        fontSize: '1rem',
                        transition: 'all 0.2s',
                        outline: 'none',
                        background: '#ffffff'
                      }}
                      onFocus={(e) => e.target.style.borderColor = '#3b82f6'}
                      onBlur={(e) => e.target.style.borderColor = '#bfdbfe'}
                    />
                  </div>
                )}

                {/* Bank Details */}
                {(paymentMethod === 'bank' || paymentMethod === 'both') && (
                  <div style={{ marginBottom: '1.5rem', padding: '1.25rem', background: '#f0fdf4', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
                    <h4 style={{ fontSize: '0.875rem', fontWeight: '600', marginBottom: '1rem', color: '#166534' }}>Bank Account Details</h4>
                    <div style={{ display: 'grid', gap: '1rem' }}>
                      <input
                        type="text"
                        value={accountHolderName}
                        onChange={(e) => setAccountHolderName(e.target.value)}
                        placeholder="Account Holder Name"
                        style={{ 
                          padding: '0.875rem 1rem', 
                          border: '2px solid #bbf7d0', 
                          borderRadius: '8px', 
                          fontSize: '1rem',
                          transition: 'all 0.2s',
                          outline: 'none',
                          background: '#ffffff'
                        }}
                        onFocus={(e) => e.target.style.borderColor = '#22c55e'}
                        onBlur={(e) => e.target.style.borderColor = '#bbf7d0'}
                      />
                      <input
                        type="text"
                        value={bankAccountNumber}
                        onChange={(e) => setBankAccountNumber(e.target.value.replace(/\D/g, ""))}
                        placeholder="Account Number"
                        style={{ 
                          padding: '0.875rem 1rem', 
                          border: '2px solid #bbf7d0', 
                          borderRadius: '8px', 
                          fontSize: '1rem',
                          transition: 'all 0.2s',
                          outline: 'none',
                          background: '#ffffff'
                        }}
                        onFocus={(e) => e.target.style.borderColor = '#22c55e'}
                        onBlur={(e) => e.target.style.borderColor = '#bbf7d0'}
                      />
                      <input
                        type="text"
                        value={ifscCode}
                        onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                        placeholder="IFSC Code"
                        maxLength={11}
                        style={{ 
                          padding: '0.875rem 1rem', 
                          border: '2px solid #bbf7d0', 
                          borderRadius: '8px', 
                          fontSize: '1rem',
                          transition: 'all 0.2s',
                          outline: 'none',
                          background: '#ffffff'
                        }}
                        onFocus={(e) => e.target.style.borderColor = '#22c55e'}
                        onBlur={(e) => e.target.style.borderColor = '#bbf7d0'}
                      />
                      <select
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        style={{ 
                          padding: '0.875rem 1rem', 
                          border: '2px solid #bbf7d0', 
                          borderRadius: '8px', 
                          fontSize: '1rem',
                          transition: 'all 0.2s',
                          outline: 'none',
                          background: '#ffffff',
                          cursor: 'pointer'
                        }}
                        onFocus={(e) => e.target.style.borderColor = '#22c55e'}
                        onBlur={(e) => e.target.style.borderColor = '#bbf7d0'}
                      >
                        <option value="">Select Bank</option>
                        <option value="State Bank of India">State Bank of India</option>
                        <option value="HDFC Bank">HDFC Bank</option>
                        <option value="ICICI Bank">ICICI Bank</option>
                        <option value="Axis Bank">Axis Bank</option>
                        <option value="Punjab National Bank">Punjab National Bank</option>
                        <option value="Bank of Baroda">Bank of Baroda</option>
                        <option value="Canara Bank">Canara Bank</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>
                )}

                <button
                  onClick={registerRestaurant}
                  style={{ 
                    width: '100%', 
                    padding: '1rem', 
                    background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)', 
                    color: 'white', 
                    border: 'none', 
                    borderRadius: '8px', 
                    fontSize: '1rem', 
                    fontWeight: '600', 
                    cursor: 'pointer',
                    boxShadow: '0 4px 6px -1px rgba(59, 130, 246, 0.3), 0 2px 4px -1px rgba(59, 130, 246, 0.2)',
                    transition: 'all 0.2s'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-1px)';
                    e.currentTarget.style.boxShadow = '0 6px 8px -1px rgba(59, 130, 246, 0.4), 0 4px 6px -1px rgba(59, 130, 246, 0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(59, 130, 246, 0.3), 0 2px 4px -1px rgba(59, 130, 246, 0.2)';
                  }}
                >
                  Register Restaurant
                </button>
              </div>
            </div>

            {/* Restaurants List */}
            {restaurants.length > 0 && (
              <div style={{ background: 'white', borderRadius: '8px', padding: '2rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1.5rem' }}>Your Restaurants</h2>
                <div style={{ display: 'grid', gap: '1rem' }}>
                  {restaurants.map(rest => (
                    <div key={rest.id} style={{ padding: '1.5rem', border: '1px solid #e5e7eb', borderRadius: '6px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                        <div>
                          <h3 style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '0.5rem' }}>{rest.name}</h3>
                          <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>{rest.address}</p>
                          <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>+91 {rest.phone}</p>
                        </div>
                        <button
                          onClick={() => {
                            setSelectedRest(rest);
                            setActiveTab('menu');
                            loadMenuItems(rest.id);
                          }}
                          style={{ padding: '0.5rem 1rem', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                        >
                          Manage Menu
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'menu' && (
          <div>
            {!selectedRest ? (
              <div style={{ background: 'white', borderRadius: '8px', padding: '2rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: '600', marginBottom: '1.5rem' }}>Select Restaurant</h2>
                
                {restaurants.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '2rem' }}>
                    <p style={{ color: '#6b7280', marginBottom: '1rem' }}>No restaurants registered yet</p>
                    <button onClick={() => setActiveTab('restaurants')} style={{ padding: '0.5rem 1.5rem', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
                      Register Restaurant
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gap: '1rem' }}>
                    {restaurants.map(rest => (
                      <div key={rest.id} style={{ padding: '1.5rem', border: '2px solid #e5e7eb', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <h3 style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '0.5rem' }}>{rest.name}</h3>
                          <p style={{ color: '#6b7280', fontSize: '0.875rem' }}>{rest.address}</p>
                        </div>
                        <button
                          onClick={() => {
                            setSelectedRest(rest);
                            loadMenuItems(rest.id);
                          }}
                          style={{ padding: '0.75rem 1.5rem', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: '600' }}
                        >
                          Manage Menu
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div style={{ background: 'white', borderRadius: '8px', padding: '2rem', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: '600' }}>{selectedRest.name} - Menu</h2>
                  <button onClick={() => setSelectedRest(null)} style={{ padding: '0.5rem 1rem', background: '#f3f4f6', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
                    Back
                  </button>
                </div>

                <div style={{ marginBottom: '2rem', padding: '1.5rem', background: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)', borderRadius: '8px', border: '1px solid #bae6fd' }}>
                  <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '1rem', color: '#0c4a6e' }}>Add Menu Item</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr auto', gap: '0.75rem', alignItems: 'end' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', marginBottom: '0.375rem', color: '#0369a1' }}>Item Name</label>
                      <input
                        type="text"
                        value={menuName}
                        onChange={(e) => setMenuName(e.target.value)}
                        placeholder="e.g., Margherita Pizza"
                        style={{ 
                          width: '100%',
                          padding: '0.875rem 1rem', 
                          border: '2px solid #bae6fd', 
                          borderRadius: '8px', 
                          fontSize: '1rem',
                          transition: 'all 0.2s',
                          outline: 'none',
                          background: '#ffffff'
                        }}
                        onFocus={(e) => e.target.style.borderColor = '#0ea5e9'}
                        onBlur={(e) => e.target.style.borderColor = '#bae6fd'}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '600', marginBottom: '0.375rem', color: '#0369a1' }}>Price (₹)</label>
                      <input
                        type="number"
                        value={menuPrice}
                        onChange={(e) => setMenuPrice(e.target.value)}
                        placeholder="0"
                        style={{ 
                          width: '100%',
                          padding: '0.875rem 1rem', 
                          border: '2px solid #bae6fd', 
                          borderRadius: '8px', 
                          fontSize: '1rem',
                          transition: 'all 0.2s',
                          outline: 'none',
                          background: '#ffffff'
                        }}
                        onFocus={(e) => e.target.style.borderColor = '#0ea5e9'}
                        onBlur={(e) => e.target.style.borderColor = '#bae6fd'}
                      />
                    </div>
                    <button
                      onClick={addMenuItem}
                      style={{ 
                        padding: '0.875rem 1.5rem', 
                        background: 'linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)', 
                        color: 'white', 
                        border: 'none', 
                        borderRadius: '8px', 
                        cursor: 'pointer', 
                        whiteSpace: 'nowrap',
                        fontWeight: '600',
                        boxShadow: '0 2px 4px rgba(14, 165, 233, 0.3)',
                        transition: 'all 0.2s'
                      }}
                      onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-1px)'}
                      onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                    >
                      Add Item
                    </button>
                  </div>
                </div>

                <div>
                  <h3 style={{ fontSize: '1rem', fontWeight: '600', marginBottom: '1rem' }}>Menu Items ({menuItems.length})</h3>
                  {menuItems.length === 0 ? (
                    <p style={{ color: '#6b7280', textAlign: 'center', padding: '2rem' }}>No menu items yet</p>
                  ) : (
                    <div style={{ display: 'grid', gap: '0.75rem' }}>
                      {menuItems.map(item => (
                        <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', border: '1px solid #e5e7eb', borderRadius: '6px' }}>
                          <div>
                            <span style={{ fontWeight: '500' }}>{item.name}</span>
                            <span style={{ marginLeft: '1rem', color: '#6b7280' }}>₹{item.price}</span>
                            <span style={{ marginLeft: '1rem', fontSize: '0.875rem', color: item.available ? '#10b981' : '#ef4444' }}>
                              {item.available ? 'Available' : 'Unavailable'}
                            </span>
                          </div>
                          <button
                            onClick={() => toggleMenuItemAvailability(item.id, item.available)}
                            style={{ padding: '0.5rem 1rem', background: item.available ? '#fee2e2' : '#d1fae5', color: item.available ? '#dc2626' : '#059669', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '0.875rem' }}
                          >
                            {item.available ? 'Disable' : 'Enable'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'orders' && (
          <OrdersSection selectedRestaurant={selectedRest} />
        )}
      </div>
    </div>
  );
}
