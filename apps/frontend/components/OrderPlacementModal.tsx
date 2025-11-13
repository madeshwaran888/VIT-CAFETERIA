"use client";
import { useState, useEffect } from 'react';
import { getUserPhone } from '../lib/supabase';
import { auth } from '../lib/firebase';

interface OrderPlacementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (orderData: {
    pickupLocation: { lat: number; lng: number; address: string };
    paymentMethod: 'cash' | 'bank_transfer';
    customerPhone: string;
    specialInstructions?: string;
  }) => void;
  cart: Array<{ item: any; qty: number }>;
  restaurant: any;
  total: number;
}

export default function OrderPlacementModal({
  isOpen,
  onClose,
  onConfirm,
  cart,
  restaurant,
  total
}: OrderPlacementModalProps) {
  const [step, setStep] = useState(1);
  const [pickupAddress, setPickupAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'bank_transfer'>('cash');
  const [customerPhone, setCustomerPhone] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Fetch user's phone number from Supabase
  useEffect(() => {
    const fetchUserPhone = async () => {
      const user = auth.currentUser;
      if (user) {
        try {
          const phone = await getUserPhone(user.uid);
          if (phone) {
            setCustomerPhone(phone);
          }
        } catch (error) {
          console.error('Error fetching phone:', error);
        }
      }
    };

    if (isOpen) {
      fetchUserPhone();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const validateStep1 = () => {
    const newErrors: Record<string, string> = {};
    
    if (!pickupAddress.trim()) {
      newErrors.location = 'Please enter your pickup location';
    }
    
    if (!customerPhone) {
      newErrors.phone = 'Phone number is required';
    } else if (customerPhone.length !== 10 || !/^\d{10}$/.test(customerPhone)) {
      newErrors.phone = 'Phone number must be exactly 10 digits';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (step === 1 && validateStep1()) {
      setStep(2);
    }
  };

  const handleConfirm = () => {
    if (!pickupAddress.trim()) return;
    
    // Create a simple location object with the address
    onConfirm({
      pickupLocation: {
        lat: 0, // Default coordinates
        lng: 0,
        address: pickupAddress
      },
      paymentMethod,
      customerPhone,
      specialInstructions: specialInstructions.trim() || undefined
    });
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.6)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '1rem',
      overflowY: 'auto'
    }}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '1rem',
        maxWidth: '48rem',
        width: '100%',
        margin: '2rem auto',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        border: '1px solid #e5e7eb',
        overflow: 'hidden'
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '1.5rem',
          borderBottom: '1px solid #e5e7eb',
          background: 'linear-gradient(to right, #2563eb, #1d4ed8)'
        }}>
          <h2 style={{
            fontSize: '1.5rem',
            fontWeight: 'bold',
            color: 'white',
            margin: 0
          }}>
            {step === 1 ? 'Delivery Details' : 'Payment Method'}
          </h2>
          <button
            onClick={onClose}
            style={{
              color: 'white',
              fontSize: '2rem',
              fontWeight: '300',
              lineHeight: 1,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '0 0.5rem'
            }}
          >
            ×
          </button>
        </div>

        {/* Progress Indicator */}
        <div style={{
          padding: '1rem 1.5rem',
          backgroundColor: '#f9fafb'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              color: step >= 1 ? '#2563eb' : '#9ca3af'
            }}>
              <div style={{
                width: '2rem',
                height: '2rem',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: step >= 1 ? '#2563eb' : '#d1d5db',
                color: 'white',
                fontWeight: '600'
              }}>
                1
              </div>
              <span style={{ marginLeft: '0.5rem', fontWeight: '500' }}>Details</span>
            </div>
            <div style={{
              flex: 1,
              height: '4px',
              backgroundColor: '#d1d5db',
              borderRadius: '2px',
              overflow: 'hidden'
            }}>
              <div style={{
                height: '100%',
                width: step >= 2 ? '100%' : '0%',
                backgroundColor: '#2563eb',
                transition: 'width 0.3s'
              }}></div>
            </div>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              color: step >= 2 ? '#2563eb' : '#9ca3af'
            }}>
              <div style={{
                width: '2rem',
                height: '2rem',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: step >= 2 ? '#2563eb' : '#d1d5db',
                color: 'white',
                fontWeight: '600'
              }}>
                2
              </div>
              <span style={{ marginLeft: '0.5rem', fontWeight: '500' }}>Payment</span>
            </div>
          </div>
        </div>

        <div style={{
          padding: '2rem',
          maxHeight: '60vh',
          overflowY: 'auto'
        }}>
          {step === 1 && (
            <div className="space-y-8">
              {/* Order Summary */}
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-6 shadow-sm">
                <h3 className="font-bold text-gray-900 mb-4 text-lg">Order Summary</h3>
                <div className="space-y-3 text-sm text-gray-700">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Restaurant:</span>
                    <span className="font-semibold">{restaurant.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Items:</span>
                    <span className="font-semibold">{cart.length} items</span>
                  </div>
                  <div className="flex justify-between pt-3 border-t border-blue-200">
                    <span className="text-gray-600">Total Amount:</span>
                    <span className="font-bold text-lg text-blue-600">₹{total}</span>
                  </div>
                </div>
              </div>

              {/* Phone Number */}
              <div style={{ marginBottom: '2rem' }}>
                <label style={{
                  display: 'block',
                  fontSize: '1rem',
                  fontWeight: '600',
                  color: '#111827',
                  marginBottom: '0.75rem'
                }}>
                  Contact Number <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <div style={{
                  display: 'flex',
                  boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                  borderRadius: '0.75rem',
                  overflow: 'hidden'
                }}>
                  <span style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    padding: '1rem 1.5rem',
                    border: '1px solid #d1d5db',
                    borderRight: 'none',
                    background: 'linear-gradient(to right, #f9fafb, #f3f4f6)',
                    color: '#374151',
                    fontWeight: '600',
                    fontSize: '1rem'
                  }}>
                    +91
                  </span>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, "").slice(0, 10);
                      setCustomerPhone(value);
                      if (errors.phone) {
                        setErrors({ ...errors, phone: '' });
                      }
                    }}
                    placeholder="Enter 10-digit mobile number"
                    style={{
                      flex: 1,
                      padding: '1rem 1.5rem',
                      border: `1px solid ${errors.phone ? '#fca5a5' : '#d1d5db'}`,
                      backgroundColor: errors.phone ? '#fef2f2' : 'white',
                      fontSize: '1rem',
                      fontWeight: '500',
                      outline: 'none'
                    }}
                    maxLength={10}
                  />
                </div>
                {errors.phone && (
                  <p style={{
                    color: '#dc2626',
                    fontSize: '0.875rem',
                    marginTop: '0.5rem',
                    fontWeight: '500'
                  }}>
                    {errors.phone}
                  </p>
                )}
                <p className="text-gray-500 text-xs mt-2">
                  We'll send order updates via SMS to this number
                </p>
              </div>

              {/* Pickup Location */}
              <div style={{ marginBottom: '2rem' }}>
                <label style={{
                  display: 'block',
                  fontSize: '1rem',
                  fontWeight: '600',
                  color: '#111827',
                  marginBottom: '0.75rem'
                }}>
                  Pickup Location <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <textarea
                  value={pickupAddress}
                  onChange={(e) => {
                    setPickupAddress(e.target.value);
                    if (errors.location) {
                      setErrors({ ...errors, location: '' });
                    }
                  }}
                  placeholder="Enter your pickup address (e.g., Main Gate, Library, Hostel Block A)"
                  style={{
                    width: '100%',
                    padding: '1rem 1.5rem',
                    border: `1px solid ${errors.location ? '#fca5a5' : '#d1d5db'}`,
                    borderRadius: '0.75rem',
                    backgroundColor: errors.location ? '#fef2f2' : 'white',
                    boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                    fontSize: '1rem',
                    fontWeight: '500',
                    resize: 'none',
                    outline: 'none',
                    fontFamily: 'inherit'
                  }}
                  rows={4}
                  maxLength={200}
                />
                {errors.location && (
                  <p style={{
                    color: '#dc2626',
                    fontSize: '0.875rem',
                    marginTop: '0.5rem',
                    fontWeight: '500'
                  }}>
                    {errors.location}
                  </p>
                )}
                <p className="text-gray-500 text-xs mt-2">
                  {pickupAddress.length}/200 characters
                </p>
              </div>

              {/* Special Instructions */}
              <div>
                <label className="block text-base font-semibold text-gray-900 mb-3">
                  Special Instructions <span className="text-gray-400 font-normal text-sm">(Optional)</span>
                </label>
                <textarea
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="E.g., Extra spicy, no onions, call before delivery..."
                  className="w-full px-6 py-4 border border-gray-300 bg-white rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 focus:outline-none transition-all shadow-sm text-base font-medium resize-none"
                  rows={4}
                  maxLength={500}
                />
                <div className="flex justify-between items-center mt-2">
                  <p className="text-gray-500 text-xs">
                    Add any special requests for your order
                  </p>
                  <p className="text-gray-400 text-xs">
                    {specialInstructions.length}/500
                  </p>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-8">
              {/* Order Review */}
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-xl p-6 shadow-sm">
                <h3 className="font-bold text-gray-900 mb-4 text-lg">Order Review</h3>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between items-start">
                    <span className="text-gray-600 font-medium">Restaurant:</span>
                    <span className="font-semibold text-gray-900 text-right">{restaurant.name}</span>
                  </div>
                  <div className="flex justify-between items-start">
                    <span className="text-gray-600 font-medium">Pickup:</span>
                    <span className="text-gray-900 text-right max-w-xs">{pickupAddress}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 font-medium">Contact:</span>
                    <span className="text-gray-900">+91 {customerPhone}</span>
                  </div>
                  <div className="pt-3 border-t border-blue-200">
                    <p className="text-gray-600 font-medium mb-2">Order Items:</p>
                    <ul className="space-y-2">
                      {cart.map((item, index) => (
                        <li key={index} className="flex justify-between text-gray-700">
                          <span>{item.item.name} × {item.qty}</span>
                          <span className="font-semibold">₹{item.item.price * item.qty}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex justify-between pt-3 border-t border-blue-300">
                    <span className="text-gray-900 font-bold">Total Amount:</span>
                    <span className="font-bold text-xl text-blue-600">₹{total}</span>
                  </div>
                </div>
              </div>

              {/* Payment Method Selection */}
              <div style={{ marginBottom: '2rem' }}>
                <label style={{
                  display: 'block',
                  fontSize: '1rem',
                  fontWeight: '600',
                  color: '#111827',
                  marginBottom: '1rem'
                }}>
                  Select Payment Method <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <label style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '1rem',
                    padding: '1.5rem',
                    border: `2px solid ${paymentMethod === 'cash' ? '#3b82f6' : '#e5e7eb'}`,
                    borderRadius: '0.75rem',
                    cursor: 'pointer',
                    backgroundColor: paymentMethod === 'cash' ? '#eff6ff' : 'white',
                    boxShadow: paymentMethod === 'cash' ? '0 4px 6px -1px rgba(0, 0, 0, 0.1)' : 'none',
                    transition: 'all 0.2s'
                  }}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cash"
                      checked={paymentMethod === 'cash'}
                      onChange={(e) => setPaymentMethod(e.target.value as 'cash')}
                      style={{
                        marginTop: '0.25rem',
                        width: '1.25rem',
                        height: '1.25rem',
                        accentColor: '#3b82f6'
                      }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        marginBottom: '0.5rem',
                        flexWrap: 'wrap'
                      }}>
                        <span style={{
                          fontWeight: '600',
                          color: '#111827',
                          fontSize: '1rem'
                        }}>Cash on Delivery</span>
                        <span style={{
                          padding: '0.25rem 0.75rem',
                          backgroundColor: '#dcfce7',
                          color: '#166534',
                          fontSize: '0.75rem',
                          fontWeight: '600',
                          borderRadius: '9999px'
                        }}>Recommended</span>
                      </div>
                      <p style={{
                        fontSize: '0.875rem',
                        color: '#6b7280',
                        margin: 0
                      }}>
                        Pay with cash when you collect your order. No advance payment required.
                      </p>
                    </div>
                  </label>

                  <label style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '1rem',
                    padding: '1.5rem',
                    border: `2px solid ${paymentMethod === 'bank_transfer' ? '#3b82f6' : '#e5e7eb'}`,
                    borderRadius: '0.75rem',
                    cursor: 'pointer',
                    backgroundColor: paymentMethod === 'bank_transfer' ? '#eff6ff' : 'white',
                    boxShadow: paymentMethod === 'bank_transfer' ? '0 4px 6px -1px rgba(0, 0, 0, 0.1)' : 'none',
                    transition: 'all 0.2s'
                  }}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="bank_transfer"
                      checked={paymentMethod === 'bank_transfer'}
                      onChange={(e) => setPaymentMethod(e.target.value as 'bank_transfer')}
                      style={{
                        marginTop: '0.25rem',
                        width: '1.25rem',
                        height: '1.25rem',
                        accentColor: '#3b82f6'
                      }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{
                        fontWeight: '600',
                        color: '#111827',
                        fontSize: '1rem',
                        marginBottom: '0.5rem'
                      }}>
                        Bank Transfer / UPI
                      </div>
                      <p style={{
                        fontSize: '0.875rem',
                        color: '#6b7280',
                        margin: 0
                      }}>
                        Transfer money online. You'll need to upload payment screenshot for verification.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Payment Method Info */}
              {paymentMethod === 'bank_transfer' && (
                <div style={{
                  background: 'linear-gradient(to right, #fffbeb, #fef3c7)',
                  border: '1px solid #fcd34d',
                  borderRadius: '0.75rem',
                  padding: '1.25rem',
                  boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
                  marginBottom: '2rem'
                }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                    <div>
                      <h4 className="font-semibold text-gray-900 mb-2">Next Steps for Bank Transfer</h4>
                      <p className="text-sm text-gray-700 mb-3">
                        After placing your order, you'll be redirected to complete the payment:
                      </p>
                      <ul className="text-sm text-gray-700 space-y-2">
                        <li className="flex items-start gap-2">
                          <span className="text-blue-600 font-bold">1.</span>
                          <span>View restaurant's bank account or UPI details</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-blue-600 font-bold">2.</span>
                          <span>Transfer exactly <strong>₹{total}</strong></span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-blue-600 font-bold">3.</span>
                          <span>Upload payment screenshot for verification</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-blue-600 font-bold">4.</span>
                          <span>Order confirmed after payment verification</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center px-8 py-6 border-t bg-gradient-to-r from-gray-50 to-gray-100">
          <div className="text-sm font-semibold text-gray-600">
            Step {step} of 2
          </div>
          <div className="flex space-x-4">
            {step === 2 && (
              <button
                onClick={() => setStep(1)}
                style={{
                  padding: '0.75rem 1.5rem',
                  border: '2px solid #d1d5db',
                  color: '#374151',
                  borderRadius: '0.75rem',
                  backgroundColor: 'white',
                  fontWeight: '500',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                Back
              </button>
            )}
            <button
              onClick={onClose}
              style={{
                padding: '0.75rem 1.5rem',
                border: '2px solid #d1d5db',
                color: '#374151',
                borderRadius: '0.75rem',
                backgroundColor: 'white',
                fontWeight: '500',
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
            >
              Cancel
            </button>
            {step === 1 ? (
              <button
                onClick={handleNext}
                style={{
                  padding: '0.75rem 2rem',
                  background: 'linear-gradient(to right, #2563eb, #1d4ed8)',
                  color: 'white',
                  borderRadius: '0.75rem',
                  border: 'none',
                  fontWeight: '600',
                  cursor: 'pointer',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  transition: 'all 0.2s'
                }}
              >
                Continue
              </button>
            ) : (
              <button
                onClick={handleConfirm}
                style={{
                  padding: '0.75rem 2rem',
                  background: 'linear-gradient(to right, #16a34a, #15803d)',
                  color: 'white',
                  borderRadius: '0.75rem',
                  border: 'none',
                  fontWeight: '600',
                  cursor: 'pointer',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  transition: 'all 0.2s'
                }}
              >
                Place Order
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
