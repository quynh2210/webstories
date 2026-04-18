// js/pages/notifications.js
import { auth, db } from '../config/firebase.js';
import { collection, query, orderBy, limit, onSnapshot, getDocs, doc, deleteDoc } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js';
import { NOTIFICATION_SERVICE } from '../services/notification-service.js';

export async function renderNotifications(container) {
    const user = auth.currentUser;
    if (!user) return window.appRouter.navigate('/login');

    container.innerHTML = `
        <div class="notifications-page fade-up" style="max-width: 600px; margin: 0 auto; padding: 2.5rem 1.5rem;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2.5rem;">
                <h1 style="font-weight: 900; font-size: 1.8rem; color: var(--text-primary);">Notifications</h1>
                <button id="btn-clear-all" class="btn btn-secondary" style="font-size: 0.8rem; padding: 8px 16px; border-radius: var(--radius-lg);">Clear All</button>
            </div>
            
            <div id="notif-list" style="display: flex; flex-direction: column; gap: 12px;">
                <div class="text-center py-10"><span class="material-symbols-outlined spin" style="color: var(--primary);">autorenew</span></div>
            </div>
        </div>
    `;

    const list = document.getElementById('notif-list');
    const q = query(collection(db, `users/${user.uid}/notifications`), orderBy("timestamp", "desc"), limit(50));

    // Mark all as read when opening
    NOTIFICATION_SERVICE.markAllRead(user.uid);

    onSnapshot(q, (snap) => {
        if (snap.empty) {
            list.innerHTML = `
                <div style="text-align: center; padding: 5rem 0; opacity: 0.5;">
                    <span class="material-symbols-outlined" style="font-size: 64px; color: var(--primary); margin-bottom: 1rem;">notifications_off</span>
                    <p style="color: var(--text-secondary);">Your inbox is empty.</p>
                </div>
            `;
            return;
        }

        list.innerHTML = snap.docs.map(d => {
            const n = d.data();
            const time = n.timestamp ? new Date(n.timestamp.toMillis()).toLocaleDateString() : 'Just now';
            
            let icon = 'notifications';
            if (n.type === 'comment') icon = 'chat_bubble';
            if (n.type === 'follow') icon = 'person_add';
            if (n.type === 'new_chapter') icon = 'menu_book';
            if (n.type === 'bookmark') icon = 'bookmark';

            return `
                <div class="notif-item ${n.read ? '' : 'unread'}" style="background: var(--bg-surface); border: 1px solid var(--border-color); padding: 1.25rem; border-radius: 16px; position: relative; display: flex; gap: 1rem; transition: transform 0.2s;">
                    <div style="width: 48px; height: 48px; border-radius: 12px; background: var(--primary-light); display: flex; align-items: center; justify-content: center; flex-shrink: 0;">
                        <span class="material-symbols-outlined" style="color: var(--primary);">${icon}</span>
                    </div>
                    <div style="flex:1;">
                        <a href="${n.link}" data-link style="text-decoration: none; color: inherit;">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
                                <span style="font-weight: 800; font-size: 0.95rem; color: var(--text-primary);">${n.title}</span>
                                <span style="font-size: 0.75rem; color: var(--text-muted);">${time}</span>
                            </div>
                            <p style="font-size: 0.9rem; color: var(--text-secondary); line-height: 1.5; margin: 0;">${n.message}</p>
                        </a>
                    </div>
                    <button class="btn-delete-notif" data-id="${d.id}" style="background: transparent; border: none; color: var(--text-muted); cursor: pointer; padding: 4px;">
                        <span class="material-symbols-outlined" style="font-size: 18px;">delete</span>
                    </button>
                    ${!n.read ? `<div style="position: absolute; top: 12px; right: 12px; width: 8px; height: 8px; background: var(--primary); border-radius: 50%;"></div>` : ''}
                </div>
            `;
        }).join('');

        // Delete handlers
        list.querySelectorAll('.btn-delete-notif').forEach(btn => {
            btn.onclick = async (e) => {
                e.preventDefault();
                const id = btn.dataset.id;
                await deleteDoc(doc(db, `users/${user.uid}/notifications`, id));
            };
        });
    });

    document.getElementById('btn-clear-all').onclick = async () => {
        if (confirm("Clear all notifications?")) {
            await NOTIFICATION_SERVICE.clearAll(user.uid);
        }
    };
}
