// Firebase Authentication, loaded only on the login/signup pages and only
// when the backend says it's configured (/api/config → firebase). We use it
// purely to prove "this person owns this Google account / mobile number";
// the backend then issues our own session.
import type { FirebaseWebConfig } from "./types";
import type { Auth, ConfirmationResult, RecaptchaVerifier } from "firebase/auth";

let authPromise: Promise<Auth> | null = null;

export function getFirebaseAuth(config: FirebaseWebConfig): Promise<Auth> {
  if (!authPromise) {
    authPromise = (async () => {
      const { initializeApp, getApps } = await import("firebase/app");
      const { getAuth } = await import("firebase/auth");
      const { apiKey, authDomain, projectId, appId } = config;
      const app = getApps()[0] ?? initializeApp({ apiKey, authDomain, projectId, appId });
      const auth = getAuth(app);
      auth.languageCode = "en";
      return auth;
    })();
  }
  return authPromise;
}

/** Google popup sign-in → Firebase ID token. */
export async function googleIdToken(config: FirebaseWebConfig): Promise<string> {
  const auth = await getFirebaseAuth(config);
  const { GoogleAuthProvider, signInWithPopup } = await import("firebase/auth");
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const cred = await signInWithPopup(auth, provider);
  return cred.user.getIdToken();
}

let verifier: RecaptchaVerifier | null = null;

/** Send an OTP by SMS. `buttonId` hosts Google's invisible reCAPTCHA. */
export async function sendOtp(
  config: FirebaseWebConfig,
  phoneE164: string,
  buttonId: string,
): Promise<ConfirmationResult> {
  const auth = await getFirebaseAuth(config);
  const { RecaptchaVerifier, signInWithPhoneNumber } = await import("firebase/auth");
  if (verifier) {
    try {
      verifier.clear();
    } catch {
      /* already gone */
    }
  }
  verifier = new RecaptchaVerifier(auth, buttonId, { size: "invisible" });
  return signInWithPhoneNumber(auth, phoneE164, verifier);
}

export async function firebaseSignOut(): Promise<void> {
  if (!authPromise) return;
  const auth = await authPromise;
  const { signOut } = await import("firebase/auth");
  await signOut(auth);
}

/** Friendly text for Firebase error codes. */
export function firebaseErrorMessage(err: unknown): string {
  const code = (err as { code?: string })?.code ?? "";
  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "";
    case "auth/popup-blocked":
      return "Your browser blocked the Google window. Please allow pop-ups and try again.";
    case "auth/invalid-phone-number":
      return "That mobile number doesn't look right. Enter the 10-digit number.";
    case "auth/too-many-requests":
    case "auth/quota-exceeded":
      return "Too many attempts. Please wait a few minutes and try again.";
    case "auth/invalid-verification-code":
      return "That code is incorrect. Please check the SMS and try again.";
    case "auth/code-expired":
      return "That code has expired. Please request a new one.";
    case "auth/unauthorized-domain":
      return "Sign-in isn't enabled for this website address yet.";
    case "auth/operation-not-allowed":
      return "This sign-in method isn't switched on yet.";
    case "auth/network-request-failed":
      return "Network problem. Please check your connection and try again.";
    default:
      return err instanceof Error && err.message
        ? "Sign-in didn't complete. Please try again."
        : "Sign-in didn't complete. Please try again.";
  }
}
