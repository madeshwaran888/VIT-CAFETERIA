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
Object.defineProperty(exports, "__esModule", { value: true });
exports.setVitClaim = exports.helloWorld = exports.sendNewOrderNotification = exports.sendOrderStatusUpdate = exports.sendSMSNotification = void 0;
const functions = __importStar(require("firebase-functions/v1"));
const admin = __importStar(require("firebase-admin"));
const firestore_1 = require("@google-cloud/firestore");
admin.initializeApp();
// Import Twilio functions
var twilio_1 = require("./twilio");
Object.defineProperty(exports, "sendSMSNotification", { enumerable: true, get: function () { return twilio_1.sendSMSNotification; } });
Object.defineProperty(exports, "sendOrderStatusUpdate", { enumerable: true, get: function () { return twilio_1.sendOrderStatusUpdate; } });
Object.defineProperty(exports, "sendNewOrderNotification", { enumerable: true, get: function () { return twilio_1.sendNewOrderNotification; } });
exports.helloWorld = functions.https.onRequest((req, res) => {
    res.send("Cafeteria functions: helloWorld (v1 explicit import)");
});
exports.setVitClaim = functions.auth.user().onCreate(async (user) => {
    const email = (user.email || "").toLowerCase();
    const uid = user.uid;
    const isVit = email.endsWith("@vit.ac.in") || email.endsWith("@vitstudent.ac.in");
    try {
        await admin.auth().setCustomUserClaims(uid, { vitVerified: isVit });
        await admin.firestore().collection("users").doc(uid).set({
            email,
            name: user.displayName || null,
            vitVerified: isVit,
            // now guaranteed to work
            createdAt: firestore_1.FieldValue.serverTimestamp()
        }, { merge: true });
        functions.logger.info("setVitClaim done", { uid, vitVerified: isVit });
    }
    catch (err) {
        functions.logger.error("setVitClaim error", err);
    }
});
