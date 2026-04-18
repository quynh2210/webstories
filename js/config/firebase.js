import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js';
import { getStorage } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-storage.js';

const firebaseConfig = {
  apiKey: "AIzaSyAD85KQ_4NGpGd-dKPjBxuT6iu7VSyI5lI",
  authDomain: "stories-689fd.firebaseapp.com",
  projectId: "stories-689fd",
  storageBucket: "stories-689fd.firebasestorage.app",
  messagingSenderId: "942208979367",
  appId: "1:942208979367:web:c558b94e53c23095052682",
  measurementId: "G-JGYE6TB1BT"
};

let app, auth, db, storage;

try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    storage = getStorage(app);
    console.log("Firebase initialized successfully");
} catch (error) {
    console.error("Firebase initialization error", error);
}

export { app, auth, db, storage };
