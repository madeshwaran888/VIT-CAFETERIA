"use client";

import { useState, useEffect } from "react";
import { collection, addDoc, getDocs, doc, updateDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../lib/firebase";
import { useRouter } from "next/navigation";


// Import the simple location picker that doesn't have map initialization issues
import SimpleLocationPicker from "./SimpleLocationPicker";
import { sendRegistrationConfirmation } from "../lib/sms";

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
    upi?: {
      id: string;
      verified: boolean;
    } | null;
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
  userId?: string;
  restaurantId: string;
  restaurantName: string;
  items: Array<{ id: string; name: string; price: number; qty: number }>;
  total: number;
  status: string;
  createdAt: string;
  payment: { method: string; status: string };
};

export default function RestaurantDashboardComponent() {
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [coordinates, setCoordinates] = useState<{ lat: number; lng: number } | null>(null);
  const [locationAddress, setLocationAddress] = useState("");

  // Payment Details State
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'bank' | 'both'>('upi');
  const [upiId, setUpiId] = useState("");
  const [bankAccountNumber, setBankAccountNumber] = useState("");
  const [ifscCode, setIfscCode] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountHolderName, setAccountHolderName] = useState("");

  // Multi-step state
  const [showPaymentSetup, setShowPaymentSetup] = useState(false);
  const [pendingRestaurantId, setPendingRestaurantId] = useState<string | null>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selectedRest, setSelectedRest] = useState<Restaurant | null>(null);
  const [menuName, setMenuName] = useState("");
  const [menuPrice, setMenuPrice] = useState("");
  const [menuDescription, setMenuDescription] = useState("");
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'restaurants' | 'menu' | 'orders'>('restaurants');
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const router = useRouter();

  // Function to load restaurants for the current user
  const loadRestaurants = async () => {
    if (!user) {
      console.log("❌ No user available for loading restaurants");
      return;
    }

    try {
      console.log("🔄 Loading restaurants for user:", user.email, "UID:", user.uid);
      const restaurantsSnap = await getDocs(collection(db, "restaurants"));
      console.log("📊 Total restaurants in database:", restaurantsSnap.docs.length);
      
      const allRestaurants = restaurantsSnap.docs.map(doc => {
        const data = doc.data();
        console.log("🏪 Restaurant found:", { id: doc.id, name: data.name, ownerId: data.ownerId });
        return { id: doc.id, ...data } as Restaurant;
      });
      
      const userRestaurants = allRestaurants.filter(restaurant => restaurant.ownerId === user.uid);
      console.log("✅ User's restaurants:", userRestaurants);
      console.log("📈 Setting restaurants count:", userRestaurants.length);
      
      setRestaurants(userRestaurants);
      
      // Force a re-render by logging the state
      setTimeout(() => {
        console.log("🔍 Current restaurants state after update:", userRestaurants.length);
      }, 100);
      
    } catch (error) {
      console.error("❌ Error loading restaurants:", error);
      setRestaurants([]);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      console.log("Auth state changed:", currentUser ? "User logged in" : "No user");

      if (currentUser) {
        console.log("User UID:", currentUser.uid);
        console.log("User email:", currentUser.email);
        setUser(currentUser);

        // Load user's restaurants
        setLoading(false);
        // Load restaurants after user is set
        setTimeout(() => loadRestaurants(), 100);
      } else {
        console.log("No user, redirecting to login");
        setUser(null);
        setLoading(false);
        router.push('/login');
      }
    });

    return () => unsubscribe();
  }, [router]);

  const registerRestaurant = async () => {
    console.log("🚀 Register button clicked!");
    console.log("Current form state:", {
      name: name.trim(),
      address: address.trim(),
      phone,
      coordinates,
      paymentMethod,
      upiId: upiId.trim(),
      bankAccountNumber: bankAccountNumber.trim(),
      ifscCode: ifscCode.trim(),
      bankName: bankName.trim(),
      accountHolderName: accountHolderName.trim()
    });

    if (!user) {
      console.error("❌ No user found");
      alert("Please log in to register a restaurant");
      router.push('/login');
      return;
    }

    console.log("✅ User authenticated:", user.email);

    // Validation checks with detailed logging
    if (!name.trim()) {
      console.error("❌ Restaurant name missing");
      return alert("Restaurant name is required");
    }
    if (!address.trim()) {
      console.error("❌ Restaurant address missing");
      return alert("Restaurant address is required");
    }
    if (!phone.trim()) {
      console.error("❌ Phone number missing");
      return alert("Phone number is required");
    }
    if (phone.length !== 10 || !/^\d{10}$/.test(phone)) {
      console.error("❌ Invalid phone number:", phone);
      return alert("Phone number must be exactly 10 digits");
    }
    if (!coordinates) {
      console.error("❌ Location not selected");
      return alert("Please select a location on the map");
    }

    // Payment validation
    if (paymentMethod === 'upi' && !upiId.trim()) {
      console.error("❌ UPI ID missing");
      return alert("UPI ID is required");
    }
    if (paymentMethod === 'bank' && (!bankAccountNumber.trim() || !ifscCode.trim() || !bankName.trim() || !accountHolderName.trim())) {
      console.error("❌ Bank details incomplete");
      return alert("All bank details are required");
    }
    if (paymentMethod === 'both' && (!upiId.trim() || !bankAccountNumber.trim() || !ifscCode.trim() || !bankName.trim() || !accountHolderName.trim())) {
      console.error("❌ Both payment methods incomplete");
      return alert("Both UPI and bank details are required");
    }

    console.log("✅ All validations passed, proceeding with registration...");

    try {
      console.log("🔄 Attempting to register restaurant...");

      const restaurantData = {
        name: name.trim(),
        address: address.trim(),
        phone: phone.trim(),
        coordinates: coordinates,
        location: locationAddress,
        ownerId: user.uid,
        ownerEmail: user.email,
        paymentSetupComplete: true, // Set to true since we're collecting payment details upfront
        paymentDetails: {
          method: paymentMethod,
          upi: paymentMethod === 'upi' || paymentMethod === 'both' ? {
            id: upiId.trim(),
            verified: false
          } : null,
          bank: paymentMethod === 'bank' || paymentMethod === 'both' ? {
            accountNumber: bankAccountNumber.trim(),
            ifscCode: ifscCode.toUpperCase().trim(),
            bankName: bankName.trim(),
            accountHolderName: accountHolderName.trim(),
            verified: false
          } : null
        },
        createdAt: new Date().toISOString()
      };

      console.log("📝 Restaurant data to save:", restaurantData);

      const docRef = await addDoc(collection(db, "restaurants"), restaurantData);
      console.log("✅ Restaurant registered successfully with ID:", docRef.id);

      // Send SMS confirmation
      try {
        console.log("📱 Sending SMS confirmation...");
        const smsResult = await sendRegistrationConfirmation(phone, name.trim());
        if (smsResult.success) {
          console.log("✅ SMS sent successfully");
          alert(`🎉 SUCCESS! Restaurant "${name.trim()}" has been registered successfully!\n\n✅ You'll receive order notifications via SMS and email.\n📱 SMS notifications are active.\n\nYour restaurant is now live and ready to receive orders!`);
        } else {
          console.warn("⚠️ SMS failed:", smsResult.error);
          alert(`🎉 SUCCESS! Restaurant "${name.trim()}" has been registered successfully!\n\n✅ You'll receive email notifications.\n⚠️ SMS setup needs attention.\n\nYour restaurant is now live and ready to receive orders!`);
        }
      } catch (smsError) {
        console.warn("⚠️ SMS notification error:", smsError);
        alert(`🎉 SUCCESS! Restaurant "${name.trim()}" has been registered successfully!\n\n✅ You'll receive email notifications.\n⚠️ SMS setup needs attention.\n\nYour restaurant is now live and ready to receive orders!`);
      }

      // Clear form
      setName("");
      setAddress("");
      setPhone("");
      setCoordinates(null);
      setLocationAddress("");

      // Clear payment details
      setPaymentMethod('upi');
      setUpiId("");
      setBankAccountNumber("");
      setIfscCode("");
      setBankName("");
      setAccountHolderName("");

      console.log("🧹 Form cleared successfully");

      // Show success state
      setRegistrationSuccess(true);

      // Refresh the restaurants list to show the new restaurant
      await loadRestaurants();

      // Show success state and navigate to menu management
      console.log("🎯 Registration complete, switching to menu tab");

      // Wait a moment for the user to see the success message, then switch tabs
      setTimeout(() => {
        setActiveTab('menu');
        setRegistrationSuccess(false); // Reset success state
        console.log("📋 Switched to menu management tab");
      }, 3000);
    } catch (error) {
      console.error("Error registering restaurant:", error);
      alert("Failed to register restaurant. Please try again.");
    }
  };

  const setupPaymentDetails = async () => {
    if (!pendingRestaurantId) return;

    // Validate payment details
    if (paymentMethod === 'upi' || paymentMethod === 'both') {
      if (!upiId.trim()) return alert("UPI ID is required");
      if (!/^[\w.-]+@[\w.-]+$/.test(upiId)) return alert("Please enter a valid UPI ID");
    }
    if (paymentMethod === 'bank' || paymentMethod === 'both') {
      if (!bankAccountNumber.trim()) return alert("Bank account number is required");
      if (!ifscCode.trim()) return alert("IFSC code is required");
      if (!bankName.trim()) return alert("Bank name is required");
      if (!accountHolderName.trim()) return alert("Account holder name is required");
      if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscCode.toUpperCase())) return alert("Please enter a valid IFSC code");
    }

    try {
      const paymentDetails = {
        method: paymentMethod,
        upi: paymentMethod === 'upi' || paymentMethod === 'both' ? {
          id: upiId.trim(),
          verified: false
        } : null,
        bank: paymentMethod === 'bank' || paymentMethod === 'both' ? {
          accountNumber: bankAccountNumber.trim(),
          ifscCode: ifscCode.toUpperCase().trim(),
          bankName: bankName.trim(),
          accountHolderName: accountHolderName.trim(),
          verified: false
        } : null
      };

      // Update restaurant with payment details
      await updateDoc(doc(db, "restaurants", pendingRestaurantId), {
        paymentDetails: paymentDetails,
        paymentSetupComplete: true,
        updatedAt: new Date().toISOString()
      });

      // Send SMS confirmation
      try {
        const smsResult = await sendRegistrationConfirmation(phone, name.trim());
        if (smsResult.success) {
          alert("Payment setup complete! Your restaurant is now live. You'll receive order notifications via SMS and email.");
        } else {
          alert("Payment setup complete! Your restaurant is now live. You'll receive email notifications.");
          console.warn("SMS notification failed:", smsResult.error);
        }
      } catch (smsError) {
        console.warn("SMS notification error:", smsError);
        alert("Payment setup complete! Your restaurant is now live. You'll receive email notifications.");
      }

      // Reset states
      setShowPaymentSetup(false);
      setPendingRestaurantId(null);
      setPaymentMethod('upi');
      setUpiId("");
      setBankAccountNumber("");
      setIfscCode("");
      setBankName("");
      setAccountHolderName("");

      // Refresh restaurants list
      // loadRestaurants(); // You might want to implement this
    } catch (error) {
      console.error("Error setting up payment details:", error);
      alert("Failed to setup payment details. Please try again.");
    }
  };

  const loadMenuItems = async (restaurantId: string) => {
    try {
      const menuSnap = await getDocs(collection(db, "restaurants", restaurantId, "menuItems"));
      const menuData = menuSnap.docs.map(d => ({ id: d.id, ...d.data() } as MenuItem));
      setMenuItems(menuData);
    } catch (error) {
      console.error("Error loading menu items:", error);
      setMenuItems([]);
    }
  };

  const addMenuItem = async () => {
    if (!user) {
      alert("Please log in to add menu items");
      router.push('/login');
      return;
    }

    if (!selectedRest) return alert("Please select a restaurant");
    if (!menuName.trim() || !menuPrice) return alert("Menu name and price are required");

    try {
      await addDoc(collection(db, "restaurants", selectedRest.id, "menuItems"), {
        name: menuName.trim(),
        price: parseFloat(menuPrice),
        description: menuDescription.trim(),
        available: true,
        createdAt: new Date().toISOString()
      });

      alert("Menu item added successfully!");
      setMenuName("");
      setMenuPrice("");
      setMenuDescription("");
      loadMenuItems(selectedRest.id);
    } catch (error) {
      console.error("Error adding menu item:", error);
      alert("Failed to add menu item. Please try again.");
    }
  };

  const toggleMenuItemAvailability = async (itemId: string, available: boolean) => {
    if (!selectedRest) return;

    try {
      await updateDoc(doc(db, "restaurants", selectedRest.id, "menuItems", itemId), {
        available: !available
      });
      loadMenuItems(selectedRest.id);
    } catch (error) {
      console.error("Error updating menu item:", error);
      alert("Failed to update menu item. Please try again.");
    }
  };

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    if (!user) {
      alert("Please log in to update order status");
      router.push('/login');
      return;
    }

    try {
      await updateDoc(doc(db, "orders", orderId), {
        status: newStatus,
        updatedAt: new Date().toISOString()
      });
    } catch (error) {
      console.error("Error updating order status:", error);
      alert("Failed to update order status. Please try again.");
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

  const getNextStatus = (currentStatus: string) => {
    const statusFlow = {
      pending: "confirmed",
      confirmed: "preparing",
      preparing: "ready",
      ready: "delivered"
    };
    return statusFlow[currentStatus as keyof typeof statusFlow] || currentStatus;
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: "2rem 0" }}>
        <div style={{ textAlign: "center" }}>
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p>Loading your dashboard...</p>
          <p style={{ fontSize: "0.875rem", color: "#6b7280", marginTop: "1rem" }}>
            If this takes too long, please refresh the page
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container" style={{ padding: "2rem 0" }}>
        <div style={{ textAlign: "center" }}>
          <h2>Authentication Required</h2>
          <p>Please log in to access the restaurant dashboard.</p>
          <button
            className="btn btn-primary"
            onClick={() => router.push('/login')}
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Restaurant Dashboard</h1>
              <p className="text-gray-600 mt-1">Manage your business efficiently</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">
                ✅ Active
              </div>
              <div className="text-sm text-gray-500">
                Welcome, {user?.email}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8">
            <button
              onClick={() => setActiveTab('restaurants')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === 'restaurants'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              My Restaurants
            </button>
            <button
              onClick={() => setActiveTab('menu')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === 'menu'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              Menu Management
            </button>
            <button
              onClick={() => setActiveTab('orders')}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${activeTab === 'orders'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
            >
              Orders
            </button>
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Success Banner */}
        {registrationSuccess && (
          <div className="mb-8 bg-green-50 border border-green-200 rounded-xl p-6 shadow-lg">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
                  <span className="text-white text-2xl">🎉</span>
                </div>
              </div>
              <div className="ml-4 flex-1">
                <h3 className="text-lg font-semibold text-green-900">
                  Restaurant Registered Successfully!
                </h3>
                <p className="text-green-700 mt-1">
                  Your restaurant is now live and ready to receive orders. Redirecting to menu management...
                </p>
              </div>
              <div className="ml-4">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-green-600"></div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'restaurants' && (
          <div className="space-y-8">
            {!showPaymentSetup ? (
              /* Basic Restaurant Registration */
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="bg-gradient-to-r from-blue-500 to-blue-600 px-6 py-4">
                  <h2 className="text-xl font-semibold text-white flex items-center">
                    <span className="mr-2"></span>
                    Register New Restaurant
                  </h2>
                  <p className="text-blue-100 text-sm mt-1">Step 1: Basic Information</p>
                </div>

                <div className="p-8" style={{ maxWidth: '100%', margin: '0 auto' }}>
                  <div style={{ maxWidth: '768px', margin: '0 auto', padding: '0 1rem' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          Restaurant Name *
                        </label>
                        <div style={{ position: 'relative' }}>
                          <input
                            type="text"
                            style={{
                              width: '100%',
                              maxWidth: '100%',
                              padding: '0.75rem 1rem 0.75rem 3rem',
                              border: name.trim() ? '1px solid #86efac' : '1px solid #d1d5db',
                              borderRadius: '0.5rem',
                              fontSize: '1rem',
                              backgroundColor: name.trim() ? '#f0fdf4' : 'white',
                              transition: 'all 0.2s'
                            }}
                            className="focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            placeholder="Enter your restaurant name (e.g., Pizza Corner, Burger Hub)"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            maxLength={50}
                          />
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <span className="text-gray-400 text-lg"></span>
                          </div>
                          {name.trim() && (
                            <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                              <span className="text-green-500 text-sm">✓</span>
                            </div>
                          )}
                        </div>
                        {name.length > 0 && (
                          <div className="mt-1 text-xs text-gray-500">
                            {name.length}/50 characters
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          Restaurant Address *
                        </label>
                        <div style={{ position: 'relative' }}>
                          <textarea
                            style={{
                              width: '100%',
                              maxWidth: '100%',
                              padding: '0.75rem 1rem 0.75rem 3rem',
                              border: address.trim() ? '1px solid #86efac' : '1px solid #d1d5db',
                              borderRadius: '0.5rem',
                              fontSize: '1rem',
                              backgroundColor: address.trim() ? '#f0fdf4' : 'white',
                              resize: 'none',
                              transition: 'all 0.2s'
                            }}
                            className="focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            placeholder="Enter complete address (e.g., Shop 12, Food Court, Main Building, Ground Floor)"
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            rows={3}
                            maxLength={200}
                          />
                          <div className="absolute top-3 left-0 pl-3 flex items-start pointer-events-none">
                            <span className="text-gray-400 text-lg"></span>
                          </div>
                          {address.trim() && (
                            <div className="absolute top-3 right-0 pr-3 flex items-start">
                              <span className="text-green-500 text-sm">✓</span>
                            </div>
                          )}
                        </div>
                        <div className="mt-1 flex justify-between text-xs text-gray-500">
                          <span>Be specific to help customers find you easily</span>
                          <span>{address.length}/200 characters</span>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          Contact Phone Number *
                        </label>
                        <div className="relative">
                          <div className="flex">
                            <span className={`inline-flex items-center px-4 py-3 border border-r-0 rounded-l-lg font-medium text-sm transition-colors ${phone.length === 10 ? 'border-green-300 bg-green-50 text-green-700' : 'border-gray-300 bg-gray-50 text-gray-600'
                              }`}>
                              🇮🇳 +91
                            </span>
                            <input
                              type="tel"
                              className={`flex-1 px-4 py-3 border rounded-r-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 ${phone.length === 10 ? 'border-green-300 bg-green-50' :
                                phone.length > 0 ? 'border-yellow-300 bg-yellow-50' : 'border-gray-300'
                                }`}
                              placeholder="Enter 10-digit mobile number"
                              value={phone.replace(/(\d{5})(\d{5})/, '$1 $2')}
                              onChange={(e) => {
                                const value = e.target.value.replace(/\D/g, "").slice(0, 10);
                                setPhone(value);
                              }}
                              maxLength={11} // Account for space formatting
                            />
                            {phone.length === 10 && (
                              <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                                <span className="text-green-500 text-sm">✓</span>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="mt-2">
                          {phone.length === 0 ? (
                            <div className="text-xs text-gray-500 flex items-center">
                              <span className="mr-1"></span>
                              This number will be used for order notifications and customer contact
                            </div>
                          ) : phone.length !== 10 ? (
                            <div className="text-sm text-amber-600 flex items-center">
                              <span className="mr-1"></span>
                              Must be exactly 10 digits ({phone.length}/10)
                            </div>
                          ) : (
                            <div className="text-sm text-green-600 flex items-center">
                              <span className="mr-1"></span>
                              Valid phone number - You'll receive SMS notifications here
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Right Column */}
                    <div className="space-y-6">

                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">
                          Location on Campus *
                        </label>
                        <div className={`border rounded-lg p-4 transition-all duration-200 ${coordinates ? 'border-green-300 bg-green-50' : 'border-gray-300 bg-gray-50'
                          }`}>
                          <div className="mb-3">
                            <p className="text-sm text-gray-600 flex items-center">
                              <span className="mr-2"></span>
                              Click on the map to mark your restaurant's exact location
                            </p>
                          </div>
                          <SimpleLocationPicker
                            onLocationSelect={(location) => {
                              setCoordinates({ lat: location.lat, lng: location.lng });
                              setLocationAddress(location.address);
                            }}
                            initialLocation={coordinates || undefined}
                            className="w-full"
                          />
                          {coordinates && (
                            <div className="mt-3 p-3 bg-white rounded-lg border border-green-200">
                              <div className="flex items-start">
                                <span className="text-green-600 mr-2 mt-0.5"></span>
                                <div>
                                  <p className="text-sm font-medium text-green-900">Location Selected</p>
                                  <p className="text-xs text-green-700 mt-1">
                                    Coordinates: {coordinates.lat.toFixed(6)}, {coordinates.lng.toFixed(6)}
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                      </div>
                    </div>
                  </div>

                  {/* Payment Details Section */}
                  <div className="mt-8 bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-xl p-6">
                    <div className="flex items-center mb-4">
                      <span className="text-2xl mr-3"></span>
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">Payment Details</h3>
                        <p className="text-sm text-gray-600">Configure how you'll receive payments</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                      <label className={`cursor-pointer p-5 border-2 rounded-xl transition-all duration-200 hover:shadow-md ${paymentMethod === 'upi'
                        ? 'border-blue-500 bg-blue-50 shadow-lg ring-2 ring-blue-200'
                        : 'border-gray-200 hover:border-blue-300 hover:bg-blue-25'
                        }`}>
                        <input
                          type="radio"
                          name="paymentMethod"
                          value="upi"
                          checked={paymentMethod === 'upi'}
                          onChange={(e) => setPaymentMethod(e.target.value as 'upi')}
                          className="sr-only"
                        />
                        <div className="text-center">

                          <span className="font-semibold text-lg block mb-1">UPI Only</span>
                          {paymentMethod === 'upi' && (
                            <div className="mt-3 text-blue-600 font-medium text-sm">
                              ✓ Selected
                            </div>
                          )}
                        </div>
                      </label>

                      <label className={`cursor-pointer p-5 border-2 rounded-xl transition-all duration-200 hover:shadow-md ${paymentMethod === 'bank'
                        ? 'border-blue-500 bg-blue-50 shadow-lg ring-2 ring-blue-200'
                        : 'border-gray-200 hover:border-blue-300 hover:bg-blue-25'
                        }`}>
                        <input
                          type="radio"
                          name="paymentMethod"
                          value="bank"
                          checked={paymentMethod === 'bank'}
                          onChange={(e) => setPaymentMethod(e.target.value as 'bank')}
                          className="sr-only"
                        />
                        <div className="text-center">

                          <span className="font-semibold text-lg block mb-1">Bank Only</span>

                          {paymentMethod === 'bank' && (
                            <div className="mt-3 text-blue-600 font-medium text-sm">
                              ✓ Selected
                            </div>
                          )}
                        </div>
                      </label>

                      <label className={`cursor-pointer p-5 border-2 rounded-xl transition-all duration-200 hover:shadow-md relative ${paymentMethod === 'both'
                        ? 'border-blue-500 bg-blue-50 shadow-lg ring-2 ring-blue-200'
                        : 'border-gray-200 hover:border-blue-300 hover:bg-blue-25'
                        }`}>
                        <input
                          type="radio"
                          name="paymentMethod"
                          value="both"
                          checked={paymentMethod === 'both'}
                          onChange={(e) => setPaymentMethod(e.target.value as 'both')}
                          className="sr-only"
                        />
                        <div className="absolute -top-2 -right-2 bg-green-500 text-white text-xs px-2 py-1 rounded-full font-medium">
                          RECOMMENDED
                        </div>
                        <div className="text-center">

                          <span className="font-semibold text-lg block mb-1">Both Methods</span>

                          {paymentMethod === 'both' && (
                            <div className="mt-3 text-blue-600 font-medium text-sm">
                              ✓ Selected
                            </div>
                          )}
                        </div>
                      </label>
                    </div>

                    {/* UPI Details */}
                    {(paymentMethod === 'upi' || paymentMethod === 'both') && (
                      <div className="mb-6 p-5 bg-white rounded-lg border border-gray-200 shadow-sm">
                        <div className="flex items-center mb-4">

                          <h4 className="font-semibold text-gray-900">UPI Details</h4>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">UPI ID *</label>
                          <div className="relative">
                            <input
                              type="text"
                              className={`w-full px-4 py-3 pl-12 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 ${upiId && /^[\w.-]+@[\w.-]+$/.test(upiId) ? 'border-green-300 bg-green-50' :
                                upiId ? 'border-red-300 bg-red-50' : 'border-gray-300'
                                }`}
                              placeholder="Enter your UPI ID"
                              value={upiId}
                              onChange={(e) => setUpiId(e.target.value.toLowerCase().trim())}
                            />
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">

                            </div>
                            {upiId && /^[\w.-]+@[\w.-]+$/.test(upiId) && (
                              <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                                <span className="text-green-500 text-sm">✓</span>
                              </div>
                            )}
                          </div>
                          <div className="mt-2">
                            {!upiId ? (
                              <div className="text-xs text-gray-500 flex items-center">

                                Common formats: name@paytm, mobile@ybl, name@oksbi
                              </div>
                            ) : !/^[\w.-]+@[\w.-]+$/.test(upiId) ? (
                              <div className="text-sm text-red-600 flex items-center">

                                Invalid format. Use: yourname@provider (e.g., john@paytm)
                              </div>
                            ) : (
                              <div className="text-sm text-green-600 flex items-center">

                                Valid UPI ID - Customers can pay directly to this ID
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Bank Details */}
                    {(paymentMethod === 'bank' || paymentMethod === 'both') && (
                      <div className="mb-6 p-5 bg-white rounded-lg border border-gray-200 shadow-sm">
                        <div className="flex items-center mb-4">

                          <h4 className="font-semibold text-gray-900">Bank Account Details</h4>
                        </div>
                        <div className="space-y-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Account Holder Name *</label>
                            <div className="relative">
                              <input
                                type="text"
                                className={`w-full px-4 py-3 pl-12 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 ${accountHolderName.trim() ? 'border-green-300 bg-green-50' : 'border-gray-300'
                                  }`}
                                placeholder="Enter full name as per bank account"
                                value={accountHolderName}
                                onChange={(e) => {
                                  const value = e.target.value.replace(/[^a-zA-Z\s]/g, '');
                                  setAccountHolderName(value);
                                }}
                                maxLength={50}
                              />
                              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <span className="text-gray-400 text-lg">👤</span>
                              </div>
                              {accountHolderName.trim() && (
                                <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                                  <span className="text-green-500 text-sm">✓</span>
                                </div>
                              )}
                            </div>
                            <div className="mt-1 text-xs text-gray-500">
                              Must match exactly with your bank account name
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">Account Number *</label>
                              <div className="relative">
                                <input
                                  type="text"
                                  className={`w-full px-4 py-3 pl-12 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 font-mono ${bankAccountNumber.length >= 9 ? 'border-green-300 bg-green-50' :
                                    bankAccountNumber.length > 0 ? 'border-yellow-300 bg-yellow-50' : 'border-gray-300'
                                    }`}
                                  placeholder="Enter bank account number"
                                  value={bankAccountNumber.replace(/(\d{4})(?=\d)/g, '$1 ')}
                                  onChange={(e) => {
                                    const value = e.target.value.replace(/\D/g, "");
                                    setBankAccountNumber(value);
                                  }}
                                  maxLength={20}
                                />
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                  <span className="text-gray-400 text-lg">🏦</span>
                                </div>
                                {bankAccountNumber.length >= 9 && (
                                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                                    <span className="text-green-500 text-sm">✓</span>
                                  </div>
                                )}
                              </div>
                              <div className="mt-1 text-xs text-gray-500">
                                {bankAccountNumber.length === 0 ? 'Usually 9-18 digits long' :
                                  bankAccountNumber.length < 9 ? `${bankAccountNumber.length} digits entered (minimum 9)` :
                                    `${bankAccountNumber.length} digits - Looks good!`}
                              </div>
                            </div>

                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-2">IFSC Code *</label>
                              <div className="relative">
                                <input
                                  type="text"
                                  className={`w-full px-4 py-3 pl-12 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 font-mono uppercase ${ifscCode && /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscCode) ? 'border-green-300 bg-green-50' :
                                    ifscCode ? 'border-red-300 bg-red-50' : 'border-gray-300'
                                    }`}
                                  placeholder="SBIN0001234"
                                  value={ifscCode}
                                  onChange={(e) => {
                                    const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
                                    setIfscCode(value);
                                  }}
                                  maxLength={11}
                                />
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">

                                </div>
                                {ifscCode && /^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscCode) && (
                                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                                    <span className="text-green-500 text-sm">✓</span>
                                  </div>
                                )}
                              </div>
                              <div className="mt-2">
                                {!ifscCode ? (
                                  <div className="text-xs text-gray-500 flex items-center">

                                    Format: 4 letters + 0 + 6 characters (e.g., SBIN0001234)
                                  </div>
                                ) : !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscCode) ? (
                                  <div className="text-sm text-red-600 flex items-center">

                                    Invalid format. Should be like SBIN0001234 (11 characters)
                                  </div>
                                ) : (
                                  <div className="text-sm text-green-600 flex items-center">

                                    Valid IFSC code - {ifscCode.substring(0, 4)} Bank
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>

                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Bank Name *</label>
                            <div className="relative">
                              <select
                                className={`w-full px-4 py-3 pl-12 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 ${bankName ? 'border-green-300 bg-green-50' : 'border-gray-300'
                                  }`}
                                value={bankName}
                                onChange={(e) => setBankName(e.target.value)}
                              >
                                <option value="">Select your bank</option>
                                <option value="State Bank of India">State Bank of India (SBI)</option>
                                <option value="HDFC Bank">HDFC Bank</option>
                                <option value="ICICI Bank">ICICI Bank</option>
                                <option value="Axis Bank">Axis Bank</option>
                                <option value="Punjab National Bank">Punjab National Bank (PNB)</option>
                                <option value="Bank of Baroda">Bank of Baroda</option>
                                <option value="Canara Bank">Canara Bank</option>
                                <option value="Union Bank of India">Union Bank of India</option>
                                <option value="Bank of India">Bank of India</option>
                                <option value="Indian Bank">Indian Bank</option>
                                <option value="Central Bank of India">Central Bank of India</option>
                                <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
                                <option value="IndusInd Bank">IndusInd Bank</option>
                                <option value="Yes Bank">Yes Bank</option>
                                <option value="IDFC First Bank">IDFC First Bank</option>
                                <option value="Other">Other Bank</option>
                              </select>
                              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <span className="text-gray-400 text-lg">🏛️</span>
                              </div>
                              {bankName && (
                                <div className="absolute inset-y-0 right-8 pr-3 flex items-center">
                                  <span className="text-green-500 text-sm">✓</span>
                                </div>
                              )}
                            </div>
                            {bankName === 'Other' && (
                              <div className="mt-2">
                                <input
                                  type="text"
                                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                                  placeholder="Enter your bank name"
                                  onChange={(e) => setBankName(e.target.value)}
                                />
                              </div>
                            )}
                            <div className="mt-1 text-xs text-gray-500">
                              Select your bank from the list or choose "Other" to enter manually
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <div className="flex items-start">
                        <span className="text-blue-600 mr-2 mt-0.5">🔒</span>
                        <div>
                          <p className="text-sm font-medium text-blue-900">Secure & Encrypted</p>
                          <p className="text-xs text-blue-700 mt-1">
                            Your payment details are encrypted and used only for processing customer payments.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>



                  {/* Submit Button */}
                  <div className="mt-8 p-6 bg-gray-50 border-t border-gray-200">
                    <div className="flex flex-col items-center space-y-4">
                      {/* Progress Indicator */}
                      <div className="w-full max-w-md">
                        <div className="flex justify-between text-xs text-gray-500 mb-2">
                          <span>Progress</span>
                          <span>{Math.round(((name.trim() ? 1 : 0) +
                            (address.trim() ? 1 : 0) +
                            (phone.length === 10 ? 1 : 0) +
                            (coordinates ? 1 : 0) +
                            ((paymentMethod === 'upi' && upiId.trim()) ||
                              (paymentMethod === 'bank' && bankAccountNumber.trim() && ifscCode.trim() && bankName.trim() && accountHolderName.trim()) ||
                              (paymentMethod === 'both' && upiId.trim() && bankAccountNumber.trim() && ifscCode.trim() && bankName.trim() && accountHolderName.trim()) ? 1 : 0)) / 5 * 100)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                            style={{
                              width: `${((name.trim() ? 1 : 0) +
                                (address.trim() ? 1 : 0) +
                                (phone.length === 10 ? 1 : 0) +
                                (coordinates ? 1 : 0) +
                                ((paymentMethod === 'upi' && upiId.trim()) ||
                                  (paymentMethod === 'bank' && bankAccountNumber.trim() && ifscCode.trim() && bankName.trim() && accountHolderName.trim()) ||
                                  (paymentMethod === 'both' && upiId.trim() && bankAccountNumber.trim() && ifscCode.trim() && bankName.trim() && accountHolderName.trim()) ? 1 : 0)) / 5 * 100}%`
                            }}
                          />
                        </div>
                      </div>

                      {/* Submit Button */}
                      <button
                        onClick={registerRestaurant}
                        disabled={
                          !name.trim() ||
                          !address.trim() ||
                          phone.length !== 10 ||
                          !coordinates ||
                          (paymentMethod === 'upi' && !upiId.trim()) ||
                          (paymentMethod === 'bank' && (!bankAccountNumber.trim() || !ifscCode.trim() || !bankName.trim() || !accountHolderName.trim())) ||
                          (paymentMethod === 'both' && (!upiId.trim() || !bankAccountNumber.trim() || !ifscCode.trim() || !bankName.trim() || !accountHolderName.trim()))
                        }
                        className={`w-full max-w-md px-8 py-4 rounded-xl font-bold text-lg transition-all duration-300 ${(name.trim() &&
                          address.trim() &&
                          phone.length === 10 &&
                          coordinates &&
                          ((paymentMethod === 'upi' && upiId.trim()) ||
                            (paymentMethod === 'bank' && bankAccountNumber.trim() && ifscCode.trim() && bankName.trim() && accountHolderName.trim()) ||
                            (paymentMethod === 'both' && upiId.trim() && bankAccountNumber.trim() && ifscCode.trim() && bankName.trim() && accountHolderName.trim())))
                          ? 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white shadow-lg hover:shadow-xl transform hover:scale-105 border-2 border-green-500'
                          : 'bg-gray-300 text-gray-500 cursor-not-allowed border-2 border-gray-300'
                          }`}
                      >
                        {(name.trim() &&
                          address.trim() &&
                          phone.length === 10 &&
                          coordinates &&
                          ((paymentMethod === 'upi' && upiId.trim()) ||
                            (paymentMethod === 'bank' && bankAccountNumber.trim() && ifscCode.trim() && bankName.trim() && accountHolderName.trim()) ||
                            (paymentMethod === 'both' && upiId.trim() && bankAccountNumber.trim() && ifscCode.trim() && bankName.trim() && accountHolderName.trim())))
                          ? '🚀 Register My Restaurant'
                          : '📝 Complete All Required Fields'
                        }
                      </button>

                      {/* Help Text */}
                      <div className="text-center text-sm text-gray-600 max-w-md">
                        {!(name.trim() && address.trim() && phone.length === 10 && coordinates) ? (
                          <p>Please fill in all basic information fields above</p>
                        ) : !((paymentMethod === 'upi' && upiId.trim()) ||
                          (paymentMethod === 'bank' && bankAccountNumber.trim() && ifscCode.trim() && bankName.trim() && accountHolderName.trim()) ||
                          (paymentMethod === 'both' && upiId.trim() && bankAccountNumber.trim() && ifscCode.trim() && bankName.trim() && accountHolderName.trim())) ? (
                          <p>Please complete your payment details to continue</p>
                        ) : (
                          <p>✅ All set! Click the button above to register your restaurant</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Payment Setup Section - if needed */
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
                <div className="text-center">
                  <h2 className="text-xl font-semibold mb-4">Payment Setup</h2>
                  <p>Payment setup functionality would go here</p>
                </div>
              </div>
            )}

            {/* Existing Restaurants */}
            {restaurants.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="bg-gradient-to-r from-green-500 to-green-600 px-6 py-4">
                  <h2 className="text-xl font-semibold text-white flex items-center">
                    <span className="mr-2">🏪</span>
                    Your Restaurants ({restaurants.length})
                  </h2>
                  <p className="text-green-100 text-sm mt-1">Manage your registered restaurants</p>
                </div>

                <div className="p-6">
                  <div className="grid gap-4">
                    {restaurants.map(rest => (
                      <div key={rest.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg mb-2">{rest.name}</h3>
                            <div className="space-y-1 text-sm text-gray-600">
                              <p className="flex items-center">
                                <span className="mr-2">📍</span>
                                {rest.address}
                              </p>
                              {rest.phone && (
                                <p className="flex items-center">
                                  <span className="mr-2">📞</span>
                                  +91 {rest.phone}
                                </p>
                              )}
                              {rest.paymentDetails && (
                                <p className="flex items-center">
                                  <span className="mr-2">💳</span>
                                  {rest.paymentDetails.method === 'both' ? 'UPI & Bank' : rest.paymentDetails.method.toUpperCase()}
                                </p>
                              )}
                            </div>
                          </div>
                          <button
                            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                            onClick={() => {
                              setSelectedRest(rest);
                              setActiveTab('menu');
                            }}
                          >
                            Manage Menu
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'menu' && (
          <div className="space-y-6">
            {restaurants.length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                <div className="text-center py-16">
                  <div className="text-6xl mb-4">🍽️</div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">Menu Management</h3>
                  <p className="text-gray-600 max-w-md mx-auto mb-6">
                    You need to register a restaurant first before you can manage menus.
                  </p>
                  <button
                    onClick={() => setActiveTab('restaurants')}
                    className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Register Your First Restaurant
                  </button>
                </div>
              </div>
            ) : !selectedRest ? (
              <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                <div className="bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-4">
                  <h2 className="text-xl font-semibold text-white flex items-center">
                    <span className="mr-2">🍽️</span>
                    Menu Management
                  </h2>
                  <p className="text-orange-100 text-sm mt-1">Select a restaurant to manage its menu</p>
                </div>

                <div className="p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Select a Restaurant</h3>
                  <div className="grid gap-4">
                    {restaurants.map(rest => (
                      <div key={rest.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                        onClick={() => {
                          setSelectedRest(rest);
                          loadMenuItems(rest.id);
                        }}
                      >
                        <div className="flex justify-between items-center">
                          <div>
                            <h4 className="font-semibold text-lg">{rest.name}</h4>
                            <p className="text-sm text-gray-600">{rest.address}</p>
                          </div>
                          <button className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700">
                            Manage Menu →
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Restaurant Header */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                  <div className="bg-gradient-to-r from-orange-500 to-orange-600 px-6 py-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <h2 className="text-xl font-semibold text-white flex items-center">
                          <span className="mr-2">🍽️</span>
                          {selectedRest.name} - Menu Management
                        </h2>
                        <p className="text-orange-100 text-sm mt-1">{selectedRest.address}</p>
                      </div>
                      <button
                        onClick={() => setSelectedRest(null)}
                        className="px-4 py-2 bg-white/20 text-white rounded-lg hover:bg-white/30 transition-colors"
                      >
                        ← Back to Restaurants
                      </button>
                    </div>
                  </div>

                  {/* Add Menu Item Form */}
                  <div className="p-6 border-b">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Add New Menu Item</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Item Name *</label>
                        <input
                          type="text"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                          placeholder="e.g., Margherita Pizza"
                          value={menuName}
                          onChange={(e) => setMenuName(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Price (₹) *</label>
                        <input
                          type="number"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                          placeholder="299"
                          value={menuPrice}
                          onChange={(e) => setMenuPrice(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                        <input
                          type="text"
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
                          placeholder="Optional description"
                          value={menuDescription}
                          onChange={(e) => setMenuDescription(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="mt-4">
                      <button
                        onClick={addMenuItem}
                        disabled={!menuName.trim() || !menuPrice}
                        className="px-6 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                      >
                        ➕ Add Menu Item
                      </button>
                    </div>
                  </div>

                  {/* Menu Items List */}
                  <div className="p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                      Menu Items ({menuItems.length})
                    </h3>
                    {menuItems.length === 0 ? (
                      <div className="text-center py-12 text-gray-500">
                        <div className="text-4xl mb-4">🍽️</div>
                        <p>No menu items yet. Add your first item above!</p>
                      </div>
                    ) : (
                      <div className="grid gap-4">
                        {menuItems.map(item => (
                          <div key={item.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-center">
                              <div className="flex-1">
                                <div className="flex items-center">
                                  <h4 className="font-semibold text-lg">{item.name}</h4>
                                  <span className={`ml-3 px-2 py-1 text-xs rounded-full ${
                                    item.available 
                                      ? 'bg-green-100 text-green-800' 
                                      : 'bg-red-100 text-red-800'
                                  }`}>
                                    {item.available ? '✅ Available' : '❌ Unavailable'}
                                  </span>
                                </div>
                                <p className="text-gray-600 mt-1">₹{item.price}</p>
                                {item.description && (
                                  <p className="text-sm text-gray-500 mt-1">{item.description}</p>
                                )}
                              </div>
                              <button
                                onClick={() => toggleMenuItemAvailability(item.id, item.available)}
                                className={`px-4 py-2 rounded-lg transition-colors ${
                                  item.available
                                    ? 'bg-red-100 text-red-700 hover:bg-red-200'
                                    : 'bg-green-100 text-green-700 hover:bg-green-200'
                                }`}
                              >
                                {item.available ? 'Mark Unavailable' : 'Mark Available'}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="bg-gradient-to-r from-purple-500 to-purple-600 px-6 py-4">
              <h2 className="text-xl font-semibold text-white flex items-center">
                <span className="mr-2">📦</span>
                Orders Dashboard
              </h2>
              <p className="text-purple-100 text-sm mt-1">Monitor and manage incoming orders</p>
            </div>

            <div className="p-6">
              <div className="text-center py-12">
                <div className="text-6xl mb-4">📦</div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">Orders Dashboard</h3>
                {restaurants.length === 0 ? (
                  <div>
                    <p className="text-gray-600 max-w-md mx-auto mb-6">
                      Register a restaurant first to start receiving orders.
                    </p>
                    <button
                      onClick={() => setActiveTab('restaurants')}
                      className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      Register Your Restaurant
                    </button>
                  </div>
                ) : (
                  <div>
                    <p className="text-gray-600 max-w-md mx-auto mb-6">
                      Your restaurant is ready! Incoming orders will appear here. You'll receive SMS and email notifications for new orders.
                    </p>
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 max-w-md mx-auto">
                      <div className="flex items-center text-blue-800">
                        <span className="mr-2">📱</span>
                        <span className="text-sm">Notifications are active for your registered restaurants</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}