import { NextRequest, NextResponse } from 'next/server';
import { sendCustomerOrderConfirmation, sendRestaurantOrderNotification, sendOrderStatusUpdate } from '../../../../lib/sms';

export async function POST(request: NextRequest) {
  try {
    const { type, ...data } = await request.json();

    switch (type) {
      case 'order_confirmation':
        return await handleOrderConfirmation(data);
      case 'status_update':
        return await handleStatusUpdate(data);
      default:
        return NextResponse.json(
          { error: 'Invalid notification type' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Order notification error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to send notifications',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

async function handleOrderConfirmation(data: {
  orderId: string;
  restaurantName: string;
  customerPhone: string;
  restaurantPhone?: string;
  orderDetails: {
    items: Array<{ name: string; qty: number; price: number }>;
    total: number;
    paymentMethod: string;
    pickupLocation: string;
    specialInstructions?: string;
  };
}) {
  const results = {
    customerSMS: null as any,
    restaurantSMS: null as any,
    success: false,
    errors: [] as string[]
  };

  // Send customer confirmation
  try {
    results.customerSMS = await sendCustomerOrderConfirmation(
      data.customerPhone,
      data.restaurantName,
      data.orderId,
      data.orderDetails
    );
  } catch (error) {
    results.errors.push(`Customer SMS failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }

  // Send restaurant notification
  if (data.restaurantPhone) {
    try {
      results.restaurantSMS = await sendRestaurantOrderNotification(
        data.restaurantPhone,
        data.restaurantName,
        data.orderId,
        {
          customerPhone: data.customerPhone,
          ...data.orderDetails
        }
      );
    } catch (error) {
      results.errors.push(`Restaurant SMS failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  } else {
    results.errors.push('Restaurant phone number not provided');
  }

  results.success = results.errors.length === 0;

  return NextResponse.json({
    success: results.success,
    customerSMS: results.customerSMS,
    restaurantSMS: results.restaurantSMS,
    errors: results.errors
  });
}

async function handleStatusUpdate(data: {
  orderId: string;
  restaurantName: string;
  customerPhone: string;
  status: string;
}) {
  try {
    const result = await sendOrderStatusUpdate(
      data.customerPhone,
      data.restaurantName,
      data.orderId,
      data.status
    );

    return NextResponse.json({
      success: result.success,
      smsResult: result
    });
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}