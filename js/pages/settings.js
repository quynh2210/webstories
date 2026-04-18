// js/pages/settings.js
import { auth, db, storage } from '../config/firebase.js';
import { doc, getDoc, updateDoc, deleteDoc, writeBatch, collection, query, where, getDocs } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js';
import { updateProfile, signOut, deleteUser } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js';
import { ref, uploadBytes, getDownloadURL } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-storage.js';

export async function renderSettings(container) {
    const user = auth.currentUser;
    if (!user) return window.appRouter.navigate('/login');

    container.innerHTML = `
        <div class="settings-page-wrapper fade-up" style="max-width: 600px; margin: 0 auto; padding: 2.5rem 1.5rem;">
            <div style="display:flex; align-items:center; gap: 1rem; margin-bottom: 2.5rem;">
                 <a href="/profile" data-link class="icon-btn"><span class="material-symbols-outlined">arrow_back</span></a>
                 <h1 style="font-weight: 900; font-size: 1.8rem;">Edit Profile</h1>
            </div>

            <div id="settings-loading" class="text-center py-10">
                <span class="material-symbols-outlined spin" style="font-size: 32px; color: var(--primary);">autorenew</span>
            </div>

            <div id="settings-content" style="display: none;">
                <div class="text-center mb-10">
                    <div style="position: relative; width: 120px; height: 120px; margin: 0 auto;">
                        <div style="width: 120px; height: 120px; border-radius: 50%; overflow: hidden; border: 4px solid var(--bg-surface); box-shadow: var(--shadow-md);">
                            <img id="settings-avatar-img" src="${user.photoURL || '/img/default-avatar.jpg'}" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.src='/img/default-avatar.jpg'">
                        </div>
                        <label for="settings-avatar-input" style="position: absolute; bottom: 0; right: 0; background: var(--primary); color: white; width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; border: 3px solid white; box-shadow: var(--shadow-sm);">
                            <span class="material-symbols-outlined" style="font-size: 20px;">photo_camera</span>
                        </label>
                        <input type="file" id="settings-avatar-input" accept="image/*" style="display: none;">
                    </div>
                </div>

                <form id="settings-form" style="display: flex; flex-direction: column; gap: 1.5rem;">
                    <div class="modern-input-group">
                        <label>Display Name</label>
                        <input type="text" id="set-name" style="padding: 14px; background: var(--bg-hover); border: 2px solid transparent; border-radius: 12px; font-weight: 600;" value="${user.displayName || ''}">
                    </div>
                    
                    <div class="modern-input-group">
                        <label>Bio / About Me</label>
                        <textarea id="set-bio" rows="4" style="padding: 14px; background: var(--bg-hover); border: 2px solid transparent; border-radius: 12px; font-weight: 600; resize: none;"></textarea>
                    </div>

                    <button type="submit" id="btn-save-settings" class="btn btn-primary" style="padding: 16px; border-radius: 12px; font-weight: 800; margin-top: 0.5rem;">Save Changes</button>
                </form>

                <div style="margin-top: 3rem; padding-top: 2rem; border-top: 1px solid var(--border-color);">
                    <h3 style="font-weight: 800; margin-bottom: 1.5rem; font-size: 1.1rem;">Notification Settings</h3>
                    <div style="display: flex; flex-direction: column; gap: 1rem;">
                        <div class="notif-pref-row">
                            <div>
                                <h4 style="font-weight: 700; font-size: 0.95rem;">Comments</h4>
                                <p class="text-xs text-muted">Notify me when someone comments on my work.</p>
                            </div>
                            <label class="switch"><input type="checkbox" id="pref-notif-comment" checked><span class="slider round"></span></label>
                        </div>
                        <div class="notif-pref-row">
                            <div>
                                <h4 style="font-weight: 700; font-size: 0.95rem;">Follows</h4>
                                <p class="text-xs text-muted">Notify me when someone follows my profile.</p>
                            </div>
                            <label class="switch"><input type="checkbox" id="pref-notif-follow" checked><span class="slider round"></span></label>
                        </div>
                        <div class="notif-pref-row">
                            <div>
                                <h4 style="font-weight: 700; font-size: 0.95rem;">New Update</h4>
                                <p class="text-xs text-muted">Notify me when a bookmarked story is updated.</p>
                            </div>
                            <label class="switch"><input type="checkbox" id="pref-notif-chapter" checked><span class="slider round"></span></label>
                        </div>
                        <div class="notif-pref-row">
                            <div>
                                <h4 style="font-weight: 700; font-size: 0.95rem;">EXP Feedback</h4>
                                <p class="text-xs text-muted">Show points earned while reading.</p>
                            </div>
                            <label class="switch"><input type="checkbox" id="toggle-exp-notif" checked><span class="slider round"></span></label>
                        </div>
                    </div>
                </div>

                <div style="margin-top: 3rem; padding-top: 2rem; border-top: 1px solid var(--border-color); display: flex; flex-direction: column; gap: 12px;">
                    <button id="btn-logout-trigger" class="btn btn-secondary" style="color: var(--text-primary); font-weight: 700;">Logout Account</button>
                    <button id="btn-delete-trigger" class="btn btn-secondary" style="color: var(--danger); background: var(--danger-light); border: none; font-weight: 700;">Delete Account Permanently</button>
                </div>
            </div>
        </div>

        <style>
            .notif-pref-row { display: flex; justify-content: space-between; align-items: center; background: var(--bg-hover); padding: 1.25rem; border-radius: 16px; border: 1px solid transparent; transition: 0.2s; }
            .notif-pref-row:hover { border-color: var(--primary); }
            .switch { position: relative; display: inline-block; width: 44px; height: 24px; }
            .switch input { opacity: 0; width: 0; height: 0; }
            .slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: #ccc; transition: .4s; border-radius: 34px; }
            .slider:before { position: absolute; content: ""; height: 18px; width: 18px; left: 3px; bottom: 3px; background-color: white; transition: .4s; border-radius: 50%; }
            input:checked + .slider { background-color: var(--primary); }
            input:checked + .slider:before { transform: translateX(20px); }
        </style>

        <!-- Custom Popups -->
        <div id="confirm-modal" class="modal-overlay" style="display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.8); z-index:20000; align-items:center; justify-content:center; backdrop-filter:blur(4px);">
            <div style="background:var(--bg-surface); width:90%; max-width:350px; border-radius:24px; padding:2rem; text-align:center;">
                <span class="material-symbols-outlined" id="modal-icon" style="font-size:48px; color:var(--primary); margin-bottom:1rem;">help</span>
                <h3 id="modal-title" style="font-weight: 800; margin-bottom:1rem;">Are you sure?</h3>
                <p id="modal-desc" class="text-muted text-sm mb-6">This action cannot be undone.</p>
                <div style="display:flex; gap:12px;">
                    <button id="modal-cancel" class="btn btn-secondary" style="flex:1; border-radius:12px;">Cancel</button>
                    <button id="modal-confirm" class="btn btn-primary" style="flex:1; border-radius:12px; font-weight:800;">Confirm</button>
                </div>
            </div>
        </div>
    `;

    const content = document.getElementById('settings-content');
    const loading = document.getElementById('settings-loading');
    const form = document.getElementById('settings-form');
    const avatarInput = document.getElementById('settings-avatar-input');
    const avatarImg = document.getElementById('settings-avatar-img');

    const showConfirm = (title, desc, icon, onConfirm) => {
        const modal = document.getElementById('confirm-modal');
        document.getElementById('modal-title').textContent = title;
        document.getElementById('modal-desc').textContent = desc;
        document.getElementById('modal-icon').textContent = icon;
        document.getElementById('modal-confirm').style.background = icon === 'warning' ? 'var(--danger)' : 'var(--primary)';
        
        modal.style.display = 'flex';
        document.getElementById('modal-cancel').onclick = () => modal.style.display = 'none';
        document.getElementById('modal-confirm').onclick = () => {
             modal.style.display = 'none';
             onConfirm();
        };
    };

    try {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        const data = userDoc.data() || {};
        document.getElementById('set-bio').value = data.description || '';
        loading.style.display = 'none';
        content.style.display = 'block';

        form.onsubmit = async (e) => {
            e.preventDefault();
            const newName = document.getElementById('set-name').value.trim();
            const newBio = document.getElementById('set-bio').value.trim();
            if (!newName) return window.showToast("Name cannot be empty", "error");

            try {
                if (window.showToast) window.showToast("Saving changes...", "info");
                
                const oldName = user.displayName;
                await updateProfile(auth.currentUser, { displayName: newName });
                await updateDoc(doc(db, "users", user.uid), { displayName: newName, description: newBio });
                
                // Batch update user's stories if name changed
                if (newName !== oldName) {
                    const storiesQuery = query(collection(db, "stories"), where("authorId", "==", user.uid));
                    const storiesSnap = await getDocs(storiesQuery);
                    if (!storiesSnap.empty) {
                        const batch = writeBatch(db);
                        storiesSnap.forEach(sDoc => {
                            batch.update(doc(db, "stories", sDoc.id), { authorName: newName });
                        });
                        await batch.commit();
                    }
                }

                if (window.showToast) window.showToast("Profile Updated!");
                if (window.updateAppShellUI) window.updateAppShellUI(auth.currentUser);
                setTimeout(() => window.appRouter.navigate('/profile'), 1000);
            } catch(err) { 
                console.error(err);
                if (window.showToast) window.showToast("Update failed", "error");
            }
        };

        avatarInput.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) return;
            
            // Basic validation
            if (file.size > 2 * 1024 * 1024) return window.showToast("Image too large (>2MB)", "error");

            try {
                if (window.showToast) window.showToast("Uploading avatar...", "info");
                
                const storageRef = ref(storage, `avatars/${user.uid}_${Date.now()}`);
                const snapshot = await uploadBytes(storageRef, file);
                const downloadURL = await getDownloadURL(snapshot.ref);
                
                // Update Auth Profile & Firestore
                await updateProfile(auth.currentUser, { photoURL: downloadURL });
                await updateDoc(doc(db, "users", user.uid), { photoURL: downloadURL });
                
                avatarImg.src = downloadURL;
                avatarInput.value = '';
                if (window.showToast) window.showToast("Avatar Updated!");
                
                if (window.updateAppShellUI) window.updateAppShellUI(auth.currentUser);
            } catch (err) { 
                console.error("Avatar upload failed:", err);
                if (window.showToast) window.showToast("Upload failed.", "error");
            }
        };

        document.getElementById('btn-logout-trigger').onclick = () => {
            showConfirm("Logout?", "Ready to take a break?", "logout", async () => {
                await signOut(auth);
                window.appRouter.navigate('/');
            });
        };

        // Notification Preferences
        const setupPref = (id, key, firestoreKey) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.checked = localStorage.getItem(key) !== 'false';
            el.onchange = async (e) => {
                const val = e.target.checked;
                localStorage.setItem(key, val);
                
                // Also save to Firestore
                try {
                    await updateDoc(doc(db, "users", user.uid), {
                        [`prefs.${firestoreKey}`]: val
                    });
                } catch(err) { console.error("Pref save failed:", err); }
                
                if (window.showToast) window.showToast("Preference saved.");
            };
        };

        setupPref('toggle-exp-notif', 'pref-show-exp-toast', 'exp');
        setupPref('pref-notif-comment', 'pref-notif-comment', 'comment');
        setupPref('pref-notif-follow', 'pref-notif-follow', 'follow');
        setupPref('pref-notif-chapter', 'pref-notif-chapter', 'chapter');

        document.getElementById('btn-delete-trigger').onclick = () => {
            showConfirm("Delete Account?", "Everything will be lost forever!", "warning", async () => {
                try {
                    await deleteDoc(doc(db, "users", user.uid));
                    await deleteUser(user);
                    window.appRouter.navigate('/');
                } catch(err) {
                    if(window.showToast) window.showToast("Please re-login to delete account.", "error");
                }
            });
        };

    } catch (err) { console.error(err); }
}
