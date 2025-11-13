import { db, auth } from "./firebase";
import {
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  query,
  where,
  onSnapshot,
  QuerySnapshot,
  DocumentData
} from "firebase/firestore";

/**
 * Fetch all restaurants
 */
export async function fetchRestaurants() {
  const snap = await getDocs(collection(db, "restaurants"));
  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

/**
 * Fetch menu items for a restaurant
 */
export async function fetchMenu(restaurantId: string) {
  const snap = await getDocs(collection(db, "restaurants", restaurantId, "menuItems"));
  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
}

/**
 * Place an order
 */
export async function createOrder(data: any) {
  const ref = await addDoc(collection(db, "orders"), data);
  return ref.id;
}

/**
 * Add menu item (owner only)
 */
export async function addMenuItem(restaurantId: string, item: any) {
  const ref = await addDoc(collection(db, "restaurants", restaurantId, "menuItems"), item);
  return ref.id;
}

/**
 * Update menu item (owner only)
 */
export async function updateMenuItem(restaurantId: string, menuId: string, item: any) {
  const ref = doc(db, "restaurants", restaurantId, "menuItems", menuId);
  await updateDoc(ref, item);
}
export function subscribeMyOrders(callback: (orders: any[]) => void) {
  if (!auth.currentUser) return () => { };

  const q = query(
    collection(db, "orders"),
    where("userId", "==", auth.currentUser.uid)
  );

  const unsub = onSnapshot(q, (snap: QuerySnapshot<DocumentData>) => {
    const orders = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    callback(orders);
  });

  return unsub;
}
export function subscribeRestaurantOrders(
  ownerId: string,
  callback: (orders: any[]) => void
) {
  const q = query(
    collection(db, "orders"),
    where("restaurantOwnerId", "==", ownerId)
  );

  const unsub = onSnapshot(q, (snap: QuerySnapshot<DocumentData>) => {
    const orders = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    callback(orders);
  });

  return unsub;
}