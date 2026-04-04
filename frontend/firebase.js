// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE,
  authDomain: "quick-bite-delivery.firebaseapp.com",
  projectId: "quick-bite-delivery",
  storageBucket: "quick-bite-delivery.firebasestorage.app",
  messagingSenderId: "754799433917",
  appId: "1:754799433917:web:63187221b1ac6c61daffd4"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth=getAuth(app)
export {app, auth}