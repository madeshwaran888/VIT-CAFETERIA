"use client";
import { useState, useEffect } from "react";
import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    updateDoc,
    doc,
    deleteDoc
} from "firebase/firestore";

const db = getFirestore();

interface BankDetails {
    id?: string;
    accountHolderName: string;
    accountNumber: string;
    ifscCode: string;
    bankName: string;
    branchName: string;
    accountType: 'savings' | 'current';
    isDefault: boolean;
}

interface BankDetailsFormProps {
    restaurantId: string;
}

export default function BankDetailsForm({ restaurantId }: BankDetailsFormProps) {
    const [bankDetails, setBankDetails] = useState<BankDetails[]>([]);
    const [isEditing, setIsEditing] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState<BankDetails>({
        accountHolderName: "",
        accountNumber: "",
        ifscCode: "",
        bankName: "",
        branchName: "",
        accountType: "savings",
        isDefault: false
    });

    useEffect(() => {
        fetchBankDetails();
    }, [restaurantId]);

    const fetchBankDetails = async () => {
        try {
            const snap = await getDocs(collection(db, "restaurants", restaurantId, "bankDetails"));
            const details = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as BankDetails));
            setBankDetails(details);
        } catch (error) {
            console.error("Error fetching bank details:", error);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            if (editingId) {
                // Update existing
                const docRef = doc(db, "restaurants", restaurantId, "bankDetails", editingId);
                await updateDoc(docRef, { ...form });
            } else {
                // Add new
                await addDoc(collection(db, "restaurants", restaurantId, "bankDetails"), {
                    ...form,
                    createdAt: new Date()
                });
            }

            // Reset form
            setForm({
                accountHolderName: "",
                accountNumber: "",
                ifscCode: "",
                bankName: "",
                branchName: "",
                accountType: "savings",
                isDefault: false
            });
            setIsEditing(false);
            setEditingId(null);

            await fetchBankDetails();
        } catch (error) {
            console.error("Error saving bank details:", error);
        }
    };

    const handleEdit = (details: BankDetails) => {
        setForm(details);
        setIsEditing(true);
        setEditingId(details.id || null);
    };

    const handleDelete = async (id: string) => {
        if (confirm("Are you sure you want to delete this bank account?")) {
            try {
                await deleteDoc(doc(db, "restaurants", restaurantId, "bankDetails", id));
                await fetchBankDetails();
            } catch (error) {
                console.error("Error deleting bank details:", error);
            }
        }
    };

    const handleSetDefault = async (id: string) => {
        try {
            // First, set all accounts to non-default
            const batch = bankDetails.map(async (detail) => {
                if (detail.id) {
                    const docRef = doc(db, "restaurants", restaurantId, "bankDetails", detail.id);
                    await updateDoc(docRef, { isDefault: detail.id === id });
                }
            });

            await Promise.all(batch);
            await fetchBankDetails();
        } catch (error) {
            console.error("Error setting default account:", error);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold">Bank Details</h3>
                <button
                    onClick={() => setIsEditing(!isEditing)}
                    className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                >
                    {isEditing ? "Cancel" : "Add Bank Account"}
                </button>
            </div>

            {isEditing && (
                <form onSubmit={handleSubmit} className="bg-gray-50 p-4 rounded-lg space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <input
                            type="text"
                            placeholder="Account Holder Name"
                            value={form.accountHolderName}
                            onChange={(e) => setForm({ ...form, accountHolderName: e.target.value })}
                            className="px-3 py-2 border rounded"
                            required
                        />
                        <div>
                            <input
                                type="text"
                                placeholder="Account Number"
                                value={form.accountNumber}
                                onChange={(e) => {
                                    const value = e.target.value.replace(/\D/g, "").slice(0, 18);
                                    setForm({ ...form, accountNumber: value });
                                }}
                                className={`px-3 py-2 border rounded w-full ${
                                    form.accountNumber.length > 0 && (form.accountNumber.length < 9 || form.accountNumber.length > 18)
                                        ? 'border-red-300 bg-red-50'
                                        : 'border-gray-300'
                                }`}
                                minLength={9}
                                maxLength={18}
                                required
                            />
                            {form.accountNumber.length > 0 && (form.accountNumber.length < 9 || form.accountNumber.length > 18) && (
                                <p className="text-xs text-red-600 mt-1">
                                    Account number must be 9-18 digits ({form.accountNumber.length} digits)
                                </p>
                            )}
                        </div>
                        <div>
                            <input
                                type="text"
                                placeholder="IFSC Code (e.g., SBIN0001234)"
                                value={form.ifscCode}
                                onChange={(e) => {
                                    const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 11);
                                    setForm({ ...form, ifscCode: value });
                                }}
                                className={`px-3 py-2 border rounded w-full ${
                                    form.ifscCode.length > 0 && form.ifscCode.length !== 11
                                        ? 'border-red-300 bg-red-50'
                                        : 'border-gray-300'
                                }`}
                                pattern="[A-Z]{4}0[A-Z0-9]{6}"
                                minLength={11}
                                maxLength={11}
                                required
                            />
                            {form.ifscCode.length > 0 && form.ifscCode.length !== 11 && (
                                <p className="text-xs text-red-600 mt-1">
                                    IFSC code must be 11 characters ({form.ifscCode.length}/11)
                                </p>
                            )}
                        </div>
                        <input
                            type="text"
                            placeholder="Bank Name"
                            value={form.bankName}
                            onChange={(e) => setForm({ ...form, bankName: e.target.value })}
                            className="px-3 py-2 border rounded"
                            required
                        />
                        <input
                            type="text"
                            placeholder="Branch Name"
                            value={form.branchName}
                            onChange={(e) => setForm({ ...form, branchName: e.target.value })}
                            className="px-3 py-2 border rounded"
                            required
                        />
                        <select
                            value={form.accountType}
                            onChange={(e) => setForm({ ...form, accountType: e.target.value as 'savings' | 'current' })}
                            className="px-3 py-2 border rounded"
                        >
                            <option value="savings">Savings Account</option>
                            <option value="current">Current Account</option>
                        </select>
                    </div>

                    <div className="flex items-center space-x-2">
                        <input
                            type="checkbox"
                            id="isDefault"
                            checked={form.isDefault}
                            onChange={(e) => setForm({ ...form, isDefault: e.target.checked })}
                        />
                        <label htmlFor="isDefault" className="text-sm">Set as default account</label>
                    </div>

                    <button
                        type="submit"
                        disabled={
                            !form.accountHolderName ||
                            !form.bankName ||
                            !form.branchName ||
                            form.accountNumber.length < 9 ||
                            form.accountNumber.length > 18 ||
                            form.ifscCode.length !== 11
                        }
                        className={`px-4 py-2 rounded ${
                            !form.accountHolderName ||
                            !form.bankName ||
                            !form.branchName ||
                            form.accountNumber.length < 9 ||
                            form.accountNumber.length > 18 ||
                            form.ifscCode.length !== 11
                                ? 'bg-gray-400 text-gray-200 cursor-not-allowed'
                                : 'bg-green-600 hover:bg-green-700 text-white cursor-pointer'
                        }`}
                    >
                        {editingId ? "Update" : "Add"} Bank Account
                    </button>
                </form>
            )}

            <div className="space-y-3">
                {bankDetails.length === 0 ? (
                    <p className="text-gray-500">No bank accounts added yet.</p>
                ) : (
                    bankDetails.map((details) => (
                        <div key={details.id} className="bg-white border rounded-lg p-4">
                            <div className="flex justify-between items-start">
                                <div className="space-y-2">
                                    <div className="flex items-center space-x-2">
                                        <h4 className="font-medium">{details.accountHolderName}</h4>
                                        {details.isDefault && (
                                            <span className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded">
                                                Default
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-sm text-gray-600 space-y-1">
                                        <p><span className="font-medium">Account:</span> ****{details.accountNumber.slice(-4)}</p>
                                        <p><span className="font-medium">IFSC:</span> {details.ifscCode}</p>
                                        <p><span className="font-medium">Bank:</span> {details.bankName}</p>
                                        <p><span className="font-medium">Branch:</span> {details.branchName}</p>
                                        <p><span className="font-medium">Type:</span> {details.accountType}</p>
                                    </div>
                                </div>

                                <div className="flex space-x-2">
                                    {!details.isDefault && (
                                        <button
                                            onClick={() => handleSetDefault(details.id!)}
                                            className="text-blue-600 hover:text-blue-800 text-sm"
                                        >
                                            Set Default
                                        </button>
                                    )}
                                    <button
                                        onClick={() => handleEdit(details)}
                                        className="text-blue-600 hover:text-blue-800 text-sm"
                                    >
                                        Edit
                                    </button>
                                    <button
                                        onClick={() => handleDelete(details.id!)}
                                        className="text-red-600 hover:text-red-800 text-sm"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}