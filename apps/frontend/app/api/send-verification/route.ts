import { NextRequest, NextResponse } from 'next/server';
import { doc, setDoc, getDoc, addDoc, collection } from 'firebase/firestore';
import { db } from '../../../lib/firebase';

// Email sending function using Firebase Extension
async function sendEmail(to: string, subject: string, html: string) {
  try {
    // Use Firebase Extension - write to 'mail' collection
    const emailDoc = {
      to: [to],
      message: {
        subject: subject,
        html: html,
        text: html.replace(/<[^>]*>/g, '') // Strip HTML for text version
      },
      createdAt: new Date(),
      type: 'verification_email'
    };

    await addDoc(collection(db, 'mail'), emailDoc);
    console.log(`📧 Email queued for: ${to}`);
    return { success: true };
  } catch (error) {
    console.error('Firebase email error:', error);
    return { success: false, error: 'Failed to queue email' };
  }
}

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();
    
    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    // Generate verification code
    const verificationCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const tempPassword = `VIT${email.split('@')[0].slice(0, 4)}${Date.now().toString().slice(-6)}`;
    
    // Store verification data
    await setDoc(doc(db, "users", `temp_${email}`), {
      email,
      verificationCode,
      tempPassword,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(), // 15 minutes
    });

    // Send email
    const emailSubject = 'VIT Cafeteria - Email Verification Code';
    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #f8f9fa; padding: 20px; text-align: center;">
          <h1 style="color: #333; margin: 0;">🎓 VIT Cafeteria</h1>
        </div>
        
        <div style="padding: 30px 20px;">
          <h2 style="color: #333; margin-bottom: 20px;">Email Verification</h2>
          
          <p style="color: #666; line-height: 1.6; margin-bottom: 20px;">
            Hello! You're signing up for VIT Cafeteria with your VIT email address.
          </p>
          
          <div style="background: #e3f2fd; border: 2px solid #2196f3; border-radius: 8px; padding: 20px; text-align: center; margin: 20px 0;">
            <p style="margin: 0 0 10px 0; color: #333; font-weight: bold;">Your Verification Code:</p>
            <h1 style="color: #2196f3; font-size: 32px; letter-spacing: 8px; margin: 0; font-family: monospace;">${verificationCode}</h1>
          </div>
          
          <p style="color: #666; line-height: 1.6; margin-bottom: 20px;">
            Enter this 6-digit code in the verification page to complete your account setup.
          </p>
          
          <div style="background: #fff3cd; border: 1px solid #ffeaa7; border-radius: 4px; padding: 15px; margin: 20px 0;">
            <p style="margin: 0; color: #856404; font-size: 14px;">
              ⏰ <strong>Important:</strong> This code expires in 15 minutes for security reasons.
            </p>
          </div>
          
          <p style="color: #666; line-height: 1.6; margin-bottom: 20px;">
            If you didn't request this verification, please ignore this email.
          </p>
        </div>
        
        <div style="background: #f8f9fa; padding: 20px; text-align: center; border-top: 1px solid #e9ecef;">
          <p style="color: #666; font-size: 12px; margin: 0;">
            © 2024 VIT Cafeteria. All rights reserved.
          </p>
        </div>
      </div>
    `;

    const emailResult = await sendEmail(email, emailSubject, emailHtml);
    
    if (emailResult.success) {
      return NextResponse.json({ 
        success: true, 
        message: 'Verification code sent to your email',
        verificationCode // For demo purposes - remove in production
      });
    } else {
      return NextResponse.json({ error: 'Failed to send email' }, { status: 500 });
    }
    
  } catch (error: any) {
    console.error('Error sending verification email:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
