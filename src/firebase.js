import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAZziBX7f3MJCuGdGxax6bqLCbDAmVsuhQ",
  authDomain: "matchpoint-55be2.firebaseapp.com",
  projectId: "matchpoint-55be2",
  storageBucket: "matchpoint-55be2.firebasestorage.app",
  messagingSenderId: "785333663094",
  appId: "1:785333663094:web:039d6857107571df567657",
  measurementId: "G-FP1GTTF944"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);