import { initializeApp, getApps } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  query,
  collection,
  where,
  orderBy,
  limit,
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyAbX7SeF2I9phmpTFGHZUgzSwEC9Aa0WNU",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "tubecron.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "tubecron",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "tubecron.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "1033945597677",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "1:1033945597677:web:32048e76172f4666ffeee4",
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || "G-VVPM0JVHMM",
};

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const googleProvider = new GoogleAuthProvider();

/* ---------- Auth ---------- */

export async function signUpWithEmail(name, email, password, countryCode) {
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName: name });
  const userDoc = {
    uid: cred.user.uid,
    displayName: name,
    email: email,
    country: countryCode,
    role: "user",
    paid: false,
    plan: { status: "inactive", price: null, currency: null, startedAt: null },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(db, "users", cred.user.uid), userDoc);
  return cred.user;
}

export async function signInWithEmail(email, password) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function resetPassword(email) {
  await sendPasswordResetEmail(auth, email);
}

export async function signInWithGoogle(countryCode) {
  const cred = await signInWithPopup(auth, googleProvider);
  const ref = doc(db, "users", cred.user.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    await setDoc(ref, {
      uid: cred.user.uid,
      displayName: cred.user.displayName || "",
      email: cred.user.email || "",
      photoURL: cred.user.photoURL || "",
      country: countryCode || detectCountry(),
      role: "user",
      paid: false,
      plan: { status: "inactive", price: null, currency: null, startedAt: null },
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  return cred.user;
}

export function logOut() {
  return signOut(auth);
}

export function watchAuth(cb) {
  return onAuthStateChanged(auth, cb);
}

/* ---------- User doc ---------- */

export function watchUserDoc(uid, cb) {
  if (!uid) return () => {};
  return onSnapshot(doc(db, "users", uid), (snap) => {
    cb(snap.exists() ? { id: snap.id, ...snap.data() } : null);
  });
}

export async function saveApiSettings(uid, data) {
  await updateDoc(doc(db, "users", uid), { api: data, updatedAt: serverTimestamp() });
}

export async function updateProfileFields(uid, data) {
  await updateDoc(doc(db, "users", uid), { ...data, updatedAt: serverTimestamp() });
}

/** YouTube cache — dashboard hamesha Firebase se pehle data dikhaye (bina popup) */
export async function saveYtCache(uid, patch) {
  if (!uid) return;
  try {
    await setDoc(
      doc(db, "users", uid),
      { ...patch, updatedAt: serverTimestamp() },
      { merge: true }
    );
  } catch {}
}

/* ---------- Cron jobs ---------- */

export async function createCronJob(uid, job) {
  const ref = doc(db, "jobs", `${uid}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  await setDoc(ref, {
    uid,
    status: "pending",
    retries: 0,
    createdAt: serverTimestamp(),
    ...job,
  });
  return ref.id;
}

export function watchCronJobs(uid, cb) {
  if (!uid) return () => {};
  return onSnapshot(
    query(collection(db, "jobs"), where("uid", "==", uid), orderBy("createdAt", "desc")),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
    () => cb([])
  );
}

export function watchAllCronJobs(cb) {
  return onSnapshot(
    query(collection(db, "jobs"), orderBy("createdAt", "desc")),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
    () => cb([])
  );
}

/** Bot run history — bot (Admin SDK) likhta hai, sab signed-in padh sakte hain */
export function watchBotRuns(cb) {
  return onSnapshot(
    query(collection(db, "botRuns"), orderBy("at", "desc"), limit(25)),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
    () => cb([])
  );
}

export async function deleteCronJob(id) {
  await deleteDoc(doc(db, "jobs", id));
}

/* ---------- OAuth pending (code → bot exchange) ---------- */

export async function createOAuthPending(state, uid, redirectUri) {
  await setDoc(doc(db, "oauthPending", state), {
    uid,
    status: "waiting",
    redirectUri,
    createdAt: Date.now(),
    expiresAt: Date.now() + 15 * 60 * 1000,
  });
}

export async function updateOAuthPending(state, patch) {
  await updateDoc(doc(db, "oauthPending", state), patch);
}

export function watchOAuthPending(uid, cb) {
  if (!uid) return () => {};
  return onSnapshot(
    query(collection(db, "oauthPending"), where("uid", "==", uid)),
    (s) => {
      const docs = s.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      cb(docs[0] || null);
    },
    () => cb(null)
  );
}

/* ---------- Admin (only works if Firestore rules allow admin) ---------- */

export function watchAllUsers(cb) {
  return onSnapshot(
    query(collection(db, "users"), orderBy("createdAt", "desc")),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
    () => cb([])
  );
}

/** Admin: user ka paid access toggle / role set — rules sirf admin ko allow karti hain */
export async function adminUpdateUser(uid, patch) {
  await updateDoc(doc(db, "users", uid), { ...patch, updatedAt: serverTimestamp() });
}

export async function adminSetPlan(uid, active, priceInfo) {
  await updateDoc(doc(db, "users", uid), {
    paid: active,
    plan: active
      ? {
          status: "active",
          price: priceInfo?.amount ?? null,
          currency: priceInfo?.currency ?? null,
          startedAt: Date.now(),
        }
      : { status: "inactive", price: null, currency: null, startedAt: null },
    updatedAt: serverTimestamp(),
  });
}

/* ---------- Helpers ---------- */

export function detectCountry() {
  try {
    const loc = navigator.language || "en";
    const parts = loc.split("-");
    if (parts.length === 2) return parts[1].toUpperCase();
    return "US";
  } catch {
    return "US";
  }
}
