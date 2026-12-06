import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import App from './App.jsx'

import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, getRedirectResult } from "firebase/auth";

import { Analytics } from "@vercel/analytics/react"

// Firebase Project config
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

// Initialize Firebase (only when configured, otherwise the app runs on mock data)
if (firebaseConfig.apiKey) {
  try {
    const app = initializeApp(firebaseConfig);
    window._firebaseDb = getFirestore(app);
    window._firebaseAuth = getAuth(app);
  } catch (err) {
    console.warn("[Firebase] Init failed, falling back to mock data:", err?.message || err);
    window._firebaseDb = null;
    window._firebaseAuth = null;
  }
} else {
  console.warn("[Firebase] No VITE_FIREBASE_API_KEY set — running with mock data.");
  window._firebaseDb = null;
  window._firebaseAuth = null;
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
