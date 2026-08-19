import { initializeApp, getApps } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile as fbUpdateProfile,
  sendPasswordResetEmail,
  signOut as fbSignOut,
  onAuthStateChanged,
  User as FirebaseUser,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  getDocFromServer,
  collection,
  query,
  onSnapshot,
  deleteDoc,
  writeBatch,
} from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";
import { UserProfile, Transaction, SavingsGoal, Subscription } from "../types";

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

// Initialize Firebase App
const app = !getApps().length ? initializeApp(firebaseConfig) : getApps()[0];

// CRITICAL: Bind to the project's firestoreDatabaseId
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.warn("Firestore Operation Notice:", JSON.stringify(errInfo));
}

// Test Connection on start
export async function testConnection() {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.warn("Firebase client is currently offline. Operating with local cache.");
    }
  }
}
testConnection();

// Auth Helpers
export async function signInWithGoogle() {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error("Google Sign-In Error:", error);
    throw error;
  }
}

export async function signInWithEmail(email: string, pass: string) {
  try {
    const result = await signInWithEmailAndPassword(auth, email.trim(), pass);
    return result.user;
  } catch (error) {
    console.error("Email Sign-In Error:", error);
    throw error;
  }
}

export async function signUpWithEmail(email: string, pass: string, displayName?: string) {
  try {
    const result = await createUserWithEmailAndPassword(auth, email.trim(), pass);
    if (displayName && result.user) {
      await fbUpdateProfile(result.user, { displayName });
    }
    return result.user;
  } catch (error) {
    console.error("Email Sign-Up Error:", error);
    throw error;
  }
}

export async function resetPassword(email: string) {
  try {
    await sendPasswordResetEmail(auth, email.trim());
  } catch (error) {
    console.error("Password Reset Error:", error);
    throw error;
  }
}

export async function signOutUser() {
  try {
    await fbSignOut(auth);
  } catch (error) {
    console.error("Sign-Out Error:", error);
    throw error;
  }
}

// User Profile Cloud Sync
export async function syncUserProfileToCloud(userId: string, profile: Partial<UserProfile>) {
  if (!userId) return;
  const path = `users/${userId}`;
  try {
    const userRef = doc(db, "users", userId);
    await setDoc(
      userRef,
      {
        ...profile,
        userId,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// Sync single transaction to Cloud
export async function saveTransactionToCloud(userId: string, tx: Transaction) {
  if (!userId) return;
  const path = `users/${userId}/transactions/${tx.id}`;
  try {
    const txRef = doc(db, "users", userId, "transactions", tx.id);
    await setDoc(txRef, { ...tx, userId }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// Delete single transaction from Cloud
export async function deleteTransactionFromCloud(userId: string, txId: string) {
  if (!userId) return;
  const path = `users/${userId}/transactions/${txId}`;
  try {
    const txRef = doc(db, "users", userId, "transactions", txId);
    await deleteDoc(txRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// Bulk sync all transactions (e.g. after login / migration)
export async function bulkUploadTransactions(userId: string, txs: Transaction[]) {
  if (!userId || txs.length === 0) return;
  try {
    const batch = writeBatch(db);
    txs.forEach((tx) => {
      const ref = doc(db, "users", userId, "transactions", tx.id);
      batch.set(ref, { ...tx, userId }, { merge: true });
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${userId}/transactions`);
  }
}

// Sync Goals to Cloud
export async function saveGoalToCloud(userId: string, goal: SavingsGoal) {
  if (!userId) return;
  const path = `users/${userId}/goals/${goal.id}`;
  try {
    const goalRef = doc(db, "users", userId, "goals", goal.id);
    await setDoc(goalRef, { ...goal, userId }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// Sync Subscriptions to Cloud
export async function saveSubscriptionToCloud(userId: string, sub: Subscription) {
  if (!userId) return;
  const path = `users/${userId}/subscriptions/${sub.id}`;
  try {
    const subRef = doc(db, "users", userId, "subscriptions", sub.id);
    await setDoc(subRef, { ...sub, userId }, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
