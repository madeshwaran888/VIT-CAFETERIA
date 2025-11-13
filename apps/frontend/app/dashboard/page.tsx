// apps/frontend/app/dashboard/page.tsx
"use client";
import { useState, useEffect } from "react";
import { auth } from "../../lib/firebase";
import { getFirestore, collection, getDocs, addDoc } from "firebase/firestore";

const db = getFirestore();

export default function StudentDashboard() {
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState<any | null>(null);
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [cart, setCart] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRestaurants = async () => {
      const snap = await getDocs(collection(db, "restaurants"));
      setRestaurants(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    };
    fetchRestaurants();
  }, []);

  const fetchMenu = async (restaurant: any) => {
    const snap = await getDocs(collection(db, "restaurants", restaurant.id, "menuItems"));
    setMenuItems(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    setSelectedRestaurant(restaurant);
    setCart([]);
  };

  const addToCart = (item: any) => setCart(prev => [...prev, item]);

  const placeOrder = async () => {
    if (!auth.currentUser || !selectedRestaurant) return;
    const total = cart.reduce((s, it) => s + it.price, 0);
    try {
      await addDoc(collection(db, "orders"), {
        userId: auth.currentUser.uid,
        restaurantId: selectedRestaurant.id,
        restaurantOwnerId: selectedRestaurant.ownerId,
        items: cart,
        total,
        status: "pending",
        createdAt: new Date(),
      });
      alert("Order placed!");
      setCart([]);
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div className="p-8">Loading restaurants...</div>;

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      {!selectedRestaurant && (
        <>
          <h2 className="text-2xl font-bold mb-4">Available Restaurants</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {restaurants.map(r => (
              <div key={r.id} className="p-4 bg-white rounded shadow-sm border cursor-pointer" onClick={() => fetchMenu(r)}>
                <div className="font-semibold">{r.name}</div>
                <div className="text-sm text-slate-500">{r.location}</div>
              </div>
            ))}
          </div>
        </>
      )}

      {selectedRestaurant && (
        <div>
          <button className="mb-4 text-sm underline" onClick={() => setSelectedRestaurant(null)}>← Back</button>
          <h3 className="text-xl font-semibold mb-4">{selectedRestaurant.name} — Menu</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <ul className="space-y-3">
                {menuItems.map(item => (
                  <li key={item.id} className="p-3 bg-white border rounded flex justify-between items-center">
                    <div>
                      <div className="font-medium">{item.name}</div>
                      <div className="text-sm text-slate-500">₹{item.price}</div>
                    </div>
                    <button className="ml-4 bg-blue-600 text-white px-3 py-1 rounded" onClick={() => addToCart(item)}>Add</button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-semibold">Cart</h4>
              {cart.length === 0 ? <p className="text-sm text-slate-500">No items</p> : (
                <div className="space-y-2">
                  {cart.map((it, idx) => <div key={idx} className="p-2 bg-white border rounded">{it.name} — ₹{it.price}</div>)}
                  <div className="mt-2 font-medium">Total: ₹{cart.reduce((s, it) => s + it.price, 0)}</div>
                  <button className="mt-3 bg-green-600 text-white px-4 py-2 rounded" onClick={placeOrder}>Place Order</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
