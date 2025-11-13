"use client";
import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { doc, getDoc, updateDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import Link from 'next/link';

export default function BankTransferPaymentPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const orderId = searchParams.get('orderId');
  const amount = searchParams.get('amount');
  const restaurantName = searchParams.get('restaurant');
  
  const [order, setOrder] = useState<any>(null);
  const [bankAccounts, setBankAccounts] = useState<any[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<any>(null);
  const [paymentScreenshot, setPaymentScreenshot] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (orderId) {
      loadOrderAndBankDetails();
    }
  }, [orderId]);

  const loadOrderAndBankDetails = async () => {
    try {
      if (!orderId) return;
      
      // Load order details
      const orderDoc = await getDoc(doc(db, 'orders', orderId));
      if (!orderDoc.exists()) {
        setError('Order not found');
        return;
      }
      
      const orderData = { id: orderDoc.id, ...orderDoc.data() };
      setOrder(orderData);
      
      // Load restaurant bank accounts
      const bankQuery = query(
        collection(db, 'bankAccounts'),
        where('restaurantId', '==', (orderData as any).restaurantId)
      );
      const bankSnap = await getDocs(bankQuery);
      const accounts = bankSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      setBankAccounts(accounts);
      
      // Select default account if available
      const defaultAccount = accounts.find((acc: any) => acc.isDefault) || accounts[0];
      if (defaultAccount) {
        setSelectedAccount(defaultAccount);
      }
      
    } catch (error) {
      console.error('Error loading order details:', error);
      setError('Failed to load order details');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('Please select an image file');
        return;
      }
      
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('File size must be less than 5MB');
        return;
      }
      
      setPaymentScreenshot(file);
    }
  };

  const handleSubmitPayment = async () => {
    if (!paymentScreenshot) {
      alert('Please upload payment screenshot');
      return;
    }
    
    if (!selectedAccount) {
      alert('Please select a bank account');
      return;
    }

    try {
      setUploading(true);
      
      // Convert file to base64 for storage (in production, use proper file storage)
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const base64 = reader.result as string;
          
          // Update order with payment details
          await updateDoc(doc(db, 'orders', orderId!), {
            'payment.status': 'screenshot_uploaded',
            'payment.screenshot': base64,
            'payment.bankAccount': selectedAccount.id,
            'payment.uploadedAt': new Date().toISOString(),
            status: 'payment_pending'
          });
          
          // Redirect to success page
          router.push(`/orders/${orderId}?payment=uploaded`);
          
        } catch (error) {
          console.error('Error updating order:', error);
          alert('Failed to submit payment. Please try again.');
        } finally {
          setUploading(false);
        }
      };
      
      reader.readAsDataURL(paymentScreenshot);
      
    } catch (error) {
      console.error('Error submitting payment:', error);
      alert('Failed to submit payment. Please try again.');
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p>Loading payment details...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto text-center">
          <div className="text-6xl mb-4">❌</div>
          <h1 className="text-2xl font-bold text-red-600 mb-4">Payment Error</h1>
          <p className="text-gray-600 mb-6">{error || 'Order not found'}</p>
          <Link href="/orders" className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700">
            View Orders
          </Link>
        </div>
      </div>
    );
  }

  if (bankAccounts.length === 0) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto text-center">
          <div className="text-6xl mb-4">🏦</div>
          <h1 className="text-2xl font-bold text-orange-600 mb-4">Bank Details Not Available</h1>
          <p className="text-gray-600 mb-6">
            The restaurant hasn't set up their bank account details yet. Please contact them directly or choose cash on delivery.
          </p>
          <div className="space-x-4">
            <Link href={`/restaurants/${order.restaurantId}`} className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700">
              Back to Restaurant
            </Link>
            <Link href="/orders" className="bg-gray-600 text-white px-6 py-3 rounded-lg hover:bg-gray-700">
              View Orders
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">🏦 Bank Transfer Payment</h1>
          <p className="text-gray-600">Complete your payment by transferring to the restaurant's bank account</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Order Summary */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-bold mb-4">📋 Order Summary</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Order ID:</span>
                <span className="font-mono text-sm">{orderId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Restaurant:</span>
                <span className="font-medium">{order.restaurantName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Items:</span>
                <span>{order.items?.length || 0} items</span>
              </div>
              <div className="border-t pt-3">
                <div className="flex justify-between text-lg font-bold">
                  <span>Total Amount:</span>
                  <span className="text-green-600">₹{amount}</span>
                </div>
              </div>
            </div>

            {/* Order Items */}
            <div className="mt-6">
              <h3 className="font-semibold mb-3">Order Items:</h3>
              <div className="space-y-2">
                {order.items?.map((item: any, index: number) => (
                  <div key={index} className="flex justify-between text-sm">
                    <span>{item.name} × {item.qty}</span>
                    <span>₹{item.price * item.qty}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bank Transfer Details */}
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h2 className="text-xl font-bold mb-4">💳 Bank Account Details</h2>
            
            {/* Account Selection */}
            {bankAccounts.length > 1 && (
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Bank Account:
                </label>
                <select
                  value={selectedAccount?.id || ''}
                  onChange={(e) => {
                    const account = bankAccounts.find(acc => acc.id === e.target.value);
                    setSelectedAccount(account);
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  {bankAccounts.map(account => (
                    <option key={account.id} value={account.id}>
                      {account.bankName} - {account.accountNumber.slice(-4).padStart(account.accountNumber.length, '*')}
                      {account.isDefault && ' (Default)'}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Selected Account Details */}
            {selectedAccount && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <h3 className="font-semibold text-blue-900 mb-3">Transfer to this account:</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-blue-700">Account Holder:</span>
                    <span className="font-medium text-blue-900">{selectedAccount.accountHolderName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-700">Bank Name:</span>
                    <span className="font-medium text-blue-900">{selectedAccount.bankName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-700">Account Number:</span>
                    <span className="font-mono font-medium text-blue-900">{selectedAccount.accountNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-700">IFSC Code:</span>
                    <span className="font-mono font-medium text-blue-900">{selectedAccount.ifscCode}</span>
                  </div>
                  <div className="flex justify-between border-t border-blue-300 pt-2">
                    <span className="text-blue-700 font-semibold">Amount to Transfer:</span>
                    <span className="font-bold text-blue-900 text-lg">₹{amount}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Payment Instructions */}
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
              <h3 className="font-semibold text-yellow-900 mb-2">📝 Payment Instructions:</h3>
              <ol className="text-sm text-yellow-800 space-y-1 list-decimal list-inside">
                <li>Transfer exactly ₹{amount} to the above bank account</li>
                <li>Take a screenshot of the successful transaction</li>
                <li>Upload the screenshot below</li>
                <li>Your order will be confirmed once payment is verified</li>
              </ol>
            </div>

            {/* Screenshot Upload */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Upload Payment Screenshot *
              </label>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                  id="screenshot-upload"
                />
                <label
                  htmlFor="screenshot-upload"
                  className="cursor-pointer flex flex-col items-center"
                >
                  <div className="text-4xl mb-2">📸</div>
                  <div className="text-sm text-gray-600">
                    {paymentScreenshot ? (
                      <span className="text-green-600 font-medium">
                        ✅ {paymentScreenshot.name}
                      </span>
                    ) : (
                      <>
                        <span className="text-blue-600 font-medium">Click to upload screenshot</span>
                        <br />
                        <span className="text-gray-500">PNG, JPG up to 5MB</span>
                      </>
                    )}
                  </div>
                </label>
              </div>
            </div>

            {/* Submit Button */}
            <button
              onClick={handleSubmitPayment}
              disabled={!paymentScreenshot || uploading}
              className={`w-full mt-6 py-3 px-6 rounded-lg font-semibold ${
                paymentScreenshot && !uploading
                  ? 'bg-green-600 hover:bg-green-700 text-white'
                  : 'bg-gray-400 text-gray-200 cursor-not-allowed'
              }`}
            >
              {uploading ? (
                <>
                  <span className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></span>
                  Submitting Payment...
                </>
              ) : (
                '🚀 Submit Payment Proof'
              )}
            </button>

            <p className="text-xs text-gray-500 mt-3 text-center">
              Your order will be processed once the restaurant verifies your payment
            </p>
          </div>
        </div>

        {/* Back Button */}
        <div className="text-center mt-8">
          <Link
            href={`/restaurants/${order.restaurantId}`}
            className="text-blue-600 hover:text-blue-800 font-medium"
          >
            ← Back to Restaurant
          </Link>
        </div>
      </div>
    </div>
  );
}