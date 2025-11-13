import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    // Check if Twilio package is available
    let twilio;
    try {
      twilio = (await import('twilio')).default;
    } catch (importError) {
      console.error('Twilio package not installed:', importError);
      return NextResponse.json(
        { 
          success: false,
          error: 'Twilio package not installed',
          details: 'Please run: npm install twilio',
          installCommand: 'npm install twilio'
        },
        { status: 500 }
      );
    }
    
    const { to, message, type = 'notification' } = await request.json();

    // Validate required fields
    if (!to || !message) {
      return NextResponse.json(
        { error: 'Phone number and message are required' },
        { status: 400 }
      );
    }

    // Validate phone number format (should be in E.164 format)
    const phoneRegex = /^\+[1-9]\d{1,14}$/;
    if (!phoneRegex.test(to)) {
      return NextResponse.json(
        { error: 'Invalid phone number format. Use E.164 format (e.g., +919876543210)' },
        { status: 400 }
      );
    }

    // Get Twilio credentials from environment variables
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

    // Check if Twilio is configured
    if (!accountSid || !authToken || !twilioPhoneNumber) {
      return NextResponse.json(
        { error: 'Twilio is not configured. Please check environment variables.' },
        { status: 500 }
      );
    }

    // Initialize Twilio client
    const client = twilio(accountSid, authToken);

    // List of verified numbers (add restaurant numbers here for testing)
    const verifiedNumbers = [
      '+919003181616',  // Your verified number
      '+919944964439',  // Restaurant owner's verified number
      '+917418969888',  // Additional verified number
    ];

    const isDevelopment = process.env.NODE_ENV === 'development';
    const isVerified = verifiedNumbers.includes(to);
    
    // In development with trial account, only send to verified numbers
    let targetNumber = to;
    let willRedirect = false;
    
    if (isDevelopment && !isVerified) {
      // For unverified numbers in development, redirect to first verified number
      targetNumber = verifiedNumbers[0];
      willRedirect = true;
    }

    console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('📱 SENDING SMS');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`Original Recipient: ${to}`);
    console.log(`Actual Recipient: ${targetNumber}`);
    console.log(`Verified: ${isVerified ? 'Yes' : 'No'}`);
    if (willRedirect) {
      console.log(`⚠️  Development Mode: Redirecting unverified number to ${targetNumber}`);
      console.log(`💡 To send to actual number, verify it in Twilio Console`);
    }
    console.log(`\nMessage:\n${message}`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

    // Send SMS using Twilio
    try {
      const twilioMessage = await client.messages.create({
        body: `[${willRedirect ? 'TEST - Original recipient: ' + to : ''}]\n\n${message}`,
        from: twilioPhoneNumber,
        to: targetNumber
      });

      console.log(`\n✅ SMS sent successfully!`);
      console.log(`   SID: ${twilioMessage.sid}`);
      console.log(`   Status: ${twilioMessage.status}`);

      // If status is queued, it might fail due to geographic permissions
      if (twilioMessage.status === 'queued') {
        console.warn('\n⚠️  WARNING: SMS Status is "queued"');
        console.warn('   This usually means the SMS will not be delivered.');
        console.warn('\n💡 SOLUTION:');
        console.warn('   1. Go to: https://console.twilio.com/us1/develop/sms/settings/geo-permissions');
        console.warn('   2. Enable "India" in the country list');
        console.warn('   3. Save changes');
        console.warn('   4. Try sending SMS again');
        console.warn('\n📖 See TWILIO_SMS_SETUP.md for detailed instructions\n');
      } else {
        console.log('   ✓ SMS should be delivered shortly\n');
      }

      return NextResponse.json({
        success: true,
        messageSid: twilioMessage.sid,
        status: twilioMessage.status,
        to: twilioMessage.to,
        type: type,
        warning: twilioMessage.status === 'queued' ? 'SMS queued - check Twilio geo permissions for India' : undefined
      });
    } catch (twilioError: any) {
      // If Twilio fails due to geographic permissions, use console fallback
      if (twilioError.code === 21408 || twilioError.message?.includes('geographic') || twilioError.message?.includes('permission')) {
        console.error('\n❌ GEOGRAPHIC PERMISSIONS ERROR');
        console.error('   SMS cannot be sent to India with current Twilio settings.\n');
        console.log('📱 SMS CONTENT (Console Fallback):');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log(`To: ${to}`);
        console.log(`\nMessage:\n${message}`);
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log('\n💡 SOLUTION:');
        console.log('   Enable India in Twilio Console → Messaging → Geo Permissions');
        console.log('   See TWILIO_SMS_SETUP.md for detailed instructions\n');
        
        return NextResponse.json({
          success: true,
          messageSid: 'CONSOLE_FALLBACK_' + Date.now(),
          status: 'console_logged',
          to: to,
          type: type,
          warning: 'SMS logged to console - Enable India in Twilio Geo Permissions to send real SMS'
        });
      }
      throw twilioError;
    }

  } catch (error: any) {
    console.error('Twilio SMS error:', error);
    
    // Handle specific Twilio errors
    if (error.code) {
      return NextResponse.json(
        { 
          error: 'SMS sending failed',
          details: error.message,
          code: error.code
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { 
        error: 'Failed to send SMS',
        details: error.message 
      },
      { status: 500 }
    );
  }
}

// GET endpoint to check Twilio configuration
export async function GET() {
  try {
    // Check if Twilio package is available
    let twilioAvailable = true;
    try {
      await import('twilio');
    } catch (importError) {
      twilioAvailable = false;
    }

    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;
    
    const envConfigured = !!(accountSid && authToken && twilioPhoneNumber);
    const fullyConfigured = twilioAvailable && envConfigured;
    
    return NextResponse.json({
      configured: fullyConfigured,
      twilioPackageInstalled: twilioAvailable,
      environmentConfigured: envConfigured,
      accountSid: accountSid ? `${accountSid.substring(0, 8)}...` : 'Not set',
      phoneNumber: twilioPhoneNumber ? `${twilioPhoneNumber.substring(0, 6)}...` : 'Not set',
      issues: [
        ...(!twilioAvailable ? ['Twilio package not installed - run: npm install twilio'] : []),
        ...(!accountSid ? ['TWILIO_ACCOUNT_SID not set in environment'] : []),
        ...(!authToken ? ['TWILIO_AUTH_TOKEN not set in environment'] : []),
        ...(!twilioPhoneNumber ? ['TWILIO_PHONE_NUMBER not set in environment'] : [])
      ]
    });
  } catch (error) {
    return NextResponse.json({
      configured: false,
      error: 'Failed to check configuration',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
}