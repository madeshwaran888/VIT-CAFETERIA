// SMS utility functions using Twilio API

export interface SMSOptions {
  to: string;
  message: string;
  type?: 'notification' | 'verification' | 'order' | 'alert';
}

export interface SMSResponse {
  success: boolean;
  messageSid?: string;
  status?: string;
  error?: string;
  details?: string;
}

/**
 * Send SMS using Twilio API
 */
export async function sendSMS(options: SMSOptions): Promise<SMSResponse> {
  try {
    const response = await fetch('/api/sms/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(options),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        success: false,
        error: data.error || 'Failed to send SMS',
        details: data.details
      };
    }

    return {
      success: true,
      messageSid: data.messageSid,
      status: data.status
    };

  } catch (error) {
    console.error('SMS sending error:', error);
    return {
      success: false,
      error: 'Network error while sending SMS',
      details: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Format phone number to E.164 format for Indian numbers
 */
export function formatPhoneNumber(phone: string, countryCode: string = '+91'): string {
  // Remove all non-digit characters
  const cleanPhone = phone.replace(/\D/g, '');
  
  // If it's a 10-digit Indian number, add country code
  if (cleanPhone.length === 10 && countryCode === '+91') {
    return `+91${cleanPhone}`;
  }
  
  // If it already has country code, return as is
  if (cleanPhone.length > 10) {
    return `+${cleanPhone}`;
  }
  
  // Default case
  return `${countryCode}${cleanPhone}`;
}

/**
 * Validate phone number format
 */
export function isValidPhoneNumber(phone: string): boolean {
  const phoneRegex = /^\+[1-9]\d{1,14}$/;
  return phoneRegex.test(phone);
}

/**
 * Send order notification to restaurant owner
 */
export async function sendOrderNotification(
  restaurantPhone: string,
  restaurantName: string,
  orderDetails: {
    orderId: string;
    customerName?: string;
    items: string[];
    total: number;
  }
): Promise<SMSResponse> {
  const formattedPhone = formatPhoneNumber(restaurantPhone);
  
  const message = `NEW ORDER for ${restaurantName}
Order ID: ${orderDetails.orderId}
${orderDetails.customerName ? `Customer: ${orderDetails.customerName}` : ''}
Items: ${orderDetails.items.join(', ')}
Total: Rs.${orderDetails.total}

Please confirm the order in your dashboard.`;

  return sendSMS({
    to: formattedPhone,
    message,
    type: 'order'
  });
}

/**
 * Send restaurant registration confirmation
 */
export async function sendRegistrationConfirmation(
  ownerPhone: string,
  restaurantName: string
): Promise<SMSResponse> {
  const formattedPhone = formatPhoneNumber(ownerPhone);
  
  const message = `Welcome to VIT Cafeteria!

Your restaurant "${restaurantName}" has been successfully registered.

You'll receive SMS notifications for new orders. Manage your restaurant at: ${process.env.NEXT_PUBLIC_APP_URL}/dashboard/restaurant

Thank you for joining us!`;

  return sendSMS({
    to: formattedPhone,
    message,
    type: 'notification'
  });
}

/**
 * Send order confirmation to customer
 */
export async function sendCustomerOrderConfirmation(
  customerPhone: string,
  restaurantName: string,
  orderId: string,
  orderDetails: {
    items: Array<{ name: string; qty: number; price: number }>;
    total: number;
    paymentMethod: string;
    pickupLocation: string;
  }
): Promise<SMSResponse> {
  const formattedPhone = formatPhoneNumber(customerPhone);
  
  const itemsList = orderDetails.items
    .map(item => `- ${item.name} x${item.qty} - Rs.${item.price * item.qty}`)
    .join('\n');
  
  const paymentText = orderDetails.paymentMethod === 'cash_on_delivery' 
    ? 'Cash on Delivery' 
    : 'Bank Transfer';
  
  const message = `Order Confirmed!

Order ID: ${orderId}
Restaurant: ${restaurantName}

Items:
${itemsList}

Total: Rs.${orderDetails.total}
Payment: ${paymentText}
Pickup: ${orderDetails.pickupLocation}

We'll notify you when your order is ready!

VIT Cafeteria`;

  return sendSMS({
    to: formattedPhone,
    message,
    type: 'order'
  });
}

/**
 * Send new order notification to restaurant owner
 */
export async function sendRestaurantOrderNotification(
  restaurantPhone: string,
  restaurantName: string,
  orderId: string,
  orderDetails: {
    customerPhone: string;
    items: Array<{ name: string; qty: number; price: number }>;
    total: number;
    paymentMethod: string;
    pickupLocation: string;
    specialInstructions?: string;
  }
): Promise<SMSResponse> {
  const formattedPhone = formatPhoneNumber(restaurantPhone);
  
  const itemsList = orderDetails.items
    .map(item => `- ${item.name} x${item.qty}`)
    .join('\n');
  
  const paymentText = orderDetails.paymentMethod === 'cash_on_delivery' 
    ? 'Cash on Delivery' 
    : 'Bank Transfer';
  
  const message = `NEW ORDER - ${restaurantName}

Order ID: ${orderId}
Customer: +91${orderDetails.customerPhone}

Items:
${itemsList}

Total: Rs.${orderDetails.total}
Payment: ${paymentText}
Pickup: ${orderDetails.pickupLocation}${orderDetails.specialInstructions ? `\n\nSpecial Instructions:\n${orderDetails.specialInstructions}` : ''}

Please confirm this order in your dashboard.

VIT Cafeteria`;

  return sendSMS({
    to: formattedPhone,
    message,
    type: 'order'
  });
}

/**
 * Send order status update to customer
 */
export async function sendOrderStatusUpdate(
  customerPhone: string,
  restaurantName: string,
  orderId: string,
  status: string
): Promise<SMSResponse> {
  const formattedPhone = formatPhoneNumber(customerPhone);
  
  const statusMessages = {
    confirmed: 'confirmed and is being prepared',
    preparing: 'being prepared',
    ready: 'ready for pickup',
    delivered: 'completed'
  };
  
  const statusText = statusMessages[status as keyof typeof statusMessages] || status;
  
  const message = `Order Update

Your order #${orderId} from ${restaurantName} is ${statusText}.

${status === 'ready' ? 'Please collect your order from the restaurant.' : ''}

Thank you for using VIT Cafeteria!`;

  return sendSMS({
    to: formattedPhone,
    message,
    type: 'notification'
  });
}

/**
 * Check if Twilio is configured
 */
export async function checkTwilioConfiguration(): Promise<{
  configured: boolean;
  accountSid?: string;
  phoneNumber?: string;
}> {
  try {
    const response = await fetch('/api/sms/send');
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error checking Twilio configuration:', error);
    return { configured: false };
  }
}