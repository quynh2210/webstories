// js/pages/write.js
import { auth, db, storage } from '../config/firebase.js';
import { collection, addDoc, serverTimestamp, query, where, getDocs, doc, updateDoc, writeBatch, orderBy } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js';
import { ref, uploadBytes, getDownloadURL } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-storage.js';

export function renderWrite(container) {
    if (!auth.currentUser) {
        container.innerHTML = `
            <div class="auth-guard-container" style="max-width: 600px; margin: 80px auto; text-align: center; padding: 60px 40px; background: var(--bg-surface); border-radius: 32px; border: 1px solid var(--border-color); animation: fadeUp 0.6s ease;">
                <div style="width: 80px; height: 80px; background: var(--bg-hover); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 30px;">
                    <span class="material-symbols-outlined" style="font-size: 40px; color: var(--primary);">lock</span>
                </div>
                <h2 style="font-family: 'Merriweather', serif; font-size: 1.8rem; margin-bottom: 16px;">Turn Ideas into Reality</h2>
                <p class="text-muted" style="font-size: 1.1rem; line-height: 1.6; margin-bottom: 40px;">Sign in to start writing and sharing your stories with the community.</p>
                <div style="display: flex; gap: 16px; justify-content: center;">
                    <a href="/login" data-link class="btn btn-secondary" style="padding: 12px 32px; border-radius: 20px;">Log In</a>
                    <a href="/register" data-link class="btn btn-primary" style="padding: 12px 32px; border-radius: 20px;">Start Now</a>
                </div>
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <div class="write-container fade-up" style="max-width: 900px; margin: 0 auto; padding: 2rem 1rem;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-8); flex-wrap: wrap; gap: var(--space-4);">
                <h1 style="font-weight: 800; font-family: var(--font-reader); font-size: 2.2rem;">Author Dashboard</h1>
                <button class="btn btn-primary" id="btn-create-story" style="border-radius: var(--radius-full); padding: 12px 28px; box-shadow: 0 4px 12px rgba(99, 102, 241, 0.2);">
                    <span class="material-symbols-outlined" style="font-size: 20px;">edit_document</span> Create Story
                </button>
            </div>

            <!-- Dashboard Content -->
            <div id="write-dashboard-content">
                <div class="text-center w-100 py-4" id="dashboard-loading"><span class="material-symbols-outlined spin" style="color: var(--primary); font-size: 32px;">autorenew</span></div>
                <div id="dashboard-stories" style="display: none; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: var(--space-6);"></div>
                
                <div id="dashboard-empty" class="empty-state text-center" style="display: none; padding: 5rem 1rem; border: 2px dashed rgba(99, 102, 241, 0.3); border-radius: var(--radius-xl); background: linear-gradient(180deg, transparent, rgba(99,102,241,0.03));">
                    <div style="width: 80px; height: 80px; background: var(--bg-surface); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto; box-shadow: var(--shadow-md); margin-bottom: var(--space-5);">
                        <span class="material-symbols-outlined" style="font-size: 40px; color: var(--primary);">auto_awesome</span>
                    </div>
                    <h3 class="mt-4" style="font-weight: 800; font-size: 1.5rem;">Start a new journey</h3>
                    <p class="text-muted mt-3" style="max-width: 400px; margin: 0 auto; line-height: 1.6; text-align: center;">Where the best ideas converge. Start sharing your stories with the world.</p>
                </div>
            </div>

            <!-- Create Story Form Modal / Overlay (Hidden by default) -->
            <div id="create-story-overlay" style="display: none; position: fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.5); z-index: 1000; align-items:center; justify-content:center; padding: 1rem; overflow-y:auto; backdrop-filter: blur(4px);">
                <div style="background: var(--bg-surface); padding: 2.5rem; border-radius: var(--radius-xl); box-shadow: var(--shadow-lg); border: 1px solid var(--border-color); width: 100%; max-width: 600px; position: relative; margin: auto; animation: slideDownFade 0.3s ease;">
                    <button id="btn-close-modal" class="icon-btn" style="position: absolute; top: 1rem; right: 1rem;"><span class="material-symbols-outlined">close</span></button>
                    <h2 class="mb-6 text-center" style="font-weight: 800;">Create New Story</h2>
                    <form id="new-story-form">
                        <div style="display:flex; gap: 1rem; margin-bottom: 1.5rem; align-items: flex-start;">
                            <!-- Cover preview -->
                            <div style="width: 120px; flex-shrink: 0;">
                                <div id="cover-preview" style="width: 100%; aspect-ratio: 2/3; background: var(--bg-secondary); border-radius: var(--radius-md); border: 1px dashed var(--border-color); display:flex; align-items:center; justify-content:center; overflow:hidden; position:relative; cursor: pointer; transition: 0.2s;">
                                    <span class="material-symbols-outlined text-muted" style="font-size: 32px;" id="cover-icon">add_photo_alternate</span>
                                    <img id="cover-img" src="" style="width:100%; height:100%; object-fit:cover; display:none; position:absolute; top:0; left:0;">
                                </div>
                                <input type="file" id="story-cover-input" accept="image/png, image/jpeg, image/webp" style="display:none;">
                            </div>
                            
                            <div style="flex: 1;">
                                <div class="modern-input-group mb-3">
                                    <label>Story Title</label>
                                    <input type="text" id="story-title" required placeholder="Enter your story title">
                                </div>
                                <div class="modern-input-group m-0" style="margin-bottom:0;">
                                    <label>Tags (comma-separated)</label>
                                    <input type="text" id="story-tags" placeholder="Action, Romance, Fantasy...">
                                </div>
                            </div>
                        </div>

                        <div class="modern-input-group">
                            <label>Synopsis / Description</label>
                            <textarea id="story-desc" rows="4" required placeholder="Short introduction about your story..."></textarea>
                        </div>
                        
                        <div style="display: flex; gap: var(--space-3); justify-content: flex-end; margin-top: 2rem;">
                            <button type="button" class="btn btn-secondary" id="btn-cancel-create" style="padding: 10px 24px; border-radius: var(--radius-lg);">Cancel</button>
                            <button type="submit" class="btn btn-primary" style="padding: 10px 24px; border-radius: var(--radius-lg);">Publish Story</button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    `;

    // References
    const btnCreate = document.getElementById('btn-create-story');
    const overlay = document.getElementById('create-story-overlay');
    const btnClose = document.getElementById('btn-close-modal');
    const btnCancel = document.getElementById('btn-cancel-create');
    const newStoryForm = document.getElementById('new-story-form');
    
    // Cover Logic
    const coverPreview = document.getElementById('cover-preview');
    const btnUpload = document.getElementById('btn-trigger-upload');
    const coverInput = document.getElementById('story-cover-input');
    const coverImg = document.getElementById('cover-img');
    const coverIcon = document.getElementById('cover-icon');
    let coverFile = null;

    const triggerUpload = () => coverInput.click();
    coverPreview.addEventListener('click', triggerUpload);

    coverInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if(!file) return;

        // Validating size (Basic)
        if(file.size > 5 * 1024 * 1024) {
             if(window.showToast) window.showToast('Image acts up to 5MB.', 'error');
             return;
        }

        coverFile = file;
        const reader = new FileReader();
        reader.onload = (ev) => {
            coverImg.src = ev.target.result;
            coverImg.style.display = 'block';
            coverIcon.style.display = 'none';
        };
        reader.readAsDataURL(file);
    });

    // Form Modals
    const hideModal = () => { overlay.style.display = 'none'; };
    const showModal = () => { overlay.style.display = 'flex'; };

    btnCreate.addEventListener('click', () => {
        if (!auth.currentUser) {
            if(window.showToast) window.showToast("You need to log in to write stories!", "error");
            return window.appRouter.navigate('/login');
        }
        showModal();
    });

    btnClose.addEventListener('click', hideModal);
    btnCancel.addEventListener('click', hideModal);
    overlay.addEventListener('click', (e) => {
        if(e.target === overlay) hideModal();
    });

    // Dashboard Fetch Logic
    const loadDashboard = async () => {
        const user = auth.currentUser;
        if (!user) return; 

        const loading = document.getElementById('dashboard-loading');
        const empty = document.getElementById('dashboard-empty');
        const storiesGrid = document.getElementById('dashboard-stories');

        try {
            const q = query(collection(db, "stories"), where("authorId", "==", user.uid));
            const querySnapshot = await getDocs(q);
            let stories = [];
            querySnapshot.forEach(doc => stories.push({ id: doc.id, ...doc.data() }));

            loading.style.display = 'none';

            if (stories.length === 0) {
                empty.style.display = 'block';
                storiesGrid.style.display = 'none';
            } else {
                // Manual sort by order, then fallback to createdAt
                stories.sort((a, b) => {
                    const orderA = a.order ?? 999;
                    const orderB = b.order ?? 999;
                    if (orderA !== orderB) return orderA - orderB;
                    return (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0);
                });
                empty.style.display = 'none';
                storiesGrid.style.display = 'grid';
                
                let html = '';
                stories.forEach(story => {
                    const coverHtml = story.coverImage 
                        ? `<img src="${story.coverImage}" style="width:100%; height:100%; object-fit:cover; border-radius: var(--radius-sm);">`
                        : `<span class="material-symbols-outlined" style="color: var(--text-muted); opacity: 0.5; font-size: 32px;">image</span>`;

                    html += `
                        <a href="/editor/${story.id}" data-link class="story-item draggable-story" data-id="${story.id}" draggable="true" style="text-decoration:none; color:inherit; display: flex; gap: var(--space-4); padding: 1.5rem; border: 1px solid var(--border-color); border-radius: var(--radius-xl); align-items: start; background: var(--bg-surface); transition: all 0.3s ease; box-shadow: var(--shadow-sm); position: relative; overflow: hidden; cursor: grab;">
                            <div style="position: absolute; top: 0; left: 0; width: 4px; height: 100%; background: var(--grad-primary); opacity: 0.8;"></div>
                            <div style="width: 90px; height: 135px; flex-shrink: 0; background: var(--bg-hover); border-radius: var(--radius-md); display:flex; align-items:center; justify-content:center; box-shadow: var(--shadow-sm); overflow:hidden;">
                                ${coverHtml}
                            </div>
                            <div style="flex: 1; display:flex; flex-direction:column; justify-content: space-between; height: 100%;">
                                <div>
                                    <h4 style="font-weight: 800; margin-bottom: 6px; font-size: 1.25rem; line-height: 1.3; color: var(--text-primary); transition: color 0.2s;">${story.title}</h4>
                                    <p class="text-sm text-muted mb-2" style="display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; opacity: 0.8; line-height: 1.6;">${story.description || 'No description provided. Click here to edit story settings.'}</p>
                                </div>
                                <div style="display:flex; justify-content: space-between; align-items: center; margin-top: auto; padding-top: 12px;">
                                    <div class="text-xs" style="font-weight: 600; padding:5px 20px; background: var(--bg-hover); border-radius: var(--radius-full); color: var(--text-secondary);">
                                         <span style="text-transform: capitalize; color: ${story.status==='published'?'var(--success)':'var(--warning)'};">${story.status}</span>
                                    </div>
                                    <div class="text-xs text-primary" style="font-weight: 700; display:flex; align-items:center; gap: 4px; opacity: 0.8;">
                                        Edit <span class="material-symbols-outlined" style="font-size: 16px;">arrow_forward</span>
                                    </div>
                                </div>
                            </div>
                        </a>
                    `;
                });
                storiesGrid.innerHTML = html;

                // Drag and Drop implementation
                let dragSrcEl = null;

                const items = storiesGrid.querySelectorAll('.draggable-story');
                items.forEach(el => {
                    el.addEventListener('dragstart', (e) => {
                        dragSrcEl = el;
                        el.style.opacity = '0.4';
                        e.dataTransfer.effectAllowed = 'move';
                    });
                    el.addEventListener('dragover', (e) => { e.preventDefault(); return false; });
                    el.addEventListener('dragend', () => { el.style.opacity = '1'; });
                    el.addEventListener('drop', async (e) => {
                        e.stopPropagation();
                        if (dragSrcEl !== el) {
                            const draggedId = dragSrcEl.getAttribute('data-id');
                            const targetId = el.getAttribute('data-id');
                            
                            const draggedIdx = stories.findIndex(s => s.id === draggedId);
                            const targetIdx = stories.findIndex(s => s.id === targetId);
                            
                            const [item] = stories.splice(draggedIdx, 1);
                            stories.splice(targetIdx, 0, item);
                            
                            // Re-assign order locally
                            stories.forEach((s, idx) => s.order = idx + 1);
                            
                            // Batch update in Firestore
                            try {
                                const batch = writeBatch(db);
                                stories.forEach(s => {
                                    batch.update(doc(db, "stories", s.id), { order: s.order });
                                });
                                await batch.commit();
                                if(window.showToast) window.showToast("Story order updated.");
                                loadDashboard(); // refresh to ensure sync
                            } catch(err) {
                                console.error(err);
                                if(window.showToast) window.showToast("Failed to save order", "error");
                            }
                        }
                        return false;
                    });
                });
            }
        } catch (error) {
            console.error("Dashboard fetch error:", error);
            if(window.showToast) window.showToast("Failed to load your stories", "error");
        }
    };

    if (auth.currentUser) {
        loadDashboard();
    } else {
        setTimeout(() => { if(auth.currentUser) loadDashboard(); }, 1500);
    }

    newStoryForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!auth.currentUser) return;

        const title = document.getElementById('story-title').value;
        const desc = document.getElementById('story-desc').value;
        const tagsInput = document.getElementById('story-tags').value;
        const tags = tagsInput.split(',').map(t => t.trim()).filter(t => t);

        const submitBtn = newStoryForm.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.textContent = 'Publishing...';

        try {
            let coverURL = null;
            if (coverFile) {
                const storageRef = ref(storage, `covers/${auth.currentUser.uid}/${Date.now()}_cover`);
                const snapshot = await uploadBytes(storageRef, coverFile);
                coverURL = await getDownloadURL(snapshot.ref);
            }

            const docRef = await addDoc(collection(db, "stories"), {
                authorId: auth.currentUser.uid,
                authorName: window.currentUser?.displayName || 'Author',
                title: title,
                slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, ''),
                description: desc,
                tags: tags,
                coverImage: coverURL,
                status: 'draft',
                visibility: 'public',
                sourceType: 'user',
                viewCount: 0,
                bookmarkCount: 0,
                chapterCount: 0,
                order: 1, // default to top of list
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp()
            });

            // Auto-create Chapter 1 Draft inside subcollection
            await addDoc(collection(db, `stories/${docRef.id}/chapters`), {
                order: 1,
                title: 'Chapter 1',
                content: '',
                status: 'draft',
                createdAt: serverTimestamp()
            });

            if(window.showToast) window.showToast('Story created successfully!');
            hideModal();
            newStoryForm.reset();
            coverFile = null;
            coverImg.src = '';
            coverImg.style.display = 'none';
            coverIcon.style.display = 'block';

            // Navigate to editor
            window.appRouter.navigate('/editor/' + docRef.id);

        } catch (error) {
            console.error("Error creating story:", error);
            if(window.showToast) window.showToast("Error: " + error.message, "error");
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Publish Story';
        }
    });
}
