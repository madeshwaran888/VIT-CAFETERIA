import * as functions from "firebase-functions/v1";
import * as admin from "firebase-admin";
import { FieldValue, Timestamp } from "@google-cloud/firestore";

admin.initializeApp();

// Import Email functions
export { 
  sendEmailNotification, 
  sendOrderStatusUpdate, 
  sendNewOrderNotification 
} from "./email";

export const helloWorld = functions.https.onRequest((req, res) => {
  res.send("Cafeteria functions: helloWorld (v1 explicit import)");
});

type UserRecordLike = {
  uid: string;
  email?: string | null;
  displayName?: string | null;
};

export const setVitClaim = functions.auth.user().onCreate(async (user: UserRecordLike) => {
  const email = (user.email || "").toLowerCase();
  const uid = user.uid;

  const isVit = email.endsWith("@vit.ac.in") || email.endsWith("@vitstudent.ac.in");

  try {
    await admin.auth().setCustomUserClaims(uid, { vitVerified: isVit });

    await admin.firestore().collection("users").doc(uid).set(
      {
        email,
        name: user.displayName || null,
        vitVerified: isVit,
        // now guaranteed to work
        createdAt: FieldValue.serverTimestamp()
      },
      { merge: true }
    );

    functions.logger.info("setVitClaim done", { uid, vitVerified: isVit });
  } catch (err) {
    functions.logger.error("setVitClaim error", err);
  }
});
