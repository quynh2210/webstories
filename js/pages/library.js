import { auth, db } from '../config/firebase.js';
import { collection, query, getDocs, orderBy, doc, getDoc, setDoc, serverTimestamp, deleteDoc } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js';

export async function renderLibrary(container) {
    const user = auth.currentUser;
    
    container.innerHTML = `
        <div class="library-container fade-up" style="max-width: 1000px; margin: 0 auto; padding: 2rem 1rem;">
            <h1 class="mb-6" style="font-weight: 800; font-family: var(--font-reader); font-size: 2.2rem;">My Library</h1>
            
            <div class="tabs mb-8" style="display: flex; border-bottom: 2px solid var(--border-color); gap: var(--space-8);">
                <button id="tab-saved" class="tab-btn active" style="padding: 1rem 0; font-weight: 700; border-bottom: 3px solid var(--primary); color: var(--primary);">Favorites</button>
                <button id="tab-lists" class="tab-btn" style="padding: 1rem 0; color: var(--text-muted); font-weight: 600;">Reading Lists</button>
                <button id="tab-history" class="tab-btn" style="padding: 1rem 0; color: var(--text-muted); font-weight: 600;">History</button>
            </div>

            <div id="library-content" style="min-height: 400px;">
                <div class="text-center py-10"><span class="material-symbols-outlined spin" style="font-size: 32px; color: var(--primary);">autorenew</span></div>
            </div>
        </div>
    `;

    const content = document.getElementById('library-content');
    const tabBtns = document.querySelectorAll('.tab-btn');

    if (!user) {
        content.innerHTML = `
            <div style="text-align: center; padding: 4rem;">
                <p class="text-muted">Stay logged in to sync your library across devices.</p>
                <a href="/login" data-link class="btn btn-primary mt-4" style="border-radius:20px; padding: 10px 24px;">Sign In</a>
            </div>
        `;
        return;
    }

    const setActiveTab = (btn) => {
        tabBtns.forEach(b => {
            b.classList.remove('active');
            b.style.borderBottom = 'none';
            b.style.color = 'var(--text-muted)';
        });
        btn.classList.add('active');
        btn.style.borderBottom = '3px solid var(--primary)';
        btn.style.color = 'var(--primary)';
    };

    // --- TAB 1: FAVORITES ---
    async function showFavorites() {
        setActiveTab(document.getElementById('tab-saved'));
        content.innerHTML = `
            <div class="story-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 1.5rem;">
                ${Array(6).fill(`<div class="skeleton" style="aspect-ratio: 2/3; border-radius:12px; width:100%; animation: pulse 1.5s infinite ease-in-out;"></div>`).join('')}
            </div>
        `;
        const grid = content.querySelector('.story-grid');
        
        try {
            const q = query(collection(db, `users/${user.uid}/bookmarks`));
            const snap = await getDocs(q);
            if (snap.empty) {
                content.innerHTML = `
                    <div style="text-align:center; padding: 5rem 1rem;">
                        <span class="material-symbols-outlined" style="font-size: 64px; opacity: 0.1; margin-bottom: 1rem;">favorite</span>
                        <h3 style="font-weight: 800; font-size: 1.25rem;">Heart is empty</h3>
                        <p class="text-muted" style="max-width: 300px; margin: 0.5rem auto 0;">Start bookmarking stories you love to see them here.</p>
                        <a href="/explore" data-link class="btn btn-primary mt-6" style="border-radius:20px; padding: 10px 24px;">Discover Now</a>
                    </div>
                `;
                return;
            }
            grid.innerHTML = snap.docs.map(d => renderCompactCard(d.data())).join('');
        } catch(e) { console.error(e); }
    }

    // --- TAB 2: READING LISTS ---
    async function showReadingLists() {
        setActiveTab(document.getElementById('tab-lists'));
        content.innerHTML = `
            <div style="margin-bottom: 2rem; display: flex; justify-content: space-between; align-items: center;">
                <h3 style="font-weight: 800;">Your Lists</h3>
                <button id="btn-new-list" class="btn btn-secondary" style="border-radius: 20px; font-size: 0.85rem; display: flex; align-items: center; gap: 5px;">
                    <span class="material-symbols-outlined" style="font-size: 18px;">add</span> New List
                </button>
            </div>
            <div id="lists-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.5rem;">
                ${Array(2).fill(`<div class="skeleton" style="height:180px; border-radius:16px; width:100%; animation: pulse 1.5s infinite ease-in-out;"></div>`).join('')}
            </div>
        `;
        
        const grid = document.getElementById('lists-grid');
        await loadLists();

        document.getElementById('btn-new-list').onclick = () => {
             showCreateListModal(async (name) => {
                await setDoc(doc(collection(db, `users/${user.uid}/reading_lists`)), {
                    name,
                    createdAt: serverTimestamp(),
                    isPublic: true
                });
                showReadingLists();
             });
        };

        function showCreateListModal(onConfirm) {
            const modal = document.createElement('div');
            modal.style = "position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.8); z-index:20000; align-items:center; justify-content:center; display:flex; backdrop-filter:blur(4px);";
            modal.innerHTML = `
                <div style="background:var(--bg-surface); width:90%; max-width:350px; border-radius:24px; padding:2rem; box-shadow:var(--shadow-lg);">
                    <h3 style="font-weight: 800; margin-bottom:1rem;">New Reading List</h3>
                    <input type="text" id="new-list-name-input" placeholder="Enter name..." style="width:100%; padding:14px; background:var(--bg-hover); border:1px solid var(--border-color); border-radius:12px; margin-bottom:1.5rem; color:var(--text-primary); outline:none;">
                    <div style="display:flex; gap:12px;">
                        <button id="modal-cancel" class="btn btn-secondary" style="flex:1; border-radius:12px;">Cancel</button>
                        <button id="modal-confirm" class="btn btn-primary" style="flex:1; border-radius:12px; font-weight:800;">Create</button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
            document.getElementById('modal-cancel').onclick = () => modal.remove();
            document.getElementById('modal-confirm').onclick = () => {
                const name = document.getElementById('new-list-name-input').value.trim();
                if (name) { onConfirm(name); modal.remove(); }
            };
        }
    }

    async function loadLists() {
        const grid = document.getElementById('lists-grid');
        const snap = await getDocs(query(collection(db, `users/${user.uid}/reading_lists`), orderBy("createdAt", "desc")));
        if (snap.empty) {
            grid.innerHTML = `
                <div style="grid-column: 1/-1; text-align:center; padding: 3rem 1rem; border: 1px dashed var(--border-color); border-radius: 20px;">
                    <p class="text-muted">Create lists to organize your reading into themes or moods.</p>
                </div>
            `;
            return;
        }
        
        let html = '';
        for (const listDoc of snap.docs) {
            const listData = listDoc.data();
            const storiesSnap = await getDocs(collection(db, `users/${user.uid}/reading_lists/${listDoc.id}/stories`));
            html += `
                <div style="background: var(--bg-surface); padding: 1.5rem; border-radius: var(--radius-xl); border: 1px solid var(--border-color); box-shadow: var(--shadow-sm);">
                    <div style="display:flex; justify-content:space-between; align-items:start; margin-bottom: 1rem;">
                        <div>
                            <h4 style="font-weight: 800; font-size: 1.1rem;">${listData.name}</h4>
                            <span class="text-xs text-muted">${storiesSnap.size} stories</span>
                        </div>
                        <button class="btn-delete-list" data-id="${listDoc.id}" style="background:transparent; border:none; color:var(--danger); cursor:pointer;"><span class="material-symbols-outlined">delete</span></button>
                    </div>
                    <div style="display:flex; gap: 8px; margin-bottom: 1rem; overflow: hidden;">
                        ${storiesSnap.docs.slice(0, 3).map(s => `
                            <div style="width: 40px; height: 60px; background: var(--bg-hover); border-radius: 4px; overflow: hidden;">
                                <img src="${s.data().coverImage || ''}" style="width:100%; height:100%; object-fit:cover;">
                            </div>
                        `).join('')}
                        ${storiesSnap.empty ? '<div class="text-xs text-muted">Empty list</div>' : ''}
                    </div>
                    <button class="btn btn-secondary w-100 btn-view-list" data-id="${listDoc.id}" data-name="${listData.name}" style="font-size: 0.8rem; border-radius: 10px;">View List</button>
                </div>
            `;
        }
        grid.innerHTML = html;

        grid.querySelectorAll('.btn-view-list').forEach(btn => {
            btn.onclick = () => renderListView(btn.getAttribute('data-id'), btn.getAttribute('data-name'));
        });
        grid.querySelectorAll('.btn-delete-list').forEach(btn => {
            btn.onclick = async () => {
                if(confirm("Delete this list? Stories inside will not be deleted.")) {
                    await deleteDoc(doc(db, `users/${user.uid}/reading_lists`, btn.getAttribute('data-id')));
                    showReadingLists();
                }
            };
        });
    }

    async function renderListView(listId, listName) {
        content.innerHTML = `
            <div style="margin-bottom: 2rem; display: flex; align-items: center; gap: 1rem;">
                <button id="btn-back-lists" class="icon-btn"><span class="material-symbols-outlined">arrow_back</span></button>
                <h3 style="font-weight: 800;">${listName}</h3>
                <button id="btn-add-to-list" class="btn btn-primary" style="margin-left: auto; border-radius: 20px; font-size: 0.8rem;">+ Add Story</button>
            </div>
            <div class="story-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 1.5rem;"></div>
        `;
        
        document.getElementById('btn-back-lists').onclick = showReadingLists;
        
        const grid = content.querySelector('.story-grid');
        const storiesSnap = await getDocs(collection(db, `users/${user.uid}/reading_lists/${listId}/stories`));
        grid.innerHTML = storiesSnap.docs.map(doc => renderCompactCard(doc.data())).join('');

        document.getElementById('btn-add-to-list').onclick = () => showAddStoryModal(listId);
    }

    async function showAddStoryModal(listId) {
        // Modal for adding stories TỪ NHỮNG TRUYỆN CHƯA LƯU TRONG FAV LIST
        // But user said: "nút + truyện hiện pop up thêm truyện TỪ NHỮNG TRUYỆN CHƯA LƯU TRONG FAV LIST"
        // Wait, "CHƯA LƯU" means the ones NOT in the favorite list? Or the ones that ARE in favorites but NOT in this list?
        // Usually, you pick from your favorites to add to a list. 
        // User request: "nút + truyện hiện pop up thêm truyện TỪ NHỮNG TRUYỆN CHƯA LƯU TRONG FAV LIST"
        // This is weird. "Chưa lưu" = NOT saved. 
        // Maybe they meant "Từ những truyện TRONG Fav list nhưng chưa có trong list này"?
        // I will assume they meant "Choose from your Favorites (that are not yet in this list)".

        const favSnap = await getDocs(collection(db, `users/${user.uid}/bookmarks`));
        const listSnap = await getDocs(collection(db, `users/${user.uid}/reading_lists/${listId}/stories`));
        const currentIds = listSnap.docs.map(d => d.data().storyId);
        const available = favSnap.docs.filter(d => !currentIds.includes(d.id));

        const modal = document.createElement('div');
        modal.style = "position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.8); z-index:10000; display:flex; align-items:center; justify-content:center; padding: 1rem;";
        modal.innerHTML = `
            <div style="background:var(--bg-surface); width:100%; max-width:400px; border-radius:20px; padding:2rem; box-shadow:var(--shadow-lg);">
                <h3 style="margin-bottom:1.5rem; font-weight:800;">Add to List</h3>
                <div style="max-height: 300px; overflow-y:auto; margin-bottom: 1.5rem;">
                    ${available.map(doc => `
                        <div class="add-item" data-id="${doc.id}" data-title="${doc.data().title}" data-cover="${doc.data().coverImage || ''}" style="display:flex; align-items:center; gap:10px; padding:10px; border-bottom:1px solid var(--border-color); cursor:pointer;">
                             <img src="${doc.data().coverImage || ''}" style="width:40px; height:60px; object-fit:cover; border-radius:4px;">
                             <span style="font-weight:600; font-size:0.9rem;">${doc.data().title}</span>
                        </div>
                    `).join('')}
                    ${available.length === 0 ? '<p class="text-muted text-center py-4">No stories available to add.</p>' : ''}
                </div>
                <button id="close-add-modal" class="btn btn-secondary w-100">Close</button>
            </div>
        `;
        document.body.appendChild(modal);

        modal.querySelectorAll('.add-item').forEach(item => {
            item.onclick = async () => {
                const sid = item.getAttribute('data-id');
                await setDoc(doc(db, `users/${user.uid}/reading_lists/${listId}/stories`, sid), {
                    storyId: sid,
                    title: item.getAttribute('data-title'),
                    coverImage: item.getAttribute('data-cover'),
                    addedAt: serverTimestamp()
                });
                modal.remove();
                if(window.showToast) window.showToast("Story added to list!");
                renderListView(listId, "List");
            };
        });
        document.getElementById('close-add-modal').onclick = () => modal.remove();
    }

    // --- TAB 3: HISTORY ---
    async function showHistory() {
        setActiveTab(document.getElementById('tab-history'));
        content.innerHTML = `
            <div class="story-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 1.5rem;">
                ${Array(6).fill(`<div class="skeleton" style="aspect-ratio: 2/3; border-radius:12px; width:100%; animation: pulse 1.5s infinite ease-in-out;"></div>`).join('')}
            </div>
        `;
        const grid = content.querySelector('.story-grid');
        
        try {
            const q = query(collection(db, `users/${user.uid}/history`), orderBy("updatedAt", "desc"));
            const snap = await getDocs(q);
            if (snap.empty) {
                content.innerHTML = `
                    <div style="text-align:center; padding: 5rem 1rem;">
                        <span class="material-symbols-outlined" style="font-size: 64px; opacity: 0.1; margin-bottom: 1rem;">history</span>
                        <h3 style="font-weight: 800; font-size: 1.25rem;">Empty Echoes</h3>
                        <p class="text-muted" style="max-width: 300px; margin: 0.5rem auto 0;">Your reading journey hasn't begun yet. Open a story to start tracking progress.</p>
                    </div>
                `;
                return;
            }
            grid.innerHTML = snap.docs.map(doc => renderHistoryCard(doc.data())).join('');
        } catch(e) { console.error(e); }
    }

    function renderCompactCard(data) {
        return `
            <a href="/story/${data.storyId}" class="story-card" data-link style="text-decoration:none; color:inherit;">
                <div style="aspect-ratio: 2/3; overflow:hidden; border-radius:12px; background:var(--bg-hover); box-shadow:var(--shadow-sm); margin-bottom:8px;">
                    <img src="${data.coverImage || ''}" style="width:100%; height:100%; object-fit:cover;">
                </div>
                <div style="font-weight:700; font-size:0.9rem; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">${data.title}</div>
            </a>
        `;
    }

    function renderHistoryCard(data) {
        const progress = data.progress || 0;
        return `
            <a href="/read/${data.storyId}/${data.chapterId}" class="story-card" data-link style="text-decoration:none; color:inherit;">
                <div style="aspect-ratio: 2/3; overflow:hidden; border-radius:12px; background:var(--bg-hover); box-shadow:var(--shadow-sm); margin-bottom:8px; position:relative;">
                    <img src="${data.coverImage || ''}" style="width:100%; height:100%; object-fit:cover; opacity: 0.8;">
                    <div style="position:absolute; bottom:0; left:0; width:${progress}%; height:4px; background:var(--primary); box-shadow: 0 0 10px var(--primary);"></div>
                </div>
                <div style="font-weight:700; font-size:0.9rem; margin-bottom:2px; display:-webkit-box; -webkit-line-clamp:1; -webkit-box-orient:vertical; overflow:hidden;">${data.title}</div>
                <div class="text-xs text-muted" style="display:-webkit-box; -webkit-line-clamp:1; -webkit-box-orient:vertical; overflow:hidden;">${data.chapterTitle || 'Chapter'}</div>
            </a>
        `;
    }

    // Events
    document.getElementById('tab-saved').onclick = showFavorites;
    document.getElementById('tab-lists').onclick = showReadingLists;
    document.getElementById('tab-history').onclick = showHistory;

    // Initial
    showFavorites();
}
