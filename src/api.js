import { auth, db } from "./firebase";
import { collection, getDocs } from "firebase/firestore";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut
} from "firebase/auth";

// Отримання всіх футбольних новин із Firestore
export const getNews = async () => {
  const querySnapshot = await getDocs(collection(db, "News"));
  return querySnapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data()
  }));
};

// Реєстрація нового користувача
export const registerUser = (email, password) => {
  return createUserWithEmailAndPassword(auth, email, password);
};

// Вхід існуючого користувача
export const loginUser = (email, password) => {
  return signInWithEmailAndPassword(auth, email, password);
};

// Вихід з акаунту
export const logoutUser = () => {
  return signOut(auth);
};