// apps/frontend/app/pay/upi/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { doc, updateDoc, getDoc } from "firebase/firestore";
import { db } from "../../../lib/firebase";
import Link from "next/link";

export default function Upipage() {
  const params = useSearchParams();
  const router = useRouter();
  const orderId = params?.get("orderId") || "";
  const amount = params?.get("amount") || "0";
  const restaurant = params?.get("restaurant") || "Cafeteria";

  const [upiId, setUpiId] = useState("cafeteria@upi"); // demo UPI id
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [orderDetails, setOrderDetails] = useState<any>(null);
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'bank_transfer'>('cash');
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // Removed UPI QR code functionality

  useEffect(() => {
    if (!orderId) return;
    loadOrderDetails();
  }, [orderId]);

  const loadOrderDetails = async () => {
    try {
      const orderDoc = await getDoc(doc(db, "orders", orderId));
      if (orderDoc.exists()) {
        setOrderDetails({ id: orderDoc.id, ...orderDoc.data() });
      } else {
        console.warn("Order not found", orderId);
        router.push("/restaurants");
      }
    } catch (error) {
      console.error("Error loading order:", error);
    }
  };

  const handleScreenshotUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.startsWith('image/')) {
        alert('Please upload an image file');
        return;
      }
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('File size should be less than 5MB');
        return;
      }
      setScreenshot(file);
    }
  };

  const markPaid = async () => {
    if (!orderId) return alert("Missing orderId");
    
    // Validate bank transfer requirements
    if (paymentMethod === 'bank_transfer' && !screenshot) {
      alert("Please upload payment screenshot for bank transfer");
      return;
    }
    
    try {
      setLoading(true);
      
      let screenshotUrl = null;
      if (screenshot && paymentMethod === 'bank_transfer') {
        setUploading(true);
        // Convert file to base64 for storage (in a real app, you'd upload to cloud storage)
        const reader = new FileReader();
        screenshotUrl = await new Promise((resolve) => {
          reader.onload = () => resolve(reader.result);
          reader.readAsDataURL(screenshot);
        });
      }
      
      await updateDoc(doc(db, "orders", orderId), { 
        "payment.status": paymentMethod === 'cash' ? "pending" : "paid", 
        "payment.method": paymentMethod,
        "payment.screenshot": screenshotUrl,
        status: paymentMethod === 'cash' ? "pending" : "confirmed", 
        paidAt: paymentMethod === 'bank_transfer' ? new Date().toISOString() : null,
        confirmedAt: paymentMethod === 'cash' ? new Date().toISOString() : null
      });
      setStatus("paid");
      
      // Redirect to order confirmation
      setTimeout(() => {
        router.push(`/orders/${orderId}`);
      }, 2000);
    } catch (e) {
      alert("Failed to update order: " + String(e));
    } finally {
      setLoading(false);
      setUploading(false);
    }
  };

  const cancelOrder = async () => {
    if (!orderId) return;
    
    try {
      setLoading(true);
      await updateDoc(doc(db, "orders", orderId), { 
        status: "cancelled", 
        cancelledAt: new Date().toISOString() 
      });
      router.push("/dashboard/student");
    } catch (e) {
      alert("Failed to cancel order: " + String(e));
    } finally {
      setLoading(false);
    }
  };

  if (!orderId) {
    return (
      <div className="container" style={{ padding: "var(--space-2xl) 0" }}>
        <div className="card text-center">
          <h2>Invalid Payment Link</h2>
          <p className="text-muted">This payment link is invalid or expired.</p>
          <Link href="/restaurants" className="btn btn-primary">
            Browse Restaurants
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: "var(--space-xl) 0" }}>
      <div style={{ maxWidth: "800px", margin: "0 auto" }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "var(--space-xl)" }}>
          <h1 style={{ fontSize: "var(--font-size-3xl)", marginBottom: "var(--space-sm)" }}>
            Complete Your Payment
          </h1>
          <p className="text-muted">
            Secure payment for your order from {restaurant}
          </p>
        </div>

        <div className="payment-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-xl)" }}>
          {/* Order Summary */}
          <div className="card">
            <div className="card-header">
              <h3>Order Summary</h3>
              <p className="text-muted">Order #{orderId.slice(-8)}</p>
            </div>
            <div className="card-body">
              {orderDetails ? (
                <>
                  <div style={{ marginBottom: "var(--space-md)" }}>
                    <h4 style={{ marginBottom: "var(--space-sm)" }}>{orderDetails.restaurantName}</h4>
                    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-xs)" }}>
                      {orderDetails.items?.map((item: any, index: number) => (
                        <div key={index} style={{ 
                          display: "flex", 
                          justifyContent: "space-between",
                          fontSize: "var(--font-size-sm)"
                        }}>
                          <span>{item.name} × {item.qty}</span>
                          <span>₹{item.price * item.qty}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div style={{ 
                    borderTop: "1px solid var(--border-light)", 
                    paddingTop: "var(--space-md)",
                    marginTop: "var(--space-md)"
                  }}>
                    <div style={{ 
                      display: "flex", 
                      justifyContent: "space-between", 
                      fontWeight: "700",
                      fontSize: "var(--font-size-lg)"
                    }}>
                      <span>Total Amount</span>
                      <span>₹{orderDetails.total}</span>
                    </div>
                  </div>
                </>
              ) : (
                <div style={{ textAlign: "center" }}>
                  <div className="spinner" style={{ marginBottom: "var(--space-md)" }}></div>
                  <p>Loading order details...</p>
                </div>
              )}
            </div>
          </div>

          {/* Payment Section */}
          <div className="card">
            <div className="card-header">
              <h3>Payment Details</h3>
              <p className="text-muted">Choose your preferred payment method</p>
            </div>
            <div className="card-body">
              {/* Payment Method Selection */}
              <div className="form-group" style={{ marginBottom: "var(--space-lg)" }}>
                <label className="form-label">Payment Method</label>
                <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-sm)" }}>
                  <label style={{ 
                    display: "flex", 
                    alignItems: "center", 
                    gap: "var(--space-sm)", 
                    cursor: "pointer",
                    padding: "var(--space-sm)",
                    border: paymentMethod === 'cash' ? "2px solid var(--primary)" : "1px solid var(--border-light)",
                    borderRadius: "var(--radius-md)",
                    backgroundColor: paymentMethod === 'cash' ? "var(--bg-primary-subtle)" : "transparent"
                  }}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cash"
                      checked={paymentMethod === 'cash'}
                      onChange={(e) => setPaymentMethod(e.target.value as any)}
                    />
                    <div>
                      <div style={{ fontWeight: "600" }}>💰 Cash on Delivery</div>
                      <div style={{ fontSize: "var(--font-size-sm)", color: "var(--text-muted)" }}>
                        Pay when your order is delivered
                      </div>
                    </div>
                  </label>
                  
                  <label style={{ 
                    display: "flex", 
                    alignItems: "center", 
                    gap: "var(--space-sm)", 
                    cursor: "pointer",
                    padding: "var(--space-sm)",
                    border: paymentMethod === 'bank_transfer' ? "2px solid var(--primary)" : "1px solid var(--border-light)",
                    borderRadius: "var(--radius-md)",
                    backgroundColor: paymentMethod === 'bank_transfer' ? "var(--bg-primary-subtle)" : "transparent"
                  }}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="bank_transfer"
                      checked={paymentMethod === 'bank_transfer'}
                      onChange={(e) => setPaymentMethod(e.target.value as any)}
                    />
                    <div>
                      <div style={{ fontWeight: "600" }}>🏦 Bank Transfer</div>
                      <div style={{ fontSize: "var(--font-size-sm)", color: "var(--text-muted)" }}>
                        Transfer to restaurant's bank account
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              {/* Cash on Delivery */}
              {paymentMethod === 'cash' && (
                <div>
                  <div style={{ 
                    background: "var(--bg-tertiary)", 
                    padding: "var(--space-lg)", 
                    borderRadius: "var(--radius-md)",
                    textAlign: "center",
                    marginBottom: "var(--space-lg)"
                  }}>
                    <div style={{ fontSize: "3rem", marginBottom: "var(--space-md)" }}>💰</div>
                    <h4 style={{ marginBottom: "var(--space-sm)" }}>Cash on Delivery</h4>
                    <p className="text-muted">
                      Pay ₹{amount} in cash when your order is delivered to your location.
                    </p>
                    <div style={{ 
                      marginTop: "var(--space-md)",
                      padding: "var(--space-sm)",
                      backgroundColor: "var(--bg-warning-subtle)",
                      borderRadius: "var(--radius-sm)",
                      fontSize: "var(--font-size-sm)"
                    }}>
                      <strong>Note:</strong> Please keep exact change ready for faster delivery.
                    </div>
                  </div>
                </div>
              )}

              {/* Bank Transfer */}
              {paymentMethod === 'bank_transfer' && (
                <div>
                  <div style={{ 
                    background: "var(--bg-tertiary)", 
                    padding: "var(--space-lg)", 
                    borderRadius: "var(--radius-md)",
                    marginBottom: "var(--space-lg)"
                  }}>
                    <div style={{ textAlign: "center", marginBottom: "var(--space-md)" }}>
                      <div style={{ fontSize: "3rem", marginBottom: "var(--space-md)" }}>🏦</div>
                      <h4 style={{ marginBottom: "var(--space-sm)" }}>Bank Transfer Details</h4>
                    </div>
                    
                    <div style={{ 
                      background: "white", 
                      padding: "var(--space-md)", 
                      borderRadius: "var(--radius-md)",
                      marginBottom: "var(--space-md)"
                    }}>
                      <h5 style={{ marginBottom: "var(--space-sm)", color: "var(--primary)" }}>
                        Transfer ₹{amount} to:
                      </h5>
                      <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-xs)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span className="text-muted">Account Name:</span>
                          <span style={{ fontWeight: "600" }}>{restaurant}</span>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span className="text-muted">Account Number:</span>
                          <span style={{ fontWeight: "600" }}>1234567890</span>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span className="text-muted">IFSC Code:</span>
                          <span style={{ fontWeight: "600" }}>SBIN0001234</span>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span className="text-muted">Bank:</span>
                          <span style={{ fontWeight: "600" }}>State Bank of India</span>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span className="text-muted">Amount:</span>
                          <span style={{ fontWeight: "600", color: "var(--primary)" }}>₹{amount}</span>
                        </div>
                      </div>
                    </div>

                    <div style={{ 
                      background: "var(--bg-warning-subtle)", 
                      padding: "var(--space-sm)", 
                      borderRadius: "var(--radius-sm)",
                      marginBottom: "var(--space-md)",
                      fontSize: "var(--font-size-sm)"
                    }}>
                      <strong>Important:</strong> Please mention Order ID "{orderId.slice(-8)}" in the transfer description.
                    </div>

                    {/* Screenshot Upload */}
                    <div style={{ marginTop: "var(--space-md)" }}>
                      <label className="form-label" style={{ marginBottom: "var(--space-sm)" }}>
                        Upload Payment Screenshot <span style={{ color: "var(--danger)" }}>*</span>
                      </label>
                      <div style={{ 
                        border: "2px dashed var(--border-light)", 
                        borderRadius: "var(--radius-md)",
                        padding: "var(--space-lg)",
                        textAlign: "center",
                        backgroundColor: screenshot ? "var(--bg-success-subtle)" : "var(--bg-muted)"
                      }}>
                        {screenshot ? (
                          <div>
                            <div style={{ fontSize: "2rem", marginBottom: "var(--space-sm)" }}>✅</div>
                            <p style={{ fontWeight: "600", marginBottom: "var(--space-xs)" }}>
                              {screenshot.name}
                            </p>
                            <p className="text-muted" style={{ fontSize: "var(--font-size-sm)" }}>
                              File size: {(screenshot.size / 1024 / 1024).toFixed(2)} MB
                            </p>
                            <button
                              type="button"
                              onClick={() => setScreenshot(null)}
                              style={{
                                marginTop: "var(--space-sm)",
                                padding: "var(--space-xs) var(--space-sm)",
                                backgroundColor: "var(--danger)",
                                color: "white",
                                border: "none",
                                borderRadius: "var(--radius-sm)",
                                fontSize: "var(--font-size-sm)",
                                cursor: "pointer"
                              }}
                            >
                              Remove
                            </button>
                          </div>
                        ) : (
                          <div>
                            <div style={{ fontSize: "2rem", marginBottom: "var(--space-sm)" }}>📷</div>
                            <p style={{ marginBottom: "var(--space-sm)" }}>
                              Upload screenshot of your bank transfer
                            </p>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleScreenshotUpload}
                              style={{ display: "none" }}
                              id="screenshot-upload"
                            />
                            <label
                              htmlFor="screenshot-upload"
                              className="btn btn-outline"
                              style={{ cursor: "pointer" }}
                            >
                              Choose File
                            </label>
                            <p className="text-muted" style={{ 
                              fontSize: "var(--font-size-xs)", 
                              marginTop: "var(--space-sm)" 
                            }}>
                              Supported formats: JPG, PNG, GIF (Max 5MB)
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-sm)" }}>
                <button 
                  className="btn btn-primary w-full"
                  onClick={markPaid}
                  disabled={loading || (paymentMethod === 'bank_transfer' && !screenshot)}
                >
                  {loading || uploading ? (
                    <>
                      <span className="spinner" style={{ marginRight: "var(--space-sm)" }}></span>
                      {uploading ? "Uploading..." : "Processing..."}
                    </>
                  ) : paymentMethod === 'cash' ? (
                    `Confirm Order - ₹${amount} (Cash on Delivery)`
                  ) : (
                    `Confirm Payment - ₹${amount} (Bank Transfer)`
                  )}
                </button>
                
                <button 
                  className="btn btn-outline w-full"
                  onClick={cancelOrder}
                  disabled={loading}
                >
                  Cancel Order
                </button>
              </div>

              {status && (
                <div style={{ 
                  marginTop: "var(--space-md)", 
                  padding: "var(--space-md)", 
                  background: "var(--success)", 
                  color: "white", 
                  borderRadius: "var(--radius-md)",
                  textAlign: "center"
                }}>
                  ✅ {paymentMethod === 'cash' ? 'Order confirmed! Pay on delivery.' : 'Payment confirmed!'} Redirecting to order details...
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Security Notice */}
        <div className="card" style={{ marginTop: "var(--space-xl)", background: "var(--bg-tertiary)" }}>
          <div style={{ textAlign: "center" }}>
            <h4 style={{ marginBottom: "var(--space-sm)" }}>🔒 Secure Payment</h4>
            <p className="text-muted" style={{ fontSize: "var(--font-size-sm)" }}>
              Your payment information is secure and encrypted. We never store your payment details.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
