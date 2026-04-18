import { auth, db } from '../config/firebase.js';
import { doc, getDoc, collection, getDocs, orderBy, query, updateDoc, increment, onSnapshot, addDoc, serverTimestamp, setDoc } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js';
import { FEATURED_STORIES } from '../config/featured-stories.js';

export async function renderReader(container, renderPath) {
    const parts = renderPath.split('/');
    const storyId = parts[2];
    const chapterId = parts[3];

    container.innerHTML = `
        <div class="reader-layout" style="display: flex; min-height: 100vh; position: relative;">
            <!-- Chapter Drawer (Sidebar) -->
            <aside id="reader-drawer" class="reader-drawer" style="border-radius:16px;width: 300px; background: var(--bg-surface); border-right: 1px solid var(--border-color); position: fixed; height: 100vh; left: -300px; transition: left 0.3s ease; z-index: 1000; overflow-y: auto; padding: 1.5rem;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                    <h3 style="font-size: 1.1rem; font-weight: 800;">Table of Contents</h3>
                    <button id="btn-close-drawer" class="icon-btn"><span class="material-symbols-outlined">close</span></button>
                </div>
                <div id="drawer-chapter-list" style="display: flex; flex-direction: column; gap: 4px;"></div>
                <div style="margin-top: 2rem; padding-top: 1.5rem; border-top: 1px solid var(--border-color);">
                    <a href="/story/${storyId}" data-link class="btn btn-secondary" style="width: 100%; justify-content: center; gap: 8px;">
                        <span class="material-symbols-outlined">info</span> Story Info
                    </a>
                </div>
            </aside>

            <div class="reader-container fade-up" style="max-width: 800px; margin: 0 auto; padding: 2rem 1rem; width: 100%;">
                <div id="reader-loading" class="text-center py-20">
                    <span class="material-symbols-outlined spin" style="font-size: 48px; color: var(--primary);">autorenew</span>
                </div>
                <div id="reader-main" style="display: none;">
                    <button id="btn-open-drawer" style="position: sticky; top: 1rem; left: 0; background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: 0 8px 8px 0; padding: 8px 4px; box-shadow: var(--shadow-sm); z-index: 10;">
                        <span class="material-symbols-outlined">menu_open</span>
                    </button>
                    <h1 id="chapter-title" class="text-center mb-10" style="font-family: var(--font-reader); font-size: 2.2rem; line-height: 1.3;">Loading...</h1>
                    <div id="reader-content" class="reader-content" style="margin-top:20px;font-family: var(--font-reader); font-size: 1.15rem; line-height: 1.8; color: var(--text-primary); min-height: 60vh;">
                        <p>Loading content...</p>
                    </div>

                    <!-- Chapter Comments Area -->
                    <div id="chapter-comments" style="margin-top: 4rem; padding-top: 2rem; border-top: 1px solid var(--border-color);">
                        <h3 style="font-size: 1.25rem; font-weight: 800; margin-bottom: 1.5rem;">Chapter Discussion</h3>
                        <div id="chap-comment-list" style="display: flex; flex-direction: column; gap: 1rem; margin-bottom: 2rem;"></div>
                        <div class="modern-input-group" style="display: flex; gap: 12px;">
                            <input type="text" id="chap-comment-input" placeholder="Add a comment..." style="flex: 1;">
                            <button id="btn-chap-comment" class="btn btn-primary" style="padding: 10px 20px;">Post</button>
                        </div>
                    </div>

                    <!-- Pre/Next Nav -->
                    <div class="reader-nav" style="display: flex; justify-content: space-between; margin-top: 5rem; padding: 2rem 0; border-top: 2px solid var(--border-color);">
                        <button id="btn-prev" class="btn btn-secondary" style="padding: 12px 24px; border-radius: var(--radius-full); font-weight: 700;">
                            <span class="material-symbols-outlined">arrow_back</span> Previous
                        </button>
                        <button id="btn-next" class="btn btn-primary" style="padding: 12px 24px; border-radius: var(--radius-full); font-weight: 700;">
                            Next <span class="material-symbols-outlined">arrow_forward</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>

        <!-- Hidden Toolbar -->
        <div id="reader-toolbar" class="reader-toolbar">
            <button id="btn-theme-toggle" class="icon-btn"><span class="material-symbols-outlined">dark_mode</span></button>
            <button id="btn-font-smaller" class="icon-btn"><span class="material-symbols-outlined">text_decrease</span></button>
            <button id="btn-font-larger" class="icon-btn"><span class="material-symbols-outlined">text_increase</span></button>
            <button id="btn-focus-mode" class="icon-btn"><span class="material-symbols-outlined">fullscreen</span></button>
        </div>

        <!-- Progress Bar -->
        <div id="reader-progress-wrapper" style="position: fixed; top: 0; left: 0; width: 100%; height: 4px; background: rgba(99, 102, 241, 0.1); z-index: 10001;">
            <div id="reader-progress-bar" style="width: 0%; height: 100%; background: var(--grad-primary); transition: width 0.1s ease-out; box-shadow: 0 0 10px rgba(99, 102, 241, 0.5);"></div>
        </div>
    `;

    const loading = document.getElementById('reader-loading');
    const main = document.getElementById('reader-main');
    const contentArea = document.getElementById('reader-content');
    const titleEl = document.getElementById('chapter-title');
    const btnPrev = document.getElementById('btn-prev');
    const btnNext = document.getElementById('btn-next');

    try {
        let content = "";
        let chapterTitle = "";
        let prevId = null;
        let nextId = null;

        if (storyId.startsWith('gutenberg_')) {
            const gutId = storyId.replace('gutenberg_', '');
            const res = await fetch(`https://gutendex.com/books/${gutId}`);
            const book = await res.json();
            
            // Increment API views in Firestore
            try {
                const apiRef = doc(db, "stories_api", storyId);
                const s = await getDoc(apiRef);
                if (s.exists()) {
                    await updateDoc(apiRef, { viewCount: increment(1) });
                } else {
                    await setDoc(apiRef, { viewCount: 1, title: book.title, bookmarkCount: 0 });
                }
            } catch(e) {}

            const sourceUrl = book.formats['text/plain; charset=utf-8'] || book.formats['text/html'] || book.formats['text/plain'];
            chapterTitle = book.title;
            
            // Robust cleaning
            const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(sourceUrl)}`;
            try {
                const textRes = await fetch(proxyUrl);
                if(!textRes.ok) throw new Error("Proxy error");
                const textData = await textRes.json();
                let rawText = textData.contents;

                // Fallback if Proxy failed to get content
                if (!rawText) {
                    throw new Error("Empty content from proxy");
                }

                // Remove Project Gutenberg header/footer
                const start = rawText.indexOf('*** START OF');
                const end = rawText.indexOf('*** END OF');
                if (start !== -1 && end !== -1) {
                    rawText = rawText.substring(rawText.indexOf('\n', start + 10), end);
                }

                content = rawText.split(/\r?\n\s*\r?\n/).map(p => {
                    const clean = p.replace(/\r?\n/g, ' ').trim();
                    if (clean.length < 2) return '';
                    return `<p style="margin-bottom: 1.5rem; text-indent: 1.5rem; text-align: justify;">${clean}</p>`;
                }).filter(p => p !== '').join('');
            } catch (err) {
                console.error(err);
                content = `<div class="text-center py-20">
                    <h3>Failed to load from Gutenberg</h3>
                    <p class="text-muted">The external text provider is temporarily unavailable.</p>
                    <a href="${sourceUrl}" target="_blank" class="btn btn-secondary mt-4">Read on Gutenberg Official</a>
                </div>`;
            }
            btnPrev.style.display = 'none';
            btnNext.style.display = 'none';
        } else if (storyId.startsWith('featured_')) {
            const featured = FEATURED_STORIES.find(s => s.id === storyId);
            const chap = featured?.chapters.find(c => c.id === chapterId);
            if (!chap) throw new Error("Chapter not found");
            
            chapterTitle = chap.title;
            content = `<p>${chap.content}</p>`;
            
            const idx = featured.chapters.indexOf(chap);
            if (idx > 0) prevId = featured.chapters[idx-1].id;
            if (idx < featured.chapters.length - 1) nextId = featured.chapters[idx+1].id;

            // Save History for Featured Stories
            if(auth.currentUser) {
                const hRef = doc(db, `users/${auth.currentUser.uid}/history`, storyId);
                setDoc(hRef, {
                    storyId,
                    chapterId,
                    chapterTitle: chap.title,
                    title: featured.title,
                    coverImage: featured.coverImage,
                    progress: 0,
                    updatedAt: serverTimestamp()
                }, { merge: true }).catch(e => console.error("Featured history save error", e));
            }

            // Drawer
            const drawerList = document.getElementById('drawer-chapter-list');
            drawerList.innerHTML = featured.chapters.map((c, i) => `
                <a href="/read/${storyId}/${c.id}" data-link class="chapter-item-link ${c.id === chapterId ? 'active' : ''}" style="padding: 10px; border-radius: 8px;">
                    <span style="font-size: 0.9rem; font-weight: 600;">${i+1}. ${c.title}</span>
                </a>
            `).join('');
            
            window.currentStory = featured;
            window.currentChapter = chap;
        } else {
            // Firestore Fetch
            const snap = await getDoc(doc(db, `stories/${storyId}/chapters`, chapterId));
            if (!snap.exists()) throw new Error("Chapter not found");
            const data = snap.data();
            
            // Check if published
            if (!data.status || data.status !== 'published') {
                throw new Error("This chapter is not yet public.");
            }

            chapterTitle = data.title;
            content = data.content.split('\n').map(p => p.trim() ? `<p>${p}</p>` : '<br>').join('');
            
            // Increment UGC views
            updateDoc(doc(db, "stories", storyId), { viewCount: increment(1) }).catch(e=>console.log(e));

            // Save History / Progress
            if(auth.currentUser) {
                const hRef = doc(db, `users/${auth.currentUser.uid}/history`, storyId);
                setDoc(hRef, {
                    storyId,
                    chapterId,
                    chapterTitle,
                    title: (await getDoc(doc(db, "stories", storyId))).data()?.title || "Story",
                    coverImage: (await getDoc(doc(db, "stories", storyId))).data()?.coverImage || "",
                    progress: 0,
                    updatedAt: serverTimestamp()
                }, { merge: true }).catch(e => console.error("History save error", e));
            }

            // Chapter Drawer Implementation
            const q = query(collection(db, `stories/${storyId}/chapters`), orderBy("order", "asc"));
            const collSnap = await getDocs(q);
            const chapters = [];
            collSnap.forEach(d => chapters.push({ id: d.id, ...d.data() }));
            
            // Set Context
            window.currentChapter = chapters.find(c => c.id === chapterId);
            window.currentStory = (await getDoc(doc(db, "stories", storyId))).data();
            
            const drawerList = document.getElementById('drawer-chapter-list');
            drawerList.innerHTML = chapters.map((ch, i) => {
                // Only show published chapters in drawer
                if (ch.status !== 'published') return '';
                return `
                    <a href="/read/${storyId}/${ch.id}" data-link class="chapter-item-link ${ch.id === chapterId ? 'active' : ''}" style="padding: 10px; border: none; border-radius: 8px; ${ch.id === chapterId ? 'background: var(--primary-light); color: var(--primary);' : ''}">
                        <span style="font-size: 0.9rem; font-weight: 600;">${i+1}. ${ch.title}</span>
                    </a>
                `;
            }).join('');

            const curIdx = chapters.findIndex(c => c.id === chapterId);
            if (curIdx > 0) prevId = chapters[curIdx - 1].id;
            if (curIdx < chapters.length - 1) nextId = chapters[curIdx + 1].id;
        }

        // Shared Navigation Logic
        if (!prevId) btnPrev.style.visibility = 'hidden';
        else btnPrev.style.visibility = 'visible';
        
        if (!nextId) btnNext.style.visibility = 'hidden';
        else btnNext.style.visibility = 'visible';
        
        btnPrev.onclick = () => window.appRouter.navigate(`/read/${storyId}/${prevId}`);
        btnNext.onclick = () => window.appRouter.navigate(`/read/${storyId}/${nextId}`);

        loading.style.display = 'none';
        main.style.display = 'block';
        titleEl.textContent = chapterTitle;
        contentArea.innerHTML = content;

        // Load Chapter Comments
        loadChapterComments(storyId, chapterId);

        // --- EXP & Scrolling ---
        let expAwarded = false;
        const progressBar = document.getElementById('reader-progress-bar');
        
        const scrollHandler = async () => {
            // Calculate scroll progress
            const scrollY = window.scrollY || document.documentElement.scrollTop;
            const windowHeight = window.innerHeight;
            const docHeight = document.documentElement.scrollHeight;
            const totalScrollable = docHeight - windowHeight;
            
            const progress = totalScrollable > 0 ? (scrollY / totalScrollable) * 100 : 0;
            if (progressBar) progressBar.style.width = Math.min(100, progress) + '%';

            // EXP awarding
            if (!expAwarded && scrollY + windowHeight >= docHeight - 150) {
                expAwarded = true;
                try {
                    const { USER_SERVICE } = await import('../services/user-service.js');
                    if (auth.currentUser) {
                        await USER_SERVICE.addExp(auth.currentUser.uid, 25);
                    }
                } catch(err) { console.error(err); }
            }

            // Save Progress to Firestore (Debounced)
            if (auth.currentUser && storyId) {
               debounceProgressSave(storyId, chapterId, progress);
            }
        };

        window.addEventListener('scroll', scrollHandler);

        // Resume Progress logic
        if (auth.currentUser) {
            const hSnap = await getDoc(doc(db, `users/${auth.currentUser.uid}/history`, storyId));
            if (hSnap.exists() && hSnap.data().chapterId === chapterId) {
                const lastProgress = hSnap.data().progress || 0;
                if (lastProgress > 5 && lastProgress < 99) {
                    // Small delay to ensure content is fully rendered
                    setTimeout(() => {
                        const targetY = (lastProgress / 100) * (document.documentElement.scrollHeight - window.innerHeight);
                        window.scrollTo({ top: targetY, behavior: 'smooth' });
                    }, 500);
                }
            }
        }

        // Cleanup on route change (this is handled by router but good to keep in mind)
        
        // Comment Logic
        document.getElementById('btn-chap-comment').onclick = async () => {
            const user = auth.currentUser;
            if (!user) return window.appRouter.navigate('/login');
            const input = document.getElementById('chap-comment-input');
            const text = input.value.trim();
            if (!text) return;

            try {
                const { addDoc, collection, serverTimestamp } = await import('https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js');
                await addDoc(collection(db, `stories/${storyId}/chapters/${chapterId}/comments`), {
                    userId: user.uid,
                    userName: user.displayName || "Anonymous",
                    userPhoto: user.photoURL || "",
                    text,
                    createdAt: serverTimestamp()
                });
                input.value = '';
                if (window.showToast) window.showToast("Comment added!");

                // Notify Author
                if (window.currentStory && user.uid !== window.currentStory.authorId) {
                    const { NOTIFICATION_SERVICE } = await import('../services/notification-service.js');
                    await NOTIFICATION_SERVICE.notify(window.currentStory.authorId, {
                        type: 'comment',
                        title: 'New Comment',
                        message: `${user.displayName || 'Someone'} commented on Chapter ${window.currentChapter?.order || ''} of "${window.currentStory.title}"`,
                        link: `/read/${storyId}/${chapterId}`,
                        fromUid: user.uid,
                        fromName: user.displayName || 'User'
                    });
                }
            } catch(e) { console.error(e); }
        };

        // Sidebar Logic
        const drawer = document.getElementById('reader-drawer');
        document.getElementById('btn-open-drawer').onclick = () => drawer.style.left = '0';
        document.getElementById('btn-close-drawer').onclick = () => drawer.style.left = '-300px';

        // Toolbar Logic (Keep existing functionality)
        const toolbar = document.getElementById('reader-toolbar');
        main.addEventListener('click', (e) => {
            if (e.target.closest('button') || e.target.closest('a')) return;
            toolbar.classList.toggle('active');
        });

        // --- Persistence & Initialization ---
        const savedTheme = localStorage.getItem('reader-theme'); // 'dark' or 'light'
        const savedFontSize = localStorage.getItem('reader-font-size') || '1.125';
        
        let fontSize = parseFloat(savedFontSize);
        contentArea.style.fontSize = fontSize + 'rem';
        
        if (savedTheme === 'dark') {
            document.body.classList.add('theme-dark');
            document.getElementById('btn-theme-toggle').querySelector('span').textContent = 'light_mode';
        }

        document.getElementById('btn-font-smaller').addEventListener('click', () => {
            fontSize = Math.max(0.8, fontSize - 0.1);
            contentArea.style.fontSize = fontSize + 'rem';
            localStorage.setItem('reader-font-size', fontSize.toString());
        });
        document.getElementById('btn-font-larger').addEventListener('click', () => {
            fontSize = Math.min(2.0, fontSize + 0.1);
            contentArea.style.fontSize = fontSize + 'rem';
            localStorage.setItem('reader-font-size', fontSize.toString());
        });
        document.getElementById('btn-theme-toggle').addEventListener('click', () => {
            const isDark = document.body.classList.toggle('theme-dark');
            localStorage.setItem('reader-theme', isDark ? 'dark' : 'light');
            document.getElementById('btn-theme-toggle').querySelector('span').textContent = isDark ? 'light_mode' : 'dark_mode';
        });
        document.getElementById('btn-focus-mode').addEventListener('click', () => {
            document.body.classList.toggle('focus-mode');
            toolbar.classList.remove('active');
        });

    } catch (e) {
        console.error(e);
        loading.innerHTML = `<div class="text-danger">Failed to load content. <br> ${e.message}</div>`;
    }
}

let progressSaveTimeout = null;
function debounceProgressSave(storyId, chapterId, progress) {
    if (progressSaveTimeout) clearTimeout(progressSaveTimeout);
    progressSaveTimeout = setTimeout(async () => {
        if (!auth.currentUser) return;
        try {
            const hRef = doc(db, `users/${auth.currentUser.uid}/history`, storyId);
            await setDoc(hRef, {
                progress: Math.floor(progress),
                updatedAt: serverTimestamp()
            }, { merge: true });
        } catch(e) {
            // Document might not exist if they just started
        }
    }, 3000); // Save every 3 seconds of activity
}

function loadChapterComments(storyId, chapterId) {
    const list = document.getElementById('chap-comment-list');
    const q = query(collection(db, `stories/${storyId}/chapters/${chapterId}/comments`), orderBy("createdAt", "desc"));
    
    onSnapshot(q, (snap) => {
        if (snap.empty) {
            list.innerHTML = `<p class="text-muted text-xs p-4 text-center">No discussion yet. Start the conversation!</p>`;
            return;
        }
        let html = '';
        snap.forEach(doc => {
            const data = doc.data();
            html += `
                <div style="display: flex; gap: 0.75rem; align-items: start; margin-bottom: 1rem;">
                    <a href="/author/${data.userId}" data-link style="width:32px; height:32px; border-radius: 50%; overflow:hidden; background: var(--bg-surface); flex-shrink: 0;">
                        <img src="${data.userPhoto || '/img/default-avatar.jpg'}" style="width: 100%; height: 100%; object-fit: cover;" onerror="this.src='/img/default-avatar.jpg'">
                    </a>
                    <div style="flex: 1; background: var(--bg-surface); border: 1px solid var(--border-color); padding: 0.75rem; border-radius: var(--radius-md);">
                        <a href="/author/${data.userId}" data-link style="font-weight: 800; font-size: 0.85rem; color: var(--primary); text-decoration: none;">${data.userName}</a>
                        <p style="font-size: 0.9rem; margin-top: 2px; color: var(--text-primary);">${data.text}</p>
                    </div>
                </div>
            `;
        });
        list.innerHTML = html;
    });
}
