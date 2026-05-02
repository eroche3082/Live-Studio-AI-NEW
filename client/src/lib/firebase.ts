import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  deleteUser,
  sendPasswordResetEmail,
  type User,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Check if Firebase credentials are available
const hasFirebaseConfig = 
  import.meta.env.VITE_FIREBASE_API_KEY && 
  import.meta.env.VITE_FIREBASE_PROJECT_ID && 
  import.meta.env.VITE_FIREBASE_APP_ID;

// Get Firebase credentials from environment variables
const firebaseConfig = hasFirebaseConfig ? {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: "live-studio-ai.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: "live-studio-ai.firebasestorage.app",
  messagingSenderId: "1001396791976",
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: "G-FTGNL9KN7B"
} : {
  // Dummy config that allows Firebase to initialize but won't work for real auth
  apiKey: "demo-key-not-for-production",
  authDomain: "demo-project.firebaseapp.com",
  projectId: "demo-project",
  storageBucket: "demo-project.appspot.com",
  appId: "demo-app-id",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const firestore = getFirestore(app);
export const storage = getStorage(app);

// Flag to indicate if Firebase is properly configured
export const isFirebaseConfigured = hasFirebaseConfig;

// Google Auth Provider
const googleProvider = new GoogleAuthProvider();

// Sign in with Google
export const signInWithGoogle = async () => {
  if (!isFirebaseConfigured) {
    console.warn("Firebase is not properly configured. Authentication will not work.");
    throw new Error("Firebase not configured. Please add Firebase API keys.");
  }
  
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    console.error("Error signing in with Google:", error);
    throw error;
  }
};

// Sign out
export const logoutUser = async () => {
  if (!isFirebaseConfigured) {
    console.warn("Firebase is not properly configured. Authentication will not work.");
    return;
  }
  
  try {
    await signOut(auth);
  } catch (error) {
    console.error("Error signing out:", error);
    throw error;
  }
};

// Listen to auth state changes
export const onAuthStateChange = (callback: (user: User | null) => void) => {
  if (!isFirebaseConfigured) {
    // When misconfigured we still notify the listener (with null) so guards
    // can redirect to the auth page instead of leaving protected UI hanging.
    queueMicrotask(() => callback(null));
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
};

// Sign in with email/password
export const signInWithEmail = async (email: string, password: string) => {
  if (!isFirebaseConfigured) throw new Error("Firebase not configured");
  const result = await signInWithEmailAndPassword(auth, email, password);
  return result.user;
};

// Sign up with email/password (and set displayName on the Firebase profile)
export const signUpWithEmail = async (email: string, password: string, displayName?: string) => {
  if (!isFirebaseConfigured) throw new Error("Firebase not configured");
  const result = await createUserWithEmailAndPassword(auth, email, password);
  if (displayName) {
    await updateProfile(result.user, { displayName });
  }
  return result.user;
};

// Send a password reset email
export const sendPasswordReset = async (email: string) => {
  if (!isFirebaseConfigured) throw new Error("Firebase not configured");
  await sendPasswordResetEmail(auth, email);
};

// Re-authenticate the current user with their current password and update it.
export const changeUserPassword = async (currentPassword: string, newPassword: string) => {
  if (!isFirebaseConfigured) throw new Error("Firebase not configured");
  const user = auth.currentUser;
  if (!user || !user.email) throw new Error("No authenticated user");
  const credential = EmailAuthProvider.credential(user.email, currentPassword);
  await reauthenticateWithCredential(user, credential);
  await updatePassword(user, newPassword);
};

// Update display name on the Firebase profile of the current user.
export const updateDisplayName = async (displayName: string) => {
  if (!isFirebaseConfigured) throw new Error("Firebase not configured");
  const user = auth.currentUser;
  if (!user) throw new Error("No authenticated user");
  await updateProfile(user, { displayName });
};

// Delete the current Firebase user (caller should also delete the backend record).
export const deleteCurrentUser = async () => {
  if (!isFirebaseConfigured) throw new Error("Firebase not configured");
  const user = auth.currentUser;
  if (!user) throw new Error("No authenticated user");
  await deleteUser(user);
};

// Register a new user with the backend after Firebase auth (legacy — backend now
// auto-creates the user from the verified Firebase token via /api/auth/me).
export const registerUserWithBackend = async (user: User) => {
  if (!isFirebaseConfigured) {
    console.warn("Firebase is not properly configured. User registration will not work.");
    throw new Error("Firebase not configured. Please add Firebase API keys.");
  }
  
  try {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        username: user.displayName || `user_${Date.now()}`,
        email: user.email,
        password: `firebase_${user.uid}`, // Placeholder password for Firebase users
        displayName: user.displayName,
        avatarUrl: user.photoURL,
      }),
    });
    
    if (!response.ok) {
      throw new Error('Failed to register user with backend');
    }
    
    return await response.json();
  } catch (error) {
    console.error("Error registering user with backend:", error);
    throw error;
  }
};
