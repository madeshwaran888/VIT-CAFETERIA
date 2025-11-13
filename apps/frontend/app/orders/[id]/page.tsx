"use client";
import { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../../../lib/firebase';
import Link from 'next/link';

export default function OrderDetailPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const orderId = params.id as string;
  
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const success = searchParams.get('success');
  const payment = searchParams.get('payment');

  useEffect(() => {
    if (orderId) {
      // Set up real-time listener for order updates
      const unsubscribe = onSnapshot(
        doc(db, 'orders', orderId),
        (doc) => {
          if (doc.exists()) {
            setOrder({ id: doc.id, ...doc.data() });
          } else {
            setError('Order not found');
          }
          setLoading(false);
        },
        (error) => {
          console.error('Error fetching order:', error);
          setError('Failed to load order details');
          setLoading(false);
        }
      );

      return () => unsubscribe();
    }
  }, [orderId]);

  const getStatusIcon = (status: string) => {
    return ''; // Removed emojis for professional look
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return 'Order Placed';
      case 'confirmed': return 'Order Confirmed';
      case 'preparing': return 'Being Prepared';
      case 'ready': return 'Ready for Pickup';
      case 'out_for_delivery': return 'Out for Delivery';
      case 'delivered': return 'Delivered';
      case 'cancelled': return 'Cancelled';
      default: return status;
    }
  };

  const getPaymentStatusIcon = (paymentStatus: string) => {
    return ''; // Removed emojis for professional look
  };

  const getPaymentStatusText = (paymentStatus: string) => {
    switch (paymentStatus) {
      case 'pending': return 'Payment Pending';
      case 'screenshot_uploaded': return 'Payment Screenshot Uploaded';
      case 'verified': return 'Payment Verified';
      case 'failed': return 'Payment Failed';
      default: return paymentStatus;
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p>Loading order details...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Order Not Found</h1>
          <p className="text-gray-600 mb-6">{error || 'The order you\'re looking for doesn\'t exist.'}</p>
          <Link href="/orders" className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700">
            View All Orders
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
        {/* Success Messages */}
        {success && (
          <div style={{
            background: 'linear-gradient(to right, #f0fdf4, #dcfce7)',
            border: '2px solid #86efac',
            borderRadius: '1rem',
            padding: '2rem',
            marginBottom: '1.5rem',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
          }}>
            <h3 style={{
              fontWeight: 'bold',
              color: '#14532d',
              fontSize: '1.5rem',
              marginBottom: '0.75rem',
              margin: 0
            }}>Order Placed Successfully</h3>
            <p style={{
              color: '#15803d',
              fontSize: '1rem',
              margin: 0,
              lineHeight: '1.6'
            }}>
              Your order has been placed and the restaurant has been notified via SMS.
            </p>
          </div>
        )}

        {payment === 'uploaded' && (
          <div style={{
            background: 'linear-gradient(to right, #eff6ff, #dbeafe)',
            border: '2px solid #93c5fd',
            borderRadius: '1rem',
            padding: '2rem',
            marginBottom: '1.5rem',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
          }}>
            <h3 style={{
              fontWeight: 'bold',
              color: '#1e3a8a',
              fontSize: '1.5rem',
              marginBottom: '0.75rem',
              margin: 0
            }}>Payment Screenshot Uploaded</h3>
            <p style={{
              color: '#1d4ed8',
              fontSize: '1rem',
              margin: 0,
              lineHeight: '1.6'
            }}>
              Your payment proof has been submitted. The restaurant will verify and confirm your order soon.
            </p>
          </div>
        )}

        {/* Order Header */}
        <div style={{
          background: 'linear-gradient(to bottom right, #ffffff, #f9fafb)',
          borderRadius: '1rem',
          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
          padding: '2rem',
          marginBottom: '1.5rem',
          border: '1px solid #e5e7eb'
        }}>
          <div style={{ marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
              <h1 style={{
                fontSize: '2rem',
                fontWeight: 'bold',
                color: '#111827',
                margin: 0
              }}>
                Order #{orderId.slice(-8).toUpperCase()}
              </h1>
              <span style={{
                padding: '0.25rem 0.75rem',
                borderRadius: '9999px',
                fontSize: '0.875rem',
                fontWeight: '600',
                backgroundColor: 
                  order.status === 'delivered' ? '#dcfce7' :
                  order.status === 'ready' ? '#f3e8ff' :
                  order.status === 'preparing' ? '#fed7aa' :
                  order.status === 'confirmed' ? '#dbeafe' :
                  '#f3f4f6',
                color:
                  order.status === 'delivered' ? '#166534' :
                  order.status === 'ready' ? '#6b21a8' :
                  order.status === 'preparing' ? '#9a3412' :
                  order.status === 'confirmed' ? '#1e40af' :
                  '#374151'
              }}>
                {getStatusText(order.status)}
              </span>
            </div>
            <p style={{
              color: '#6b7280',
              fontSize: '0.875rem',
              margin: 0
            }}>
              {new Date(order.createdAt).toLocaleDateString('en-IN', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </p>
          </div>

          {/* Restaurant Info */}
          <div style={{
            borderTop: '1px solid #e5e7eb',
            paddingTop: '1rem'
          }}>
            <h3 style={{
              fontWeight: '600',
              color: '#111827',
              marginBottom: '0.5rem',
              fontSize: '0.875rem',
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}>Restaurant</h3>
            <p style={{
              color: '#374151',
              fontSize: '1.125rem',
              fontWeight: '500',
              margin: 0
            }}>{order.restaurantName}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Order Details */}
          <div style={{
            backgroundColor: 'white',
            borderRadius: '1rem',
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
            padding: '1.5rem',
            border: '1px solid #e5e7eb'
          }}>
            <h2 style={{
              fontSize: '1.25rem',
              fontWeight: 'bold',
              marginBottom: '1.25rem',
              color: '#111827'
            }}>
              Order Details
            </h2>
            
            {/* Items */}
            <div className="space-y-3 mb-6">
              {order.items?.map((item: any, index: number) => (
                <div key={index} className="flex justify-between items-center py-3 border-b border-gray-100 last:border-0">
                  <div className="flex-1">
                    <div className="font-semibold text-gray-900">{item.name}</div>
                    <div className="text-sm text-gray-500 mt-1">Qty: {item.qty} × ₹{item.price}</div>
                  </div>
                  <div className="font-bold text-gray-900">₹{item.price * item.qty}</div>
                </div>
              ))}
            </div>

            {/* Total */}
            <div className="border-t-2 border-gray-200 pt-4">
              <div className="flex justify-between items-center">
                <span className="text-lg font-bold text-gray-900">Total Amount</span>
                <span className="text-2xl font-bold text-green-600">₹{order.total}</span>
              </div>
            </div>

            {/* Special Instructions */}
            {order.specialInstructions && (
              <div style={{
                marginTop: '1.5rem',
                padding: '1rem',
                background: 'linear-gradient(to right, #fffbeb, #fef3c7)',
                border: '1px solid #fcd34d',
                borderRadius: '0.5rem'
              }}>
                <h4 style={{
                  fontWeight: '600',
                  color: '#111827',
                  marginBottom: '0.25rem',
                  fontSize: '0.875rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em'
                }}>Special Instructions</h4>
                <p style={{
                  color: '#374151',
                  fontSize: '0.875rem',
                  margin: 0
                }}>{order.specialInstructions}</p>
              </div>
            )}
          </div>

          {/* Delivery & Payment Info */}
          <div className="space-y-6">
            {/* Pickup Location */}
            {order.pickupLocation && (
              <div style={{
                backgroundColor: 'white',
                borderRadius: '1rem',
                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                padding: '1.5rem',
                border: '1px solid #e5e7eb'
              }}>
                <h2 style={{
                  fontSize: '1.25rem',
                  fontWeight: 'bold',
                  marginBottom: '1rem',
                  color: '#111827'
                }}>
                  Pickup Location
                </h2>
                <p style={{
                  color: '#374151',
                  fontWeight: '500',
                  marginBottom: '0.75rem'
                }}>{order.pickupLocation.address}</p>
                <p style={{
                  fontSize: '0.75rem',
                  color: '#9ca3af'
                }}>
                  {order.pickupLocation.lat.toFixed(6)}, {order.pickupLocation.lng.toFixed(6)}
                </p>
              </div>
            )}

            {/* Contact Info */}
            <div style={{
              backgroundColor: 'white',
              borderRadius: '1rem',
              boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
              padding: '1.5rem',
              border: '1px solid #e5e7eb'
            }}>
              <h2 style={{
                fontSize: '1.25rem',
                fontWeight: 'bold',
                marginBottom: '1rem',
                color: '#111827'
              }}>
                Contact Information
              </h2>
              <div style={{ marginBottom: '0.75rem' }}>
                <span style={{ color: '#6b7280', marginRight: '0.5rem' }}>Your Phone:</span>
                <span style={{ color: '#111827', fontWeight: '600' }}>+91 {order.customerPhone || 'Not provided'}</span>
              </div>
              <p style={{
                fontSize: '0.875rem',
                color: '#6b7280',
                backgroundColor: '#eff6ff',
                padding: '0.75rem',
                borderRadius: '0.5rem',
                border: '1px solid #dbeafe',
                margin: 0
              }}>
                The restaurant will contact you on this number for order updates
              </p>
            </div>

            {/* Payment Information */}
            <div style={{
              backgroundColor: 'white',
              borderRadius: '1rem',
              boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
              padding: '1.5rem',
              border: '1px solid #e5e7eb'
            }}>
              <h2 style={{
                fontSize: '1.25rem',
                fontWeight: 'bold',
                marginBottom: '1rem',
                color: '#111827'
              }}>
                Payment Information
              </h2>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <span className="text-gray-600 font-medium">Payment Method:</span>
                  <span className="font-semibold text-gray-900">
                    {order.payment?.method === 'cash_on_delivery' ? 'Cash on Delivery' : 'Bank Transfer'}
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <span className="text-gray-600 font-medium">Payment Status:</span>
                  <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                    order.payment?.status === 'verified' ? 'bg-green-100 text-green-700' :
                    order.payment?.status === 'screenshot_uploaded' ? 'bg-blue-100 text-blue-700' :
                    'bg-yellow-100 text-yellow-700'
                  }`}>
                    {getPaymentStatusText(order.payment?.status)}
                  </span>
                </div>
                
                {order.payment?.method === 'bank_transfer' && order.payment?.status === 'pending' && (
                  <div style={{ marginTop: '1rem' }}>
                    <Link
                      href={`/pay/bank-transfer?orderId=${order.id}&amount=${order.total}&restaurant=${order.restaurantName}`}
                      style={{
                        width: '100%',
                        background: 'linear-gradient(to right, #2563eb, #1d4ed8)',
                        color: 'white',
                        padding: '0.75rem 1rem',
                        borderRadius: '0.5rem',
                        textAlign: 'center',
                        display: 'block',
                        fontWeight: '600',
                        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                        transition: 'all 0.2s',
                        textDecoration: 'none'
                      }}
                    >
                      Complete Payment
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Order Timeline */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '1rem',
          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
          padding: '1.5rem',
          marginTop: '1.5rem',
          border: '1px solid #e5e7eb'
        }}>
          <h2 style={{
            fontSize: '1.25rem',
            fontWeight: 'bold',
            marginBottom: '1.5rem',
            color: '#111827'
          }}>
            Order Timeline
          </h2>
          <div style={{ position: 'relative' }}>
            {/* Vertical line */}
            <div style={{
              position: 'absolute',
              left: '1rem',
              top: '2rem',
              bottom: '2rem',
              width: '2px',
              backgroundColor: '#e5e7eb'
            }}></div>
            
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', position: 'relative', marginBottom: '1.5rem' }}>
              <div style={{
                width: '2rem',
                height: '2rem',
                background: 'linear-gradient(to bottom right, #10b981, #059669)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                zIndex: 10,
                color: 'white',
                fontWeight: 'bold',
                fontSize: '0.875rem'
              }}>
                1
              </div>
              <div className="flex-1 pt-1">
                <div className="font-semibold text-gray-900">Order Placed</div>
                <div className="text-sm text-gray-500 mt-1">
                  {new Date(order.createdAt).toLocaleString('en-IN')}
                </div>
              </div>
            </div>
            
            {order.status !== 'pending' ? (
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', position: 'relative', marginBottom: '1.5rem' }}>
                <div style={{
                  width: '2rem',
                  height: '2rem',
                  background: 'linear-gradient(to bottom right, #3b82f6, #2563eb)',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  zIndex: 10,
                  color: 'white',
                  fontWeight: 'bold',
                  fontSize: '0.875rem'
                }}>
                  2
                </div>
                <div className="flex-1 pt-1">
                  <div className="font-semibold text-gray-900">Order Confirmed</div>
                  <div className="text-sm text-gray-500 mt-1">Restaurant accepted your order</div>
                </div>
              </div>
            ) : (
              <div className="flex items-start space-x-4 relative">
                <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center z-10">
                  <span className="text-white font-bold text-sm">2</span>
                </div>
                <div className="flex-1 pt-1">
                  <div className="font-medium text-gray-400">Order Confirmed</div>
                  <div className="text-sm text-gray-400 mt-1">Waiting for restaurant confirmation</div>
                </div>
              </div>
            )}
            
            {['preparing', 'ready', 'out_for_delivery', 'delivered'].includes(order.status) ? (
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', position: 'relative', marginBottom: '1.5rem' }}>
                <div style={{
                  width: '2rem',
                  height: '2rem',
                  background: 'linear-gradient(to bottom right, #f97316, #ea580c)',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  zIndex: 10,
                  color: 'white',
                  fontWeight: 'bold',
                  fontSize: '0.875rem'
                }}>
                  3
                </div>
                <div className="flex-1 pt-1">
                  <div className="font-semibold text-gray-900">Being Prepared</div>
                  <div className="text-sm text-gray-500 mt-1">Your food is being prepared</div>
                </div>
              </div>
            ) : order.status !== 'pending' ? (
              <div className="flex items-start space-x-4 relative">
                <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center z-10">
                  <span className="text-white font-bold text-sm">3</span>
                </div>
                <div className="flex-1 pt-1">
                  <div className="font-medium text-gray-400">Being Prepared</div>
                  <div className="text-sm text-gray-400 mt-1">Preparation will start soon</div>
                </div>
              </div>
            ) : null}
            
            {['ready', 'out_for_delivery', 'delivered'].includes(order.status) ? (
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', position: 'relative', marginBottom: '1.5rem' }}>
                <div style={{
                  width: '2rem',
                  height: '2rem',
                  background: 'linear-gradient(to bottom right, #a855f7, #9333ea)',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  zIndex: 10,
                  color: 'white',
                  fontWeight: 'bold',
                  fontSize: '0.875rem'
                }}>
                  4
                </div>
                <div className="flex-1 pt-1">
                  <div className="font-semibold text-gray-900">Ready for Pickup</div>
                  <div className="text-sm text-gray-500 mt-1">Your order is ready!</div>
                </div>
              </div>
            ) : ['preparing', 'confirmed'].includes(order.status) ? (
              <div className="flex items-start space-x-4 relative">
                <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center z-10">
                  <span className="text-white font-bold text-sm">4</span>
                </div>
                <div className="flex-1 pt-1">
                  <div className="font-medium text-gray-400">Ready for Pickup</div>
                  <div className="text-sm text-gray-400 mt-1">Will be ready soon</div>
                </div>
              </div>
            ) : null}
            
            {order.status === 'delivered' ? (
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', position: 'relative' }}>
                <div style={{
                  width: '2rem',
                  height: '2rem',
                  background: 'linear-gradient(to bottom right, #10b981, #059669)',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  zIndex: 10,
                  color: 'white',
                  fontWeight: 'bold',
                  fontSize: '0.875rem'
                }}>
                  5
                </div>
                <div className="flex-1 pt-1">
                  <div className="font-semibold text-gray-900">Order Completed</div>
                  <div className="text-sm text-gray-500 mt-1">Thank you for your order!</div>
                </div>
              </div>
            ) : ['ready', 'preparing', 'confirmed'].includes(order.status) ? (
              <div className="flex items-start space-x-4 relative">
                <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center z-10">
                  <span className="text-white font-bold text-sm">5</span>
                </div>
                <div className="flex-1 pt-1">
                  <div className="font-medium text-gray-400">Order Completed</div>
                  <div className="text-sm text-gray-400 mt-1">Pending completion</div>
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{
          display: 'flex',
          flexDirection: 'row',
          justifyContent: 'center',
          gap: '1rem',
          marginTop: '2rem',
          flexWrap: 'wrap'
        }}>
          <Link
            href="/orders"
            style={{
              background: 'linear-gradient(to right, #4b5563, #374151)',
              color: 'white',
              padding: '0.75rem 2rem',
              borderRadius: '0.5rem',
              fontWeight: '600',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
              transition: 'all 0.2s',
              textDecoration: 'none',
              display: 'inline-block'
            }}
          >
            All Orders
          </Link>
          <Link
            href={`/restaurants/${order.restaurantId}`}
            style={{
              background: 'linear-gradient(to right, #2563eb, #1d4ed8)',
              color: 'white',
              padding: '0.75rem 2rem',
              borderRadius: '0.5rem',
              fontWeight: '600',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
              transition: 'all 0.2s',
              textDecoration: 'none',
              display: 'inline-block'
            }}
          >
            Order Again
          </Link>
        </div>
      </div>
    </div>
    </div>
  );
}