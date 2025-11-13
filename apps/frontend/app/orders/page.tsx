// apps/frontend/app/orders/page.tsx
"use client";
import { useState, useEffect } from "react";
import { auth } from "../../lib/firebase";
import { getFirestore, collection, query, where, onSnapshot } from "firebase/firestore";

const db = getFirestore();

export default function StudentOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.currentUser) return;
    const q = query(collection(db, "orders"), where("userId", "==", auth.currentUser.uid));
    const unsub = onSnapshot(q, snap => {
      setOrders(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  if (loading) return <div className="p-8">Loading orders...</div>;

  return (
    <div className="max-w-6xl mx-auto px-6 py-10">
      <h2 className="text-2xl font-bold mb-4">Your Orders</h2>
      {orders.length === 0 ? <p>No orders yet.</p> : (
        <div className="space-y-4">
          {orders.map(o => (
            <div key={o.id} className="p-4 bg-white border rounded">
              <div className="flex justify-between items-start">
                <div>
                  <div className="text-sm text-slate-500">Order ID</div>
                  <div className="font-medium">{o.id}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm text-slate-500">Status</div>
                  <div className="font-medium">{o.status}</div>
                </div>
              </div>

              <div className="mt-3">
                <div className="text-sm text-slate-500">Items</div>
                <ul className="mt-2">
                  {o.items?.map((it: any, idx: number) => <li key={idx} className="text-sm">• {it.name} — ₹{it.price}</li>)}
                </ul>
                <div className="mt-2 font-medium">Total: ₹{o.total}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
