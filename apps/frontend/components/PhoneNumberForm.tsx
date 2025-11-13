"use client";
import { useState, useEffect } from "react";
import { auth } from "../lib/firebase";
import { getFirestore, doc, updateDoc, getDoc } from "firebase/firestore";

const db = getFirestore();

export default function PhoneNumberForm() {
  const [phone, setPhone] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [userPhone, setUserPhone] = useState("");

  useEffect(() => {
    fetchUserPhone();
  }, []);

  const fetchUserPhone = async () => {
    if (!auth.currentUser) return;
    
    try {
      const userDoc = await getDoc(doc(db, "users", auth.currentUser.uid));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        setUserPhone(userData.phone || "");
        setPhone(userData.phone || "");
      }
    } catch (error) {
      console.error("Error fetching user phone:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    setLoading(true);
    try {
      await updateDoc(doc(db, "users", auth.currentUser.uid), {
        phone: phone,
        updatedAt: new Date()
      });
      
      setUserPhone(phone);
      setIsEditing(false);
    } catch (error) {
      console.error("Error updating phone number:", error);
      alert("Failed to update phone number");
    } finally {
      setLoading(false);
    }
  };

  const formatPhoneNumber = (phoneNumber: string) => {
    // Simple formatting for Indian phone numbers
    if (phoneNumber.length === 10) {
      return `+91 ${phoneNumber}`;
    }
    return phoneNumber;
  };

  return (
    <div className="bg-white border rounded-lg p-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-semibold">Phone Number</h3>
        <button
          onClick={() => setIsEditing(!isEditing)}
          className="text-blue-600 hover:text-blue-800 text-sm"
        >
          {isEditing ? "Cancel" : userPhone ? "Edit" : "Add"}
        </button>
      </div>

      {isEditing ? (
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Phone Number
            </label>
            <div className="flex">
              <span className="inline-flex items-center px-3 py-2 border border-r-0 border-gray-300 bg-gray-50 text-gray-500 text-sm rounded-l">
                +91
              </span>
              <input
                type="tel"
                value={phone.replace("+91", "").trim()}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, "").slice(0, 10);
                  setPhone(value);
                }}
                placeholder="Enter 10-digit mobile number"
                className={`flex-1 px-3 py-2 border rounded-r focus:outline-none focus:ring-2 ${
                  phone.length > 0 && phone.length !== 10
                    ? 'border-red-300 bg-red-50 focus:ring-red-500'
                    : 'border-gray-300 focus:ring-blue-500'
                }`}
                required
                pattern="[0-9]{10}"
                minLength={10}
                maxLength={10}
              />
            </div>
            <div className="text-xs mt-1">
              {phone.length > 0 && phone.length !== 10 ? (
                <p className="text-red-600">
                  ❌ Phone number must be exactly 10 digits ({phone.length}/10)
                </p>
              ) : phone.length === 10 ? (
                <p className="text-green-600">✅ Valid phone number</p>
              ) : (
                <p className="text-gray-500">This number will be used for order notifications</p>
              )}
            </div>
          </div>
          
          <button
            type="submit"
            disabled={loading || phone.length !== 10}
            className={`px-4 py-2 rounded ${
              loading || phone.length !== 10
                ? 'bg-gray-400 text-gray-200 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer'
            }`}
          >
            {loading ? "Saving..." : phone.length !== 10 ? "Enter 10-digit number" : "Save Phone Number"}
          </button>
        </form>
      ) : (
        <div>
          {userPhone ? (
            <div className="text-sm">
              <p className="font-medium">{formatPhoneNumber(userPhone)}</p>
              <p className="text-gray-500">Notifications enabled</p>
            </div>
          ) : (
            <div className="text-sm text-gray-500">
              <p>No phone number added</p>
              <p>Add your phone number to receive order notifications</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}