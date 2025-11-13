"use client";
import { useState } from "react";
import { getFunctions, httpsCallable } from "firebase/functions";

const functions = getFunctions();
const sendEmailNotification = httpsCallable(functions, 'sendEmailNotification');

interface EmailNotificationButtonProps {
  orderId: string;
  customerEmail?: string;
  subject: string;
  message: string;
  buttonText: string;
  className?: string;
}

export default function EmailNotificationButton({ 
  orderId, 
  customerEmail, 
  subject,
  message, 
  buttonText,
  className = "bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700"
}: EmailNotificationButtonProps) {
  const [sending, setSending] = useState(false);

  const handleSendEmail = async () => {
    if (!customerEmail) {
      alert("Customer email not available");
      return;
    }

    setSending(true);
    try {
      await sendEmailNotification({
        to: customerEmail,
        subject: subject,
        message: message,
        orderId: orderId
      });
      
      alert("Email sent successfully!");
    } catch (error) {
      console.error("Error sending email:", error);
      alert("Failed to send email notification");
    } finally {
      setSending(false);
    }
  };

  return (
    <button
      onClick={handleSendEmail}
      disabled={sending || !customerEmail}
      className={className}
    >
      {sending ? "Sending..." : buttonText}
    </button>
  );
}