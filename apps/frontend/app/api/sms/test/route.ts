import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const twilio = (await import('twilio')).default;
    const { to } = await request.json();

    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

    if (!accountSid || !authToken || !twilioPhoneNumber) {
      return NextResponse.json({ error: 'Twilio not configured' }, { status: 500 });
    }

    const client = twilio(accountSid, authToken);
    const targetNumber = to || '+919003181616';

    console.log('\n🧪 TESTING SMS DELIVERY');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`Target: ${targetNumber}`);
    console.log(`From: ${twilioPhoneNumber}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    // Send a simple test message
    const message = await client.messages.create({
      body: 'Test SMS from VIT Cafeteria - ' + new Date().toLocaleTimeString(),
      from: twilioPhoneNumber,
      to: targetNumber
    });

    console.log('✅ Message created');
    console.log(`   SID: ${message.sid}`);
    console.log(`   Status: ${message.status}`);
    console.log(`   To: ${message.to}`);
    console.log(`   From: ${message.from}`);
    console.log(`   Date Created: ${message.dateCreated}`);

    // Fetch the message details to get more info
    const messageDetails = await client.messages(message.sid).fetch();
    
    console.log('\n📊 Message Details:');
    console.log(`   Status: ${messageDetails.status}`);
    console.log(`   Error Code: ${messageDetails.errorCode || 'None'}`);
    console.log(`   Error Message: ${messageDetails.errorMessage || 'None'}`);
    console.log(`   Price: ${messageDetails.price || 'N/A'}`);
    console.log(`   Price Unit: ${messageDetails.priceUnit || 'N/A'}`);

    return NextResponse.json({
      success: true,
      message: {
        sid: message.sid,
        status: messageDetails.status,
        to: messageDetails.to,
        from: messageDetails.from,
        errorCode: messageDetails.errorCode,
        errorMessage: messageDetails.errorMessage,
        price: messageDetails.price,
        priceUnit: messageDetails.priceUnit,
        dateCreated: messageDetails.dateCreated,
        dateSent: messageDetails.dateSent,
        dateUpdated: messageDetails.dateUpdated
      }
    });

  } catch (error: any) {
    console.error('\n❌ TEST FAILED');
    console.error(`   Error: ${error.message}`);
    console.error(`   Code: ${error.code || 'N/A'}`);
    console.error(`   Status: ${error.status || 'N/A'}`);
    
    return NextResponse.json({
      success: false,
      error: error.message,
      code: error.code,
      status: error.status,
      moreInfo: error.moreInfo
    }, { status: 400 });
  }
}

export async function GET() {
  try {
    const twilio = (await import('twilio')).default;
    
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

    if (!accountSid || !authToken || !twilioPhoneNumber) {
      return NextResponse.json({ error: 'Twilio not configured' }, { status: 500 });
    }

    const client = twilio(accountSid, authToken);

    // Get recent messages
    const messages = await client.messages.list({ limit: 5 });

    const messageDetails = messages.map(msg => ({
      sid: msg.sid,
      to: msg.to,
      from: msg.from,
      status: msg.status,
      errorCode: msg.errorCode,
      errorMessage: msg.errorMessage,
      dateCreated: msg.dateCreated,
      dateSent: msg.dateSent,
      body: msg.body?.substring(0, 50) + '...'
    }));

    return NextResponse.json({
      success: true,
      accountSid: accountSid.substring(0, 8) + '...',
      phoneNumber: twilioPhoneNumber,
      recentMessages: messageDetails
    });

  } catch (error: any) {
    return NextResponse.json({
      success: false,
      error: error.message
    }, { status: 400 });
  }
}
