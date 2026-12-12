import { initializeApp } from "firebase/app";
import { connectAuthEmulator, getAuth, GoogleAuthProvider } from "firebase/auth";

// These identify the project to Firebase; they are not secrets.
const firebaseConfig = {
  apiKey: "AIzaSyBEi2xCpAvblcEJMFqtCEBA3o5DZ5m2tcs",
  authDomain: "aalekha-eba7a.firebaseapp.com",
  projectId: "aalekha-eba7a",
  storageBucket: "aalekha-eba7a.appspot.com",
  messagingSenderId: "957922439024",
  appId: "1:957922439024:web:4e3f1188683a03250129b5",
  measurementId: "G-CWCEF4R3F7",
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const provider = new GoogleAuthProvider();

if (process.env.REACT_APP_AUTH_EMULATOR) {
  connectAuthEmulator(auth, process.env.REACT_APP_AUTH_EMULATOR);
} else if (process.env.NODE_ENV === "production" && window.location.hostname !== "localhost") {
  // Analytics can wait until the page is usable, and is often blocked by the browser.
  setTimeout(() => {
    import("firebase/analytics")
      .then(async ({ getAnalytics, isSupported }) => {
        if (await isSupported()) getAnalytics(app);
      })
      .catch(() => {});
  }, 3000);
}
