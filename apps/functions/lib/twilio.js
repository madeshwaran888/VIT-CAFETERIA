"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendNewOrderNotification = exports.sendOrderStatusUpdate = exports.sendSMSNotification = void 0;
const functions = __importStar(require("firebase-functions/v1"));
const admin = __importStar(require("firebase-admin"));
const twilio_1 = __importDefault(require("twilio"));
// Initialize Twilio client
const twilioClient = (0, twilio_1.default)(functions.config().twilio?.account_sid || process.env.TWILIO_ACCOUNT_SID, functions.config().twilio?.auth_token || process.env.TWILIO_AUTH_TOKEN);
const twilioPhoneNumber = functions.config().twilio?.phone_number || process.env.TWILIO_PHONE_NUMBER;
/**
 * Send SMS notification via Twilio
 */
exports.sendSMSNotification = functions.https.onCall(async (data, context) => {
    // Verify authentication
    if (!context.auth) {
        throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
    }
    const { to, message } = data;
    if (!to || !message) {
        throw new functions.https.HttpsError('invalid-argument', 'Phone number and message are required');
    }
    try {
        const result = await twilioClient.messages.create({
            body: message,
            from: twilioPhoneNumber,
            to: to
        });
        functions.logger.info('SMS sent successfully', {
            messageSid: result.sid,
            to: to,
            orderId: data.orderId
        });
        return { success: true, messageSid: result.sid };
    }
    catch (error) {
        functions.logger.error('Failed to send SMS', error);
        throw new functions.https.HttpsError('internal', 'Failed to send SMS notification');
    }
});
/**
 * Send order status update notification
 */
exports.sendOrderStatusUpdate = functions.firestore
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
        // Get user phone number
        const userDoc = await admin.firestore().collection('users').doc(after.userId).get();
        const userData = userDoc.data();
        if (!userData?.phone) {
            functions.logger.warn('User phone number not found', { userId: after.userId });
            return null;
        }
        // Get restaurant name
        const restaurantDoc = await admin.firestore().collection('restaurants').doc(after.restaurantId).get();
        const restaurantData = restaurantDoc.data();
        const restaurantName = restaurantData?.name || 'Restaurant';
        // Create status message
        const statusMessages = {
            'confirmed': 'Your order has been confirmed and is being prepared.',
            'preparing': 'Your order is being prepared.',
            'out_for_delivery': 'Your order is out for delivery!',
            'delivered': 'Your order has been delivered. Enjoy your meal!',
            'cancelled': 'Your order has been cancelled.'
        };
        const message = `${restaurantName}: ${statusMessages[after.status] || 'Order status updated'} Order ID: ${orderId}`;
        // Send SMS
        await twilioClient.messages.create({
            body: message,
            from: twilioPhoneNumber,
            to: userData.phone
        });
        functions.logger.info('Order status SMS sent', {
            orderId,
            status: after.status,
            phone: userData.phone
        });
        return null;
    }
    catch (error) {
        functions.logger.error('Failed to send order status SMS', error);
        return null;
    }
});
/**
 * Send new order notification to restaurant owner
 */
exports.sendNewOrderNotification = functions.firestore
    .document('orders/{orderId}')
    .onCreate(async (snap, context) => {
    const orderData = snap.data();
    const orderId = context.params.orderId;
    try {
        // Get restaurant owner phone number
        const restaurantDoc = await admin.firestore().collection('restaurants').doc(orderData.restaurantId).get();
        const restaurantData = restaurantDoc.data();
        if (!restaurantData?.phone) {
            functions.logger.warn('Restaurant phone number not found', { restaurantId: orderData.restaurantId });
            return null;
        }
        // Get customer name
        const userDoc = await admin.firestore().collection('users').doc(orderData.userId).get();
        const userData = userDoc.data();
        const customerName = userData?.name || 'Customer';
        const message = `New Order Received! Order ID: ${orderId} from ${customerName}. Total: ₹${orderData.total}. Please check your dashboard to confirm.`;
        // Send SMS to restaurant owner
        await twilioClient.messages.create({
            body: message,
            from: twilioPhoneNumber,
            to: restaurantData.phone
        });
        functions.logger.info('New order SMS sent to restaurant', {
            orderId,
            restaurantId: orderData.restaurantId,
            phone: restaurantData.phone
        });
        return null;
    }
    catch (error) {
        functions.logger.error('Failed to send new order SMS', error);
        return null;
    }
});
