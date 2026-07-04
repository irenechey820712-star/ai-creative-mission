/* ============================================================
   AI CREATIVE MISSION — Firebase config (fill in before the workshop)
   ============================================================

   Leave FIREBASE_ENABLED = false and the whole site keeps working
   exactly as it does today: gallery + voting stored per-device in
   localStorage only. That is the current, working default — do not
   flip the flag until the fields below are filled in.

   To go live with real-time cross-device gallery/voting:

   1. console.firebase.google.com → Add project → any name.
   2. Build → Realtime Database → Create Database → any location →
      "Start in test mode" (rules auto-expire in ~30 days — set this
      up close to the 2026-09-09 workshop, not months ahead).
   3. Project settings (gear icon) → General → "Your apps" → Web (</>)
      → register an app → copy the firebaseConfig object it shows you
      into FIREBASE_CONFIG below.
   4. (Optional but recommended) Build → Storage → Get started, so
      poster images upload as files instead of being stored inline
      in the database.
   5. Set FIREBASE_ENABLED = true.

   Nothing else needs to change — js/state.js, gallery.html, vote.html,
   participant.html, and trainer.html all check this flag automatically.
   ============================================================ */
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDa7FQHBP61GP7aMfBf6Ydzvm6XGE51MEs",
  authDomain: "ai-creator-studio-97d32.firebaseapp.com",
  databaseURL: "https://ai-creator-studio-97d32-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "ai-creator-studio-97d32",
  storageBucket: "ai-creator-studio-97d32.firebasestorage.app",
  messagingSenderId: "44089804290",
  appId: "1:44089804290:web:6b842ebf56e3dd2a9e491b"
};

const FIREBASE_ENABLED = true;
