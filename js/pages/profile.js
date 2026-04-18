// js/pages/profile.js
import { auth, db } from '../config/firebase.js';
import { signOut } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js';
import { doc, getDoc, collection, getDocs, query, where, setDoc, deleteDoc, serverTimestamp, updateDoc } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js';
import { startChatWith } from './chat.js';

export async function renderProfile(container, renderPath) {
    const parts = renderPath.split('/');
    let targetUid = parts[2]; 
    const isSelf = !targetUid || (auth.currentUser && targetUid === auth.currentUser.uid);
    
    if (!targetUid && !auth.currentUser) {
        container.innerHTML = `
            <div class="profile-container text-center mt-12 fade-up" style="max-width: 800px; margin: 0 auto; padding: 2rem 1rem;">
                <span class="material-symbols-outlined" style="font-size: 64px; opacity: 0.1;">account_circle</span>
                <h2 class="mt-4">You are not logged in</h2>
                <a href="/login" class="btn btn-primary mt-6" data-link>Access Account</a>
            </div>
        `;
        return;
    }

    if (!targetUid) targetUid = auth.currentUser.uid;

    container.innerHTML = `
        <div class="profile-page-wrapper fade-up" style="max-width: 1000px; margin: 0 auto; padding: 2rem 1rem;">
            <div id="profile-loading" class="text-center py-20">
                <span class="material-symbols-outlined spin" style="font-size: 48px; color: var(--primary);">autorenew</span>
            </div>
            <div id="profile-content" style="display: none;"></div>
        </div>
    `;

    const contentArea = document.getElementById('profile-content');
    const loadingArea = document.getElementById('profile-loading');

    try {
        // Fetch User Data
        let userSnap = await getDoc(doc(db, "users", targetUid));
        let userData;
        if (!userSnap.exists()) {
            if (isSelf && auth.currentUser) {
                userData = { uid: targetUid, displayName: auth.currentUser.displayName || 'User', level: 1, exp: 0, photoURL: auth.currentUser.photoURL || '' };
                await setDoc(doc(db, "users", targetUid), userData);
            } else throw new Error("User not found");
        } else userData = userSnap.data();

        // Stats
        const followersSnap = await getDocs(collection(db, `users/${targetUid}/followers`));
        const followingSnap = await getDocs(collection(db, `users/${targetUid}/following`));
        
        // Count Published Stories
        const storiesQuery = query(collection(db, "stories"), where("authorId", "==", targetUid), where("status", "==", "published"));
        const publicStoriesSnap = await getDocs(storiesQuery);
        const publicStoryCount = publicStoriesSnap.size;

        let isFollowing = false;
        if (auth.currentUser && !isSelf) {
            const followCheck = await getDoc(doc(db, `users/${targetUid}/followers`, auth.currentUser.uid));
            isFollowing = followCheck.exists();
        }

        loadingArea.style.display = 'none';
        contentArea.style.display = 'block';

        contentArea.innerHTML = `
            <div class="profile-header text-center mb-10">
                <div class="avatar-container" style="width: 110px; height: 110px; margin: 0 auto 1.5rem; border-radius:50%; overflow:hidden; border:4px solid white; box-shadow:var(--shadow-md);">
                    <img id="profile-avatar" src="${userData.photoURL || '/img/default-avatar.jpg'}" style="width: 100%; height: 100%; object-fit: cover;">
                </div>

                <div class="user-info">
                    <h2 style="font-weight: 900; font-size: 1.8rem; margin-bottom: 8px;">${userData.displayName || 'Author'}</h2>
                    <div style="display: flex; gap: 12px; justify-content: center; align-items: center; margin-bottom: 2rem;">
                         <span style="background: var(--primary-light); color: var(--primary); padding: 4px 12px; border-radius: var(--radius-full); font-size: 0.75rem; font-weight: 800;">
                            Lvl ${userData.level || 1} • ${userData.exp || 0} EXP
                         </span>
                    </div>

                    <div class="social-stats mb-8" style="display: flex;margin-top:-20px;margin-bottom:20px; justify-content: center; gap: 2.5rem;">
                        <div id="btn-show-following" style="cursor: pointer; text-align:center;">
                            <div style="font-weight: 900; font-size: 1.2rem;">${followingSnap.size}</div>
                            <div style="font-size: 0.75rem; color: var(--text-muted); font-weight: 700; text-transform:uppercase;">Following</div>
                        </div>
                        <div id="btn-show-followers" style="cursor: pointer; text-align:center;">
                            <div style="font-weight: 900; font-size: 1.2rem;">${followersSnap.size}</div>
                            <div style="font-size: 0.75rem; color: var(--text-muted); font-weight: 700; text-transform:uppercase;">Followers</div>
                        </div>
                        <div style="text-align:center;">
                            <div style="font-weight: 900; font-size: 1.2rem;">${publicStoryCount}</div>
                            <div style="font-size: 0.75rem; color: var(--text-muted); font-weight: 700; text-transform:uppercase;">Stories</div>
                        </div>
                    </div>

                    ${!isSelf ? `
                        <div class="action-buttons mb-8" style="display: flex; justify-content: center; gap: 12px;">
                            <button id="btn-follow" class="btn ${isFollowing ? 'btn-secondary' : 'btn-primary'}" style="width: 160px; border-radius: 12px; font-weight: 800; padding: 12px;">
                                ${isFollowing ? 'Following' : 'Follow'}
                            </button>
                            <button id="btn-message" class="btn btn-secondary" style="width: 60px; border-radius: 12px;"><span class="material-symbols-outlined">send</span></button>
                        </div>
                    ` : ''}

                    <p style="font-size: 0.95rem; line-height: 1.6; max-width: 500px; margin: 0 auto 2rem;">${userData.description || 'Hi, I love sharing stories!'}</p>
                </div>
            </div>

            <div class="profile-tabs mb-6" style="display: flex; justify-content: center; gap: 3rem; border-bottom: 2px solid var(--border-color); margin-bottom: 20px;">
                <button id="tab-lists" class="tab-btn active" style="padding: 12px 10px; font-weight: 700; color: var(--primary); border-bottom: 3px solid var(--primary);">Reading Lists</button>
                <button id="tab-stories" class="tab-btn" style="padding: 12px 10px; font-weight: 700; color: var(--text-muted);">${isSelf ? 'My Works' : 'Published'}</button>
            </div>

            <div id="tab-content-area" class="tab-content-grid section-spacer" style="min-height: 300px; margin-bottom: 40px;">
                <!-- Content here -->
            </div>

            ${isSelf ? `
                <div style="text-align: center; border-top: 1px solid var(--border-color); padding: 2rem 0;">
                    <a href="/settings" data-link class="btn btn-secondary" style="width: 100%; max-width: 300px; padding: 12px; border-radius: 20px; font-weight: 700;">
                        <span class="material-symbols-outlined">settings</span> Profile Settings
                    </a>
                </div>
            ` : ''}
        </div>

        <!-- Social Modal -->
        <div id="social-modal" class="modal-overlay" style="display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.6); backdrop-filter:blur(4px); z-index:10000; align-items:center; justify-content:center;">
             <div class="modal-card" style="width:90%; max-width: 400px; background:var(--bg-surface); border-radius: 24px; overflow:hidden;">
                 <div style="padding:1.5rem; border-bottom:1px solid var(--border-color); display:flex; justify-content:space-between; align-items:center;">
                    <h3 id="social-modal-title" style="font-weight: 800;">Users</h3>
                    <button id="btn-close-social" class="icon-btn"><span class="material-symbols-outlined">close</span></button>
                 </div>
                 <div id="social-modal-list" style="max-height: 400px; overflow-y:auto; padding: 1rem;"></div>
             </div>
        </div>
    `;

    // --- Tab Logic ---
    const tabLists = document.getElementById('tab-lists');
    const tabStories = document.getElementById('tab-stories');
    const tabContent = document.getElementById('tab-content-area');

    async function renderReadingLists() {
        tabLists.classList.add('active'); tabStories.classList.remove('active');
        tabLists.style.color = "var(--primary)"; tabLists.style.borderBottom = "3px solid var(--primary)";
        tabStories.style.color = "var(--text-muted)"; tabStories.style.borderBottom = "none";

        tabContent.innerHTML = `
            <div class="skeleton-list" style="display:flex; flex-direction:column; gap:16px;">
                ${Array(3).fill(`<div class="skeleton" style="height:80px; border-radius:16px; width:100%; animation: pulse 1.5s infinite ease-in-out;"></div>`).join('')}
            </div>
        `;
        
        try {
            const listSnap = await getDocs(collection(db, `users/${targetUid}/reading_lists`));
            const lists = [];
            listSnap.forEach(d => {
                const data = d.data();
                if (isSelf || data.isPublic) lists.push({ id: d.id, ...data });
            });

            if (lists.length === 0) {
                tabContent.innerHTML = `
                    <div style="text-align:center; padding: 4rem 1rem;">
                        <div style="width: 80px; height: 80px; background: var(--bg-hover); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 1.5rem;">
                            <span class="material-symbols-outlined" style="font-size: 40px; color: var(--text-muted); opacity: 0.5;">collections_bookmark</span>
                        </div>
                        <h3 style="font-weight: 800; font-size: 1.25rem;">No reading lists yet</h3>
                        <p class="text-muted" style="max-width: 300px; margin: 0.5rem auto 0;">Curated collections of favorite escapes haven't been shared yet.</p>
                    </div>
                `;
                return;
            }

            tabContent.innerHTML = `
                <div class="lists-wrapper" style="display: flex; flex-direction: column; gap: 1rem;">
                    ${lists.map(list => `
                        <div class="reading-list-expandable" data-id="${list.id}" style="border: 1px solid var(--border-color); border-radius: 16px; background: var(--bg-surface); overflow: hidden; margin-bottom: 8px;">
                            <div class="list-header" style="padding: 1.25rem; display: flex; justify-content: space-between; align-items: center; cursor: pointer;">
                                <div>
                                    <h4 style="font-weight: 800; font-size: 1.1rem; color: var(--primary);">${list.name}</h4>
                                    <div style="font-size: 0.8rem; color: var(--text-muted); font-weight: 600;">
                                        <span class="count-label" id="count-${list.id}">Loading...</span> • ${list.isPublic ? 'Public' : 'Private'}
                                    </div>
                                </div>
                                <div style="display:flex; align-items:center; gap: 8px;">
                                    ${isSelf ? `<button class="icon-btn btn-toggle-vis" data-id="${list.id}" data-pub="${list.isPublic}"><span class="material-symbols-outlined" style="font-size:20px;">${list.isPublic ? 'visibility' : 'visibility_off'}</span></button>` : ''}
                                    <span class="material-symbols-outlined expand-icon" style="transition: transform 0.3s;">expand_more</span>
                                </div>
                            </div>
                            <div class="list-body" style="display: none; padding: 0 1.25rem 1.25rem; border-top: 1px dashed var(--border-color); padding-top: 1.25rem;">
                                <div class="story-grid-mini story-grid" style="display:grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 1rem;">
                                     <div class="text-center py-4 w-100"><span class="material-symbols-outlined spin">autorenew</span></div>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;

            // Setup Expand Listeners
            tabContent.querySelectorAll('.reading-list-expandable').forEach(async container => {
                const header = container.querySelector('.list-header');
                const body = container.querySelector('.list-body');
                const grid = body.querySelector('.story-grid');
                const icon = container.querySelector('.expand-icon');
                const countLabel = container.querySelector('.count-label');
                const listId = container.dataset.id;

                // Pre-fetch count
                const storiesSnap = await getDocs(collection(db, `users/${targetUid}/reading_lists/${listId}/stories`));
                countLabel.textContent = `${storiesSnap.size} stories`;

                header.onclick = async (e) => {
                    if (e.target.closest('button')) return;
                    const isVisible = body.style.display === 'block';
                    body.style.display = isVisible ? 'none' : 'block';
                    icon.style.transform = isVisible ? 'rotate(0deg)' : 'rotate(180deg)';
                    
                    if (!isVisible) {
                        try {
                            const storiesSnap = await getDocs(collection(db, `users/${targetUid}/reading_lists/${listId}/stories`));
                            if (storiesSnap.empty) {
                                grid.innerHTML = '<p class="text-muted text-xs p-4">No stories in this list.</p>';
                            } else {
                                grid.innerHTML = storiesSnap.docs.map(d => {
                                    const s = d.data();
                                    return `
                                        <a href="/story/${s.storyId}" data-link style="text-decoration:none; color:inherit;">
                                            <div style="aspect-ratio: 2/3; border-radius: 8px; overflow:hidden; background:var(--bg-hover);">
                                                <img src="${s.coverImage || ''}" style="width:100%; height:100%; object-fit:cover;" onerror="this.src='/img/default-avatar.jpg'">
                                            </div>
                                            <div style="font-size: 0.75rem; font-weight: 700; margin-top: 6px; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; line-height:1.2;">${s.title}</div>
                                        </a>
                                    `;
                                }).join('');
                            }
                        } catch(err) { grid.innerHTML = 'Error loading.'; }
                    }
                };
            });

            // Visibility toggle
            if(isSelf) {
                tabContent.querySelectorAll('.btn-toggle-vis').forEach(btn => {
                    btn.onclick = async (e) => {
                        e.stopPropagation();
                        const lid = btn.dataset.id;
                        const isPub = btn.dataset.pub === 'true';
                        await updateDoc(doc(db, `users/${targetUid}/reading_lists`, lid), { isPublic: !isPub });
                        renderReadingLists();
                    };
                });
            }

        } catch(e) { console.error(e); }
    }

    async function renderStories() {
        tabStories.classList.add('active'); tabLists.classList.remove('active');
        tabStories.style.color = "var(--primary)"; tabStories.style.borderBottom = "3px solid var(--primary)";
        tabLists.style.color = "var(--text-muted)"; tabLists.style.borderBottom = "none";
        tabContent.innerHTML = `
            <div class="story-grid" style="display:grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 1rem;">
                ${Array(6).fill(`<div class="skeleton" style="aspect-ratio: 2/3; border-radius:12px; width:100%; animation: pulse 1.5s infinite ease-in-out;"></div>`).join('')}
            </div>
        `;

        try {
            let q;
            if (isSelf) {
                q = query(collection(db, "stories"), where("authorId", "==", targetUid));
            } else {
                q = query(collection(db, "stories"), where("authorId", "==", targetUid), where("status", "==", "published"));
            }
            const snap = await getDocs(q);
            const stories = [];
            snap.forEach(d => stories.push({ id: d.id, ...d.data() }));

            if (stories.length === 0) {
                tabContent.innerHTML = `
                    <div style="text-align:center; padding: 4rem 1rem;">
                        <div style="width: 80px; height: 80px; background: var(--bg-hover); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 1.5rem;">
                            <span class="material-symbols-outlined" style="font-size: 40px; color: var(--text-muted); opacity: 0.5;">auto_stories</span>
                        </div>
                        <h3 style="font-weight: 800; font-size: 1.25rem;">Silence of the Pen</h3>
                        <p class="text-muted" style="max-width: 300px; margin: 0.5rem auto 0;">No stories have been published by this author yet.</p>
                    </div>
                `;
                return;
            }

            tabContent.innerHTML = `
                <div class="story-grid">
                    ${stories.map(story => `
                        <a href="${isSelf ? `/editor/${story.id}` : `/story/${story.id}`}" data-link style="text-decoration:none; color:inherit; position:relative;">
                            <div style="aspect-ratio: 2/3; border-radius: 12px; overflow:hidden; background:var(--bg-hover); box-shadow: var(--shadow-sm);">
                                <img src="${story.coverImage || ''}" style="width:100%; height:100%; object-fit:cover;">
                            </div>
                            <div style="padding: 10px 0;">
                                <h4 style="font-weight: 700; font-size: 0.9rem; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-height:1.3;">${story.title}</h4>
                                ${isSelf ? `<div style="font-size: 0.7rem; font-weight:800; text-transform:uppercase; margin-top:4px; color:${story.status === 'published' ? 'var(--success)' : 'var(--text-muted)'}">${story.status}</div>` : ''}
                            </div>
                        </a>
                    `).join('')}
                </div>
            `;
        } catch(e) { console.error(e); }
    }

    tabLists.onclick = renderReadingLists;
    tabStories.onclick = renderStories;
    renderReadingLists();

    // --- Social Helpers ---
    const showSocial = async (type) => {
        const modal = document.getElementById('social-modal');
        const list = document.getElementById('social-modal-list');
        const title = document.getElementById('social-modal-title');
        title.textContent = type === 'followers' ? 'Followers' : 'Following';
        modal.style.display = 'flex';
        list.innerHTML = `<div class="text-center py-10"><span class="material-symbols-outlined spin">autorenew</span></div>`;
        const snap = await getDocs(collection(db, `users/${targetUid}/${type}`));
        if (snap.empty) { list.innerHTML = `<div class="text-center py-10 text-muted">No one here yet.</div>`; return; }
        
        let html = '';
        for (const d of snap.docs) {
            const followData = d.data();
            let name = followData.displayName || 'Author';
            let photo = followData.photoURL || '/img/default-avatar.jpg';
            
            try {
                const uSnap = await getDoc(doc(db, "users", d.id));
                if (uSnap.exists()) {
                    name = uSnap.data().displayName || name;
                    photo = uSnap.data().photoURL || photo;
                }
            } catch(e) {}

            html += `<a href="/author/${d.id}" data-link style="display:flex; align-items:center; gap:12px; padding:12px 0; text-decoration:none; color:inherit;">
                <img src="${photo}" style="width:44px; height:44px; border-radius:50%; object-fit:cover;" onerror="this.src='/img/default-avatar.jpg'">
                <div style="display:flex; flex-direction:column; justify-content:center;">
                    <span style="font-weight:700;">${name}</span>
                </div>
            </a>`;
        }
        list.innerHTML = html;
    };

    document.getElementById('btn-show-following').onclick = () => showSocial('following');
    document.getElementById('btn-show-followers').onclick = () => showSocial('followers');
    document.getElementById('btn-close-social').onclick = () => document.getElementById('social-modal').style.display='none';

    if (!isSelf && auth.currentUser) {
        document.getElementById('btn-follow').onclick = async () => {
            const btn = document.getElementById('btn-follow');
            try {
                if (isFollowing) {
                    await deleteDoc(doc(db, `users/${targetUid}/followers`, auth.currentUser.uid));
                    await deleteDoc(doc(db, `users/${auth.currentUser.uid}/following`, targetUid));
                } else {
                    await setDoc(doc(db, `users/${targetUid}/followers`, auth.currentUser.uid), { uid: auth.currentUser.uid, displayName: auth.currentUser.displayName || 'User', photoURL: auth.currentUser.photoURL || '' });
                    await setDoc(doc(db, `users/${auth.currentUser.uid}/following`, targetUid), { uid: targetUid, displayName: userData.displayName || 'User', photoURL: userData.photoURL || '' });

                    // Notify Target
                    const { NOTIFICATION_SERVICE } = await import('../services/notification-service.js');
                    await NOTIFICATION_SERVICE.notify(targetUid, {
                        type: 'follow',
                        title: 'New Follower',
                        message: `${auth.currentUser.displayName || 'Someone'} started following you!`,
                        link: `/author/${auth.currentUser.uid}`,
                        fromUid: auth.currentUser.uid,
                        fromName: auth.currentUser.displayName || 'User'
                    });
                }
                renderProfile(container, renderPath); // Full re-render for simplicity & state update
            } catch(e) {}
        };

        const btnMsg = document.getElementById('btn-message');
        if (btnMsg) {
            btnMsg.onclick = () => {
                startChatWith(targetUid);
            };
        }
    }

    } catch (e) {
        console.error(e);
        loadingArea.innerHTML = `<div class="text-danger">Failed to load profile.</div>`;
    }
}
