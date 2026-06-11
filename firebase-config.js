// Firebase Configuration
// ⚠️ IMPORTANT: Replace these with your Firebase project credentials
// Get these from: https://console.firebase.google.com

const firebaseConfig = {
  apiKey: "AIzaSyC5xK8pL9mN2oP3qR4sT5uV6wX7yZ8aB9c",
  authDomain: "devhub-smart-home.firebaseapp.com",
  projectId: "devhub-smart-home",
  storageBucket: "devhub-smart-home.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef1234567890abcdef"
};

// These are placeholder values - YOU MUST UPDATE THEM with your actual Firebase project credentials
// To get real credentials:
// 1. Go to https://console.firebase.google.com
// 2. Create a new project or use existing one
// 3. Click "Add app" and select "Web"
// 4. Copy the config object and paste the real values here

// Optional: simple password-only admin fallback (NOT secure for production)
// If you want to allow opening the admin UI with only a single password
// (no Firebase auth), set `adminPassword` to a secret string below.
// Warning: this is client-side only and visible to anyone with access
// to the source. Use only for local testing or non-sensitive sites.
// Example: const adminPassword = "my-local-secret";
const adminPassword = "devhub2026"; // <-- set a password here to enable password-only login
