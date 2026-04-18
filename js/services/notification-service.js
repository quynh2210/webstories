// js/services/notification-service.js
import { db } from '../config/firebase.js';
import { collection, addDoc, serverTimestamp, query, where, onSnapshot, getDocs, doc, deleteDoc, updateDoc } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js';

export const NOTIFICATION_SERVICE = {
    // Create a new notification
    async notify(toUid, data) {
        // data: { type, title, message, link, fromUid, fromName }
        const prefs = await this.getPrefs(toUid);
        
        // Toggles: pref-notif-comment, pref-notif-follow, pref-notif-chapter
        if (data.type === 'comment' && prefs.comment === false) return;
        if (data.type === 'follow' && prefs.follow === false) return;
        if (data.type === 'new_chapter' && prefs.chapter === false) return;

        try {
            await addDoc(collection(db, `users/${toUid}/notifications`), {
                ...data,
                read: false,
                timestamp: serverTimestamp()
            });
        } catch (e) { console.error("Notify error:", e); }
    },

    async getPrefs(uid) {
        try {
            const { getDoc, doc } = await import('https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js');
            const snap = await getDoc(doc(db, "users", uid));
            if (snap.exists()) {
                const data = snap.data();
                return data.prefs || {};
            }
        } catch(e) { console.error("GetPrefs error:", e); }
        return {};
    },

    // Listen for unread count
    listenUnread(uid, callback) {
        const q = query(collection(db, `users/${uid}/notifications`), where("read", "==", false));
        return onSnapshot(q, (snap) => {
            callback(snap.size);
        });
    },

    async markAllRead(uid) {
        const q = query(collection(db, `users/${uid}/notifications`), where("read", "==", false));
        const snap = await getDocs(q);
        const promises = snap.docs.map(d => updateDoc(d.ref, { read: true }));
        await Promise.all(promises);
    },

    async clearAll(uid) {
        const q = collection(db, `users/${uid}/notifications`);
        const snap = await getDocs(q);
        const promises = snap.docs.map(d => deleteDoc(d.ref));
        await Promise.all(promises);
    }
};
