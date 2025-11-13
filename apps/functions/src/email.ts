import * as functions from "firebase-functions/v1";
import * as admin from "firebase-admin";

// Firebase native email using Firestore collection
// The Firebase Extension "Trigger Email" will process emails from the 'mail' collection
const fromEmail = "noreply@cafeteria-vit.com";

interface EmailNotificationData {
  to: string;
  subject: string;
  message: string;
  orderId?: string;
  restaurantName?: string;
}

/**
 * Send email notification via Firebase Extension
 */
export const sendEmailNotification = functions.https.onCall(async (data: EmailNotificationData, context) => {
  // Verify authentication
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  }

  const { to, subject, message } = data;

  if (!to || !subject || !message) {
    throw new functions.https.HttpsError('invalid-argument', 'Email, subject, and message are required');
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(to)) {
    throw new functions.https.HttpsError('invalid-argument', 'Invalid email address format');
  }

  try {
    // Use Firebase Extension - write to 'mail' collection
    const emailDoc = {
      to: [to],
      message: {
        subject: subject,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: #2563eb; color: white; padding: 20px; text-align: center;">
              <h1 style="margin: 0;">🍽️ Cafeteria VIT</h1>
            </div>
            <div style="padding: 20px; background: #f9fafb;">
              <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                ${message.replace(/\n/g, '<br>')}
              </div>
              <div style="text-align: center; margin-top: 20px; color: #6b7280; font-size: 12px;">
                <p>This is an automated notification from Cafeteria VIT</p>
                <p>Please do not reply to this email</p>
              </div>
            </div>
          </div>
        `,
        text: message.replace(/<[^>]*>/g, '') // Strip HTML for text version
      },
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      orderId: data.orderId || null
    };

    // Write to 'mail' collection - Firebase Extension will process it
    await admin.firestore().collection('mail').add(emailDoc);

    functions.logger.info('Email queued successfully', { 
      to: to,
      subject: subject,
      orderId: data.orderId 
    });

    return { success: true, emailQueued: true };
  } catch (error) {
    functions.logger.error('Failed to queue email', error);
    throw new functions.https.HttpsError('internal', 'Failed to queue email notification');
  }
});

/**
 * Send order status update email notification
 */
export const sendOrderStatusUpdate = functions.firestore
  .document('orders/{orderId}')
  .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();
    const orderId = context.params.orderId;

    // Only send notification if status changed
    if (before.status === after.status) {
      return null;
    }

    try {
      // Get user email
      const userDoc = await admin.firestore().collection('users').doc(after.userId).get();
      const userData = userDoc.data();
      
      if (!userData?.email) {
        functions.logger.warn('User email not found', { userId: after.userId });
        return null;
      }

      // Get restaurant name
      const restaurantDoc = await admin.firestore().collection('restaurants').doc(after.restaurantId).get();
      const restaurantData = restaurantDoc.data();
      const restaurantName = restaurantData?.name || 'Restaurant';

      // Create status message
      const statusMessages: { [key: string]: string } = {
        'confirmed': 'Your order has been confirmed and is being prepared.',
        'preparing': 'Your order is being prepared by our kitchen staff.',
        'out_for_delivery': 'Your order is out for delivery!',
        'delivered': 'Your order has been delivered. Enjoy your meal!',
        'cancelled': 'Your order has been cancelled.'
      };

      const statusEmojis: { [key: string]: string } = {
        'confirmed': '✅',
        'preparing': '👨‍🍳',
        'out_for_delivery': '🚚',
        'delivered': '🎉',
        'cancelled': '❌'
      };

      const subject = `${statusEmojis[after.status] || '📋'} Order Update - ${restaurantName}`;
      
      const message = `
        <h2 style="color: #2563eb; margin-bottom: 20px;">${statusEmojis[after.status] || '📋'} Order Status Update</h2>
        
        <div style="background: #f0f9ff; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
          <h3 style="margin: 0 0 10px 0; color: #1e40af;">Order #${orderId.slice(-8)}</h3>
          <p style="margin: 0; font-size: 16px;"><strong>Restaurant:</strong> ${restaurantName}</p>
        </div>
        
        <div style="background: #ecfdf5; padding: 15px; border-radius: 8px; border-left: 4px solid #10b981;">
          <p style="margin: 0; font-size: 16px; color: #065f46;">
            <strong>${statusMessages[after.status] || 'Order status updated'}</strong>
          </p>
        </div>
        
        <div style="margin-top: 20px; padding: 15px; background: #f9fafb; border-radius: 8px;">
          <h4 style="margin: 0 0 10px 0; color: #374151;">Order Details:</h4>
          <p style="margin: 5px 0;"><strong>Total Amount:</strong> ₹${after.total}</p>
          <p style="margin: 5px 0;"><strong>Order Time:</strong> ${new Date(after.createdAt?.toDate?.() || after.createdAt).toLocaleString()}</p>
          ${after.items ? `
            <div style="margin-top: 10px;">
              <strong>Items:</strong>
              <ul style="margin: 5px 0; padding-left: 20px;">
                ${after.items.map((item: any) => `<li>${item.name} × ${item.qty || 1} - ₹${item.price}</li>`).join('')}
              </ul>
            </div>
          ` : ''}
        </div>
        
        <div style="text-align: center; margin-top: 30px;">
          <p style="color: #6b7280; font-size: 14px;">
            Thank you for choosing ${restaurantName}! 🍽️
          </p>
        </div>
      `;

      // Send email via Firebase Extension
      const emailDoc = {
        to: [userData.email],
        message: {
          subject: subject,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <div style="background: #2563eb; color: white; padding: 20px; text-align: center;">
                <h1 style="margin: 0;">🍽️ Cafeteria VIT</h1>
              </div>
              <div style="padding: 20px; background: #f9fafb;">
                <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                  ${message}
                </div>
                <div style="text-align: center; margin-top: 20px; color: #6b7280; font-size: 12px;">
                  <p>This is an automated notification from Cafeteria VIT</p>
                  <p>Please do not reply to this email</p>
                </div>
              </div>
            </div>
          `,
          text: message.replace(/<[^>]*>/g, '') // Strip HTML for text version
        },
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        orderId: orderId,
        type: 'order_status_update'
      };

      await admin.firestore().collection('mail').add(emailDoc);

      functions.logger.info('Order status email sent', { 
        orderId, 
        status: after.status, 
        email: userData.email 
      });

      return null;
    } catch (error) {
      functions.logger.error('Failed to send order status email', error);
      return null;
    }
  });

/**
 * Send new order notification email to restaurant owner
 */
export const sendNewOrderNotification = functions.firestore
  .document('orders/{orderId}')
  .onCreate(async (snap, context) => {
    const orderData = snap.data();
    const orderId = context.params.orderId;

    try {
      // Get restaurant data and owner email
      const restaurantDoc = await admin.firestore().collection('restaurants').doc(orderData.restaurantId).get();
      const restaurantData = restaurantDoc.data();
      
      if (!restaurantData?.ownerId) {
        functions.logger.warn('Restaurant owner not found', { restaurantId: orderData.restaurantId });
        return null;
      }

      // Get restaurant owner email
      const ownerDoc = await admin.firestore().collection('users').doc(restaurantData.ownerId).get();
      const ownerData = ownerDoc.data();
      
      if (!ownerData?.email) {
        functions.logger.warn('Restaurant owner email not found', { ownerId: restaurantData.ownerId });
        return null;
      }

      // Get customer details
      const userDoc = await admin.firestore().collection('users').doc(orderData.userId).get();
      const userData = userDoc.data();
      const customerName = userData?.name || userData?.email?.split('@')[0] || 'Customer';
      const customerEmail = userData?.email || 'Not provided';

      const subject = `🔔 New Order Received - ${restaurantData.name}`;
      
      const message = `
        <h2 style="color: #059669; margin-bottom: 20px;">🔔 New Order Received!</h2>
        
        <div style="background: #ecfdf5; padding: 15px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #10b981;">
          <h3 style="margin: 0 0 10px 0; color: #065f46;">Order #${orderId.slice(-8)}</h3>
          <p style="margin: 0; font-size: 16px;"><strong>Restaurant:</strong> ${restaurantData.name}</p>
        </div>
        
        <div style="background: #f0f9ff; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
          <h4 style="margin: 0 0 10px 0; color: #1e40af;">Customer Information</h4>
          <p style="margin: 5px 0;"><strong>Name:</strong> ${customerName}</p>
          <p style="margin: 5px 0;"><strong>Email:</strong> ${customerEmail}</p>
        </div>
        
        <div style="background: #fffbeb; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
          <h4 style="margin: 0 0 10px 0; color: #92400e;">Order Details</h4>
          <p style="margin: 5px 0;"><strong>Total Amount:</strong> ₹${orderData.total}</p>
          <p style="margin: 5px 0;"><strong>Order Time:</strong> ${new Date(orderData.createdAt?.toDate?.() || orderData.createdAt).toLocaleString()}</p>
          <p style="margin: 5px 0;"><strong>Status:</strong> ${orderData.status || 'Pending'}</p>
          
          ${orderData.items ? `
            <div style="margin-top: 15px;">
              <strong>Items Ordered:</strong>
              <div style="background: white; padding: 10px; border-radius: 4px; margin-top: 5px;">
                ${orderData.items.map((item: any) => `
                  <div style="display: flex; justify-content: space-between; padding: 5px 0; border-bottom: 1px solid #f3f4f6;">
                    <span>${item.name} × ${item.qty || 1}</span>
                    <span>₹${item.price * (item.qty || 1)}</span>
                  </div>
                `).join('')}
                <div style="display: flex; justify-content: space-between; padding: 10px 0; font-weight: bold; color: #059669;">
                  <span>Total</span>
                  <span>₹${orderData.total}</span>
                </div>
              </div>
            </div>
          ` : ''}
        </div>
        
        <div style="background: #fef2f2; padding: 15px; border-radius: 8px; border-left: 4px solid #ef4444;">
          <h4 style="margin: 0 0 10px 0; color: #dc2626;">⚡ Action Required</h4>
          <p style="margin: 0; color: #7f1d1d;">
            Please log in to your restaurant dashboard to <strong>confirm this order</strong> and update the preparation status.
          </p>
        </div>
        
        <div style="text-align: center; margin-top: 30px;">
          <p style="color: #6b7280; font-size: 14px;">
            Thank you for being part of Cafeteria VIT! 🍽️
          </p>
        </div>
      `;

      // Send email to restaurant owner via Firebase Extension
      const emailDoc = {
        to: [ownerData.email],
        message: {
          subject: subject,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <div style="background: #2563eb; color: white; padding: 20px; text-align: center;">
                <h1 style="margin: 0;">🍽️ Cafeteria VIT</h1>
                <p style="margin: 5px 0 0 0; opacity: 0.9;">Restaurant Management System</p>
              </div>
              <div style="padding: 20px; background: #f9fafb;">
                <div style="background: white; padding: 20px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                  ${message}
                </div>
                <div style="text-align: center; margin-top: 20px; color: #6b7280; font-size: 12px;">
                  <p>This is an automated notification from Cafeteria VIT</p>
                  <p>Please do not reply to this email</p>
                </div>
              </div>
            </div>
          `,
          text: message.replace(/<[^>]*>/g, '') // Strip HTML for text version
        },
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        orderId: orderId,
        type: 'new_order_notification'
      };

      await admin.firestore().collection('mail').add(emailDoc);

      functions.logger.info('New order email sent to restaurant owner', { 
        orderId, 
        restaurantId: orderData.restaurantId,
        ownerEmail: ownerData.email 
      });

      return null;
    } catch (error) {
      functions.logger.error('Failed to send new order email', error);
      return null;
    }
  });