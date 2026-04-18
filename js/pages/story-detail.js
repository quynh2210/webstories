import { auth, db } from '../config/firebase.js';
import { doc, getDoc, collection, getDocs, orderBy, query, updateDoc, increment, addDoc, serverTimestamp, onSnapshot, setDoc, deleteDoc } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js';
import { FEATURED_STORIES } from '../config/featured-stories.js';

export async function renderStoryDetail(container, renderPath) {
    const storyId = renderPath.split('/')[2];
    if (!storyId) return window.appRouter.navigate('/');

    container.innerHTML = `
        <div class="story-detail-container fade-up" style="max-width: 900px; margin: 0 auto; padding: 2rem 1rem;">
            <div id="detail-loading" class="text-center py-10">
                <span class="material-symbols-outlined spin" style="font-size: 48px; color: var(--primary);">autorenew</span>
            </div>
            <div id="detail-content" style="display: none;"></div>
        </div>
    `;

    const detailContent = document.getElementById('detail-content');
    const loading = document.getElementById('detail-loading');

    try {
        const user = auth.currentUser;
        let storyData = null;
        let authorData = null;
        let chapters = [];

        // 1. FETCH DATA LOGIC
        if (storyId.startsWith('gutenberg_')) {
            const gutId = storyId.replace('gutenberg_', '');
            const res = await fetch(`https://gutendex.com/books/${gutId}`);
            const book = await res.json();
            storyData = {
                title: book.title,
                authorName: book.authors?.[0]?.name || "Unknown Author",
                description: "This is a public domain classic from Project Gutenberg.",
                coverImage: book.formats['image/jpeg'] || 'https://via.placeholder.com/220x330?text=No+Cover',
                tags: ["Classic", "Public Domain"],
                viewCount: 0,
                chapterCount: 1,
                sourceType: 'public_domain'
            };
            chapters = [{ id: 'full', title: 'Complete Book Content', order: 1 }];
            
            try {
                const apiSnap = await getDoc(doc(db, "stories_api", storyId));
                if (apiSnap.exists()) {
                    storyData.viewCount = apiSnap.data().viewCount || 0;
                    storyData.bookmarkCount = apiSnap.data().bookmarkCount || 0;
                }
            } catch(e) {}

        } else if (storyId.startsWith('featured_')) {
            const featured = FEATURED_STORIES.find(s => s.id === storyId);
            if (!featured) throw new Error("Featured story not found");
            storyData = { ...featured };
            chapters = featured.chapters || [];
            authorData = { displayName: featured.authorName };

            try {
                const statsSnap = await getDoc(doc(db, "featured_stats", storyId));
                if (statsSnap.exists()) {
                    storyData.viewCount = statsSnap.data().viewCount || 0;
                    storyData.bookmarkCount = statsSnap.data().bookmarkCount || 0;
                }
            } catch(e) {}

        } else {
            const snap = await getDoc(doc(db, "stories", storyId));
            if (!snap.exists()) throw new Error("Story not found");
            storyData = { id: snap.id, ...snap.data() };

            const userSnap = await getDoc(doc(db, "users", storyData.authorId));
            if (userSnap.exists()) authorData = userSnap.data();

            const chapQuery = query(collection(db, `stories/${storyId}/chapters`), orderBy("order", "asc"));
            const chapSnap = await getDocs(chapQuery);
            chapSnap.forEach(d => chapters.push({ id: d.id, ...d.data() }));
        }

        // 2. RENDER UI
        loading.style.display = 'none';
        detailContent.style.display = 'block';

        const tagHtml = (storyData.tags || []).map(tag => `<a href="/explore?tag=${tag}" data-link class="pill-tag" style="text-decoration:none;">${tag}</a>`).join('');
        
        detailContent.innerHTML = `
            <div class="story-header" style="display: flex; gap: 2rem; flex-wrap: wrap; margin-bottom: 3rem; align-items: flex-start;">
                <div class="cover-wrapper" style="flex-shrink: 0; width: 220px; aspect-ratio: 2/3; background: var(--bg-hover); border-radius: var(--radius-lg); box-shadow: var(--shadow-lg); overflow:hidden;">
                    <img src="${storyData.coverImage}" alt="Cover" style="width: 100%; height: 100%; object-fit: cover;">
                </div>
                
                <div class="info-wrapper" style="flex: 1; min-width: 300px; display: flex; flex-direction: column; gap: 1rem;">
                    <h1 style="font-size: 2.5rem; line-height: 1.2; font-weight: 800;">${storyData.title}</h1>
                    
                    <div class="author-info" style="display: flex; align-items: center; gap: 12px;">
                        <img src="${authorData?.photoURL || '/img/default-avatar.jpg'}" style="width: 40px; height: 40px; border-radius: 50%; object-fit: cover; border: 2px solid var(--border-color);" onerror="this.src='/img/default-avatar.jpg'">
                        ${!storyId.startsWith('featured_') && !storyId.startsWith('gutenberg_') && storyData.authorId
                            ? `<a href="/author/${storyData.authorId}" data-link style="font-size: 1.1rem; font-weight: 700; color: var(--primary); text-decoration: none;">${authorData?.displayName || storyData.authorName}</a>`
                            : `<span style="font-size: 1.1rem; font-weight: 700; color: var(--primary);">${storyData.authorName}</span>`
                        }
                    </div>
                    
                    <div class="stats-row" style="display: flex; gap: 1.5rem; flex-wrap: wrap;">
                        <div class="stat-badge"><span class="material-symbols-outlined">visibility</span> ${storyData.viewCount || 0}</div>
                        <div class="stat-badge"><span class="material-symbols-outlined">bookmark</span> ${storyData.bookmarkCount || 0}</div>
                        <div class="stat-badge"><span class="material-symbols-outlined">list</span> ${chapters.length} Chaps</div>
                    </div>

                    <div class="tags-row" style="display: flex; gap: 8px; flex-wrap: wrap;">${tagHtml}</div>

                    <p style="color: var(--text-secondary); line-height: 1.7; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden;">
                        ${storyData.description || 'No description provided.'}
                    </p>

                    <div class="action-buttons" style="display: flex; gap: 1rem; margin-top: 1rem;">
                        <a href="/read/${storyId}/${chapters[0]?.id || '1'}" id="btn-read-primary" data-link class="btn btn-primary" style="flex: 1; padding: 14px; border-radius: 100px; font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 8px;">
                            <span class="material-symbols-outlined">auto_stories</span> <span id="read-btn-text">Start Reading</span>
                        </a>
                        <button id="btn-bookmark" class="btn btn-secondary" style="width: 52px; height: 52px; border-radius: 50%;"><span class="material-symbols-outlined" id="bookmark-icon">bookmark_add</span></button>
                    </div>
                </div>
            </div>

            <div class="tabs" style="display: flex; border-bottom: 2px solid var(--border-color); gap: 2rem; margin-bottom: 2rem;">
                <button id="tab-toc" class="tab-btn active" style="padding: 1rem 0; font-weight: 700; border-bottom: 3px solid var(--primary); color: var(--primary);">Table of Contents</button>
                <button id="tab-comments" class="tab-btn" style="padding: 1rem 0; color: var(--text-muted); font-weight: 600;">Comments</button>
            </div>

            <div id="section-toc">
                <div class="chapter-list" style="background: var(--bg-surface); border-radius: var(--radius-xl); border: 1px solid var(--border-color); overflow: hidden;">
                    ${chapters.map((ch, i) => `
                        <a href="/read/${storyId}/${ch.id}" data-link class="chapter-item-link" style="display:flex; justify-content:space-between; padding: 1rem; border-bottom: 1px solid var(--border-color); text-decoration:none; color:inherit;">
                            <span style="font-weight: 600;">${i+1}. ${ch.title}</span>
                            <span class="material-symbols-outlined text-muted">chevron_right</span>
                        </a>
                    `).join('')}
                </div>
            </div>
            
            <div id="section-comments" style="display: none; margin-top: 2rem;">
                <div id="story-comment-list"></div>
                ${user ? `
                    <div class="comment-input-box" style="margin-top: 2rem;">
                        <textarea id="story-comment-input" class="form-control" placeholder="Write a comment..." rows="3" style="width:100%; border-radius:12px; padding:1rem; margin-bottom:1rem;"></textarea>
                        <button id="btn-post-comment" class="btn btn-primary" style="width:100%;">Post Comment</button>
                    </div>
                ` : `<p class="text-center py-4"><a href="/login" data-link>Log in to comment</a></p>`}
            </div>
        `;

        // 3. LOGIC HANDLERS
        const { NOTIFICATION_SERVICE } = await import('../services/notification-service.js');
        
        // Cập nhật trạng thái Bookmark/History ngay lập tức
        if (user) {
            // Check History
            getDoc(doc(db, `users/${user.uid}/history`, storyId)).then(hSnap => {
                if (hSnap.exists()) {
                    document.getElementById('read-btn-text').textContent = 'Continue Reading';
                    document.getElementById('btn-read-primary').setAttribute('href', `/read/${storyId}/${hSnap.data().chapterId}`);
                }
            });
            // Check Bookmark UI
            const bRef = doc(db, `users/${user.uid}/bookmarks`, storyId);
            getDoc(bRef).then(snap => updateBookmarkUI(snap.exists()));
        }

        function updateBookmarkUI(active) {
            const btn = document.getElementById('btn-bookmark');
            const icon = document.getElementById('bookmark-icon');
            if (!btn || !icon) return;
            icon.textContent = active ? 'bookmark_added' : 'bookmark_add';
            btn.style.backgroundColor = active ? 'var(--primary)' : '';
            btn.style.color = active ? '#fff' : '';
        }

        // Event: Bookmark
        document.getElementById('btn-bookmark').onclick = () => {
            if (!user) return window.appRouter.navigate('/login');
            showSaveToModal(user.uid, storyId, storyData);
        };

        // Event: Tab switching
        document.getElementById('tab-toc').onclick = (e) => switchTab('toc');
        document.getElementById('tab-comments').onclick = (e) => {
            switchTab('comments');
            loadComments(storyId);
        };

        function switchTab(type) {
            const isToc = type === 'toc';
            document.getElementById('section-toc').style.display = isToc ? 'block' : 'none';
            document.getElementById('section-comments').style.display = isToc ? 'none' : 'block';
            
            document.getElementById('tab-toc').style.borderBottom = isToc ? "3px solid var(--primary)" : "none";
            document.getElementById('tab-comments').style.borderBottom = isToc ? "none" : "3px solid var(--primary)";
        }

        // Tăng view
        if (!storyId.startsWith('gutenberg_')) {
            const ref = storyId.startsWith('featured_') ? doc(db, "featured_stats", storyId) : doc(db, "stories", storyId);
            setDoc(ref, { viewCount: increment(1) }, { merge: true }).catch(() => {});
        }

        // Post Comment
        const postBtn = document.getElementById('btn-post-comment');
        if (postBtn) postBtn.onclick = async () => {
            const input = document.getElementById('story-comment-input');
            const text = input.value.trim();
            if (!text) return;

            await addDoc(collection(db, `stories/${storyId}/comments`), {
                userId: user.uid,
                userName: user.displayName || "User",
                userPhoto: user.photoURL || "",
                text,
                createdAt: serverTimestamp()
            });
            input.value = '';
            // Thông báo cho tác giả (nếu có authorId)
            if (storyData.authorId && storyData.authorId !== user.uid) {
                NOTIFICATION_SERVICE.notify(storyData.authorId, {
                    type: 'comment',
                    title: 'New Comment',
                    message: `${user.displayName} commented on "${storyData.title}"`,
                    link: `/story/${storyId}`
                });
            }
        };

    } catch (e) {
        console.error(e);
        loading.innerHTML = `<div class="text-danger">Error: ${e.message}</div>`;
    }
}

// Full Save-To Modal
async function showSaveToModal(uid, sid, sData) {
    // Remove existing modal if any
    document.getElementById('save-to-modal')?.remove();

    const modal = document.createElement('div');
    modal.id = 'save-to-modal';
    modal.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.7);z-index:10000;display:flex;align-items:center;justify-content:center;padding:1rem;backdrop-filter:blur(4px);';

    // Fetch reading lists + favorites status
    const [listsSnap, favSnap] = await Promise.all([
        getDocs(collection(db, `users/${uid}/reading_lists`)),
        getDoc(doc(db, `users/${uid}/bookmarks`, sid))
    ]);
    const isFav = favSnap.exists();

    modal.innerHTML = `
        <div style="background:var(--bg-surface);width:100%;max-width:420px;border-radius:24px;padding:2rem;box-shadow:var(--shadow-lg);max-height:90vh;overflow-y:auto;">
            <h3 style="margin-bottom:1.5rem;font-weight:800;font-size:1.2rem;">Save to...</h3>

            <!-- Favorites -->
            <button id="sm-btn-fav" style="width:100%;display:flex;justify-content:space-between;align-items:center;padding:1rem;background:${isFav ? 'var(--primary-light)' : 'var(--bg-hover)'};border:none;border-radius:14px;cursor:pointer;margin-bottom:1rem;">
                <span style="font-weight:700;color:${isFav ? 'var(--primary)' : 'inherit'};display:flex;align-items:center;gap:10px;">
                    <span class="material-symbols-outlined" style="font-size:20px;">favorite</span> Favorites
                </span>
                <span class="material-symbols-outlined" style="color:${isFav ? 'var(--primary)' : 'var(--text-muted)'};">${isFav ? 'check_circle' : 'add_circle'}</span>
            </button>

            <!-- Reading Lists -->
            <div style="font-size:0.75rem;text-transform:uppercase;color:var(--text-muted);font-weight:800;letter-spacing:0.05em;margin-bottom:10px;">Reading Lists</div>
            <div id="sm-list-container" style="max-height:220px;overflow-y:auto;margin-bottom:1.25rem;display:flex;flex-direction:column;gap:6px;">
                ${listsSnap.empty
                    ? `<p style="font-size:0.9rem;color:var(--text-muted);padding:8px 0;">No reading lists yet.</p>`
                    : listsSnap.docs.map(d => `
                        <button class="sm-list-item" data-list-id="${d.id}" style="display:flex;justify-content:space-between;align-items:center;padding:12px;border:1px solid var(--border-color);border-radius:12px;background:var(--bg-hover);cursor:pointer;width:100%;">
                            <span style="font-weight:600;">${d.data().name}</span>
                            <span class="material-symbols-outlined" style="font-size:18px;color:var(--text-muted);">add</span>
                        </button>`).join('')
                }
            </div>

            <button id="sm-btn-new-list" class="btn btn-secondary" style="width:100%;border-radius:12px;margin-bottom:12px;">
                <span class="material-symbols-outlined">add</span> New Reading List
            </button>
            <button id="sm-btn-done" class="btn btn-primary" style="width:100%;border-radius:12px;">Done</button>
        </div>
    `;

    document.body.appendChild(modal);

    // Helper: get story ref
    function getStoryRef(sid) {
        if (sid.startsWith('featured_')) return doc(db, 'featured_stats', sid);
        if (sid.startsWith('gutenberg_')) return doc(db, 'stories_api', sid);
        return doc(db, 'stories', sid);
    }

    // Favorites toggle
    modal.querySelector('#sm-btn-fav').onclick = async () => {
        const favRef = doc(db, `users/${uid}/bookmarks`, sid);
        const storyRef = getStoryRef(sid);
        if (isFav) {
            await deleteDoc(favRef).catch(() => {});
            await setDoc(storyRef, { bookmarkCount: increment(-1) }, { merge: true }).catch(() => {});
            // Unsubscribe from new chapter notifications
            await deleteDoc(doc(db, `stories/${sid}/subscribers`, uid)).catch(() => {});
        } else {
            await setDoc(favRef, { storyId: sid, title: sData.title, coverImage: sData.coverImage || '', savedAt: serverTimestamp() });
            await setDoc(storyRef, { bookmarkCount: increment(1) }, { merge: true }).catch(() => {});
            // Subscribe to new chapter notifications
            await setDoc(doc(db, `stories/${sid}/subscribers`, uid), { uid, subscribedAt: serverTimestamp() }).catch(() => {});
        }
        // Re-open modal refreshed
        modal.remove();
        showSaveToModal(uid, sid, sData);
    };

    // Add to reading list
    modal.querySelectorAll('.sm-list-item').forEach(btn => {
        btn.onclick = async () => {
            const lid = btn.dataset.listId;
            await setDoc(doc(db, `users/${uid}/reading_lists/${lid}/stories`, sid), {
                storyId: sid, title: sData.title, coverImage: sData.coverImage || '', addedAt: serverTimestamp()
            });
            if (window.showToast) window.showToast('Added to list!');
            modal.remove();
        };
    });

    // New list
    modal.querySelector('#sm-btn-new-list').onclick = async () => {
        const name = prompt('List name:');
        if (name?.trim()) {
            await addDoc(collection(db, `users/${uid}/reading_lists`), { name: name.trim(), isPublic: false, createdAt: serverTimestamp() });
            modal.remove();
            showSaveToModal(uid, sid, sData);
        }
    };

    // Done — close + refresh bookmark icon
    modal.querySelector('#sm-btn-done').onclick = async () => {
        modal.remove();
        // Re-check bookmark state to update icon
        const fresh = await getDoc(doc(db, `users/${uid}/bookmarks`, sid)).catch(() => null);
        const btn = document.getElementById('btn-bookmark');
        const icon = document.getElementById('bookmark-icon');
        if (btn && icon) {
            const active = fresh?.exists() || false;
            icon.textContent = active ? 'bookmark_added' : 'bookmark_add';
            btn.style.backgroundColor = active ? 'var(--primary)' : '';
            btn.style.color = active ? '#fff' : '';
        }
    };

    // Close on backdrop click
    modal.addEventListener('click', e => { if (e.target === modal) modal.querySelector('#sm-btn-done').click(); });
}

function loadComments(storyId) {
    const list = document.getElementById('story-comment-list');
    list.innerHTML = 'Loading comments...';
    const q = query(collection(db, `stories/${storyId}/comments`), orderBy("createdAt", "desc"));
    
    onSnapshot(q, (snap) => {
        if (snap.empty) {
            list.innerHTML = `<p class="text-muted text-center py-8">No comments yet.</p>`;
            return;
        }
        let html = '';
        snap.forEach(d => {
            const data = d.data();
            html += `
                <div style="display: flex; gap: 1rem; margin-bottom: 1.5rem;">
                    <a href="/author/${data.userId}" data-link style="flex-shrink:0; display:block; width:40px; height:40px; border-radius:50%; overflow:hidden;">
                        <img src="${data.userPhoto || '/img/default-avatar.jpg'}" style="width:100%; height:100%; object-fit:cover;" onerror="this.src='/img/default-avatar.jpg'">
                    </a>
                    <div style="flex: 1; background: var(--bg-surface); padding: 1rem; border-radius: var(--radius-lg); border: 1px solid var(--border-color);">
                        <a href="/author/${data.userId}" data-link style="font-weight: 800; color: var(--primary); margin-bottom: 4px; display:block; text-decoration:none;">${data.userName}</a>
                        <p style="margin:0;">${data.text}</p>
                    </div>
                </div>
            `;
        });
        list.innerHTML = html;
    });
}