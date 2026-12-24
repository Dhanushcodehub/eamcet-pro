import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import App from './App.jsx'

import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

import { Analytics } from "@vercel/analytics/react"
import { loadAdSenseScript } from "./lib/adsense.js"

// Production must use the custom auth domain so Google shows
// "to continue to eamcetpro.tech" instead of the firebaseapp.com domain.
// vercel.json proxies /__/auth/* to the Firebase auth handler.
const PROD_AUTH_DOMAIN = "eamcetpro.tech";
const currentHost = typeof window !== "undefined" ? window.location.hostname : "";
const isProdHost = currentHost === PROD_AUTH_DOMAIN || currentHost === `app.${PROD_AUTH_DOMAIN}`;

// Firebase Project config
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: isProdHost ? PROD_AUTH_DOMAIN : import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

// Firebase is required for production auth and persistence. Keep the app
// renderable in an unconfigured local checkout without pretending mock auth
// is production data.
const requiredFirebaseKeys = ["apiKey", "authDomain", "projectId", "storageBucket", "messagingSenderId", "appId"];
const hasFirebaseConfig = requiredFirebaseKeys.every((key) => Boolean(firebaseConfig[key]));
if (hasFirebaseConfig) {
  try {
    const app = initializeApp(firebaseConfig);
    window._firebaseApp = app;
    window._firebaseDb = getFirestore(app);
    window._firebaseAuth = getAuth(app);
    window._firebaseStorage = null;
  } catch (err) {
    console.warn("[Firebase] Init failed:", err?.message || err);
    window._firebaseApp = null;
    window._firebaseDb = null;
    window._firebaseAuth = null;
    window._firebaseStorage = null;
  }
} else {
  window._firebaseApp = null;
  window._firebaseDb = null;
  window._firebaseAuth = null;
  window._firebaseStorage = null;
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <App />
        <Analytics />
      </BrowserRouter>
    </HelmetProvider>
  </React.StrictMode>,
)

// Register Service Worker in production for PWA installability & fast offline repeat loads.
if (typeof window !== "undefined" && "serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch((err) => {
      console.warn("[SW] Registration skipped:", err?.message || err);
    });
  });
}

// Safely load Google AdSense only when VITE_ADSENSE_CLIENT is configured and route is eligible.
if (typeof window !== "undefined") {
  loadAdSenseScript(window.location.pathname);
}
