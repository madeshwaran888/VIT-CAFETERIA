// VIT Email Authentication Utilities
import { sendEmailVerification, createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { auth, db } from "./firebase";

// VIT email domains
export const VIT_EMAIL_DOMAINS = [
  '@vit.ac.in',
  '@vitstudent.ac.in',
  '@vitbhopal.ac.in',
  '@vitap.ac.in',
  '@vitchennai.ac.in'
];

// Check if email is a VIT email
export const isVITEmail = (email: string): boolean => {
  return VIT_EMAIL_DOMAINS.some(domain => email.toLowerCase().endsWith(domain.toLowerCase()));
};

// Get VIT campus from email
export const getVITCampus = (email: string): string => {
  const domain = email.toLowerCase();
  if (domain.includes('vitbhopal')) return 'VIT Bhopal';
  if (domain.includes('vitap')) return 'VIT-AP';
  if (domain.includes('vitchennai')) return 'VIT Chennai';
  if (domain.includes('vitstudent')) return 'VIT Vellore (Student)';
  return 'VIT Vellore';
};

// Get user role from VIT email
export const getVITUserRole = (email: string): 'student' | 'faculty' | 'staff' => {
  const domain = email.toLowerCase();
  if (domain.includes('student') || domain.includes('vitstudent')) return 'student';
  if (domain.includes('faculty') || domain.includes('prof')) return 'faculty';
  return 'staff';
};

// Generate temporary password for VIT users
export const generateTempPassword = (email: string): string => {
  const timestamp = Date.now().toString().slice(-6);
  const emailPrefix = email.split('@')[0].slice(0, 4);
  return `VIT${emailPrefix}${timestamp}`;
};

// Create VIT user account
export const createVITUser = async (email: string, tempPassword: string) => {
  try {
    // Create user with temporary password
    const userCredential = await createUserWithEmailAndPassword(auth, email, tempPassword);
    const user = userCredential.user;

    // Get VIT-specific information
    const campus = getVITCampus(email);
    const role = getVITUserRole(email);

    // Create user document in Firestore
    await setDoc(doc(db, "users", user.uid), {
      email,
      role,
      campus,
      isVITUser: true,
      emailVerified: false,
      createdAt: new Date().toISOString(),
      tempPassword: tempPassword, // Store temp password for verification
    });

    // Send email verification
    await sendEmailVerification(user);

    return { success: true, user, tempPassword };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

// Verify VIT email and complete registration
export const verifyVITEmail = async (email: string, verificationCode: string) => {
  try {
    // Check if user exists
    const userDoc = await getDoc(doc(db, "users", "temp_" + email));
    if (!userDoc.exists()) {
      return { success: false, error: "Verification code invalid or expired" };
    }

    const userData = userDoc.data();
    
    // Check if code has expired (15 minutes)
    const expiresAt = new Date(userData.expiresAt);
    if (new Date() > expiresAt) {
      return { success: false, error: "Verification code has expired. Please request a new one." };
    }
    
    // Verify the code
    if (verificationCode.toUpperCase() !== userData.verificationCode) {
      return { success: false, error: "Invalid verification code" };
    }

    // Create the actual user account
    const result = await createVITUser(email, userData.tempPassword);
    
    if (result.success) {
      // Delete temporary verification record
      // await deleteDoc(doc(db, "users", "temp_" + email));
    }

    return result;
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

// Send VIT verification email
export const sendVITVerification = async (email: string) => {
  try {
    // Call the API endpoint to send verification email
    const response = await fetch('/api/send-verification', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email }),
    });

    const result = await response.json();
    
    if (!response.ok) {
      return { success: false, error: result.error || 'Failed to send verification email' };
    }

    return result;
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};

// Login with VIT email
export const loginWithVITEmail = async (email: string, password: string) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Check if this is a VIT user
    const userDoc = await getDoc(doc(db, "users", user.uid));
    if (userDoc.exists()) {
      const userData = userDoc.data();
      return { 
        success: true, 
        user, 
        isVITUser: userData.isVITUser || false,
        role: userData.role 
      };
    }

    return { success: true, user, isVITUser: false };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
};
