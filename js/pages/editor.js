// js/pages/editor.js
import { auth, db, storage } from '../config/firebase.js';
import { doc, getDoc, collection, getDocs, updateDoc, addDoc, deleteDoc, serverTimestamp, query, orderBy, writeBatch } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js';
import { ref, uploadBytes, getDownloadURL } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-storage.js';

export function renderEditor(container, path) {
    const storyId = path.split('/')[2];
    if(!storyId) return window.appRouter.navigate('/write');

    container.innerHTML = `
        <div class="editor-layout fade-up" style="display: flex; height: calc(100vh - 60px); width: 100%; margin: 0; overflow: hidden; background: var(--bg-body);">
            
            <!-- Sidebar: Chapter List -->
            <div id="editor-sidebar" style="width: 300px; border-right: 1px solid var(--border-color); display: flex; flex-direction: column; background: var(--bg-surface); flex-shrink: 0; transition: margin-left 0.3s cubic-bezier(0.4, 0, 0.2, 1); z-index: 20;">
                <div style="padding: 1rem; border-bottom: 1px solid var(--border-color); display: flex; justify-content: space-between; align-items: center; background: linear-gradient(145deg, var(--bg-surface), rgba(99, 102, 241, 0.05));">
                    <a href="/write" data-link class="icon-btn text-muted" title="Back to Dashboard"><span class="material-symbols-outlined">arrow_back</span></a>
                    <h3 style="font-size: 0.95rem; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 160px; color: var(--primary);" id="editor-story-title">Loading...</h3>
                    <button class="icon-btn text-primary" id="btn-story-settings" title="Story Settings"><span class="material-symbols-outlined">settings</span></button>
                </div>
                
                <div style="padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--border-color);">
                    <span style="font-size: 0.85rem; font-weight: 700; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px;">Chapters</span>
                    <button class="icon-btn text-primary" id="btn-add-chapter" title="Add Chapter" style="width: 28px; height: 28px; background: var(--primary-light);"><span class="material-symbols-outlined" style="font-size: 18px;">add</span></button>
                </div>

                <div id="chapter-list-container" style="flex: 1; overflow-y: auto; padding: 0;">
                    <div class="text-center py-4"><span class="material-symbols-outlined spin text-muted">autorenew</span></div>
                </div>
            </div>

            <!-- Main Content: Text Editor -->
            <div id="editor-main" style="flex: 1; display: flex; flex-direction: column; position: relative; background: var(--bg-body);">
                
                <!-- Toolbar for Main Area -->
                <div style="padding: 0.5rem 1rem; border-bottom: 1px solid var(--border-color); display: flex; justify-content: space-between; align-items: center; background: var(--bg-surface);">
                    <div style="display:flex; gap: 8px;">
                        <button class="icon-btn text-muted" id="btn-toggle-sidebar" title="Toggle Sidebar">
                            <span class="material-symbols-outlined">menu_open</span>
                        </button>
                    </div>
                    
                    <div style="display:flex; align-items:center; gap: 12px;">
                         <div style="display:flex; gap: 2px; padding: 4px; background: var(--bg-secondary); border-radius: 8px;">
                            <button id="btn-editor-font-decrease" class="icon-btn" style="width:30px; height:30px;"><span class="material-symbols-outlined" style="font-size:18px;">text_decrease</span></button>
                            <button id="btn-editor-font-increase" class="icon-btn" style="width:30px; height:30px;"><span class="material-symbols-outlined" style="font-size:18px;">text_increase</span></button>
                         </div>
                         <div style="font-size: 0.75rem; font-weight: 700; color: var(--text-muted); opacity: 0.5; text-transform: uppercase;">Draft Mode</div> 
                    </div>
                </div>

                <!-- Empty State -->
                <div id="editor-empty" style="position: absolute; top:60px; left:0; right:0; bottom:0; display:flex; flex-direction: column; align-items: center; justify-content: center; background: var(--bg-body); z-index: 10;">
                    <span class="material-symbols-outlined text-muted" style="font-size: 72px; opacity:0.1; margin-bottom: 1rem;">edit_note</span>
                    <p class="text-muted" style="font-weight: 500; font-size: 1.1rem;">Select a chapter or add a new one to begin.</p>
                </div>

                <!-- Active Editor Area -->
                <div id="editor-active" style="display: none; flex: 1; flex-direction: column; overflow: hidden; position: relative;">
                    <div style="padding: 1.5rem 0 1rem; margin: 0 2rem; border-bottom: 1px dashed var(--border-color); display: flex; justify-content: space-between; align-items: flex-end;">
                        <input type="text" id="chapter-title-input" style="font-size: 1.6rem; font-weight: 800; border: none; outline: none; background: transparent; width: 100%; color: var(--text-primary); margin: 0;" placeholder="Chapter Title">
                        
                        <div style="display:flex; gap: 1rem; align-items: center;">
                            <span id="save-status" class="text-xs" style="color: var(--success); font-weight: 600; transition: opacity 0.3s; opacity: 0;">Saved</span>
                            <button class="btn btn-primary" id="btn-publish-chapter" style="padding: 6px 16px; border-radius: var(--radius-full);">Publish</button>
                            <button class="icon-btn text-danger" id="btn-delete-chapter" title="Delete Chapter"><span class="material-symbols-outlined">delete_forever</span></button>
                        </div>
                    </div>

                    <div style="flex: 1; padding: 0; overflow-y: auto; background: var(--bg-body); display: flex; justify-content: center;">
                        <textarea id="chapter-content-input" style="width: 100%; height: 100%; min-height: 50vh; padding: 2rem 3rem 10rem; resize: none; border: none; outline: none; background: transparent; font-family: var(--font-reader); font-size: 1.15rem; line-height: 1.8; color: var(--text-primary);" placeholder="Type your story here..."></textarea>
                    </div>
                </div>
            </div>
            
            <!-- Global Story Settings Modal -->
            <div id="story-settings-modal" style="display: none; position: fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.5); z-index: 9999; align-items:center; justify-content:center; padding: 1rem; backdrop-filter: blur(4px);">
                <div style="background: var(--bg-surface); padding: 2.5rem; border-radius: var(--radius-xl); box-shadow: var(--shadow-lg); width: 100%; max-width: 500px; position: relative;">
                    <h2 class="mb-5 text-center" style="font-weight: 800;">Story Settings</h2>
                    <form id="story-settings-form">
                        <div style="display:flex; gap: 1.5rem; margin-bottom: 2rem; align-items: flex-start;">
                            <div style="width: 120px; flex-shrink: 0;">
                                <div id="settings-cover-preview" style="width: 100%; aspect-ratio: 2/3; background: var(--bg-secondary); border-radius: var(--radius-md); border: 1px dashed var(--border-color); display:flex; align-items:center; justify-content:center; overflow:hidden; position:relative; cursor: pointer;">
                                    <span class="material-symbols-outlined text-muted" style="font-size: 32px;" id="settings-cover-icon">add_photo_alternate</span>
                                    <img id="settings-cover-img" src="" style="width:100%; height:100%; object-fit:cover; display:none; position:absolute; top:0; left:0;">
                                </div>
                                <input type="file" id="settings-cover-input" accept="image/png, image/jpeg, image/webp" style="display:none;">
                            </div>
                            <div style="flex: 1;">
                                <div class="modern-input-group mb-3">
                                    <label>Story Title</label>
                                    <input type="text" id="settings-title" required>
                                </div>
                                <div class="modern-input-group">
                                    <label>Tags (comma-separated)</label>
                                    <input type="text" id="settings-tags" placeholder="Action, Fantasy...">
                                </div>
                            </div>
                        </div>
                        <div class="modern-input-group mb-3">
                            <label>Global Status</label>
                            <select id="settings-status" style="width: 100%; padding: 12px; background: var(--bg-secondary); border: 2px solid transparent; border-radius: var(--radius-lg); font-weight: 600; outline: none; color: var(--text-primary);">
                                <option value="draft">Draft (Hidden)</option>
                                <option value="published">Published (Public)</option>
                            </select>
                        </div>
                        <div class="modern-input-group mb-3">
                            <label>Bio / Description</label>
                            <textarea id="settings-desc" rows="4" required></textarea>
                        </div>
                        <div style="margin-bottom: 2rem; display: flex; align-items: center; gap: 10px; background: var(--bg-secondary); padding: 12px; border-radius: var(--radius-lg);">
                            <input type="checkbox" id="settings-completed" style="width: 20px; height: 20px; cursor: pointer;">
                            <label for="settings-completed" style="cursor: pointer; font-weight: 700;">Mark as Completed</label>
                        </div>
                        <div style="display: flex; gap: 10px; justify-content: space-between; margin-top: 2rem;">
                             <button type="button" class="btn btn-secondary" id="btn-delete-story" style="color: var(--danger); background: var(--danger-light); border:none;"><span class="material-symbols-outlined" style="font-size:18px;">delete</span> Delete Story</button>
                             <div style="display:flex; gap: 10px;">
                                <button type="button" class="btn btn-secondary" id="btn-close-settings">Cancel</button>
                                <button type="submit" class="btn btn-primary" id="btn-save-settings">Save</button>
                             </div>
                        </div>
                    </form>
                </div>
            </div>
        </div>

        <style>
            @media (max-width: 768px) {
                #editor-sidebar { position: absolute; height: calc(100vh - 60px); z-index: 50; box-shadow: var(--shadow-lg); }
                .sidebar-collapsed { margin-left: -316px; }
            }
            @media (min-width: 769px) {
                .sidebar-collapsed { margin-left: -300px; }
            }
            
            .chapter-list-item {
                user-select: none;
            }
            .chapter-list-item.dragging {
                opacity: 0.5;
                background: var(--bg-secondary) !important;
            }
            .chapter-list-item.drag-over {
                border-top: 2px solid var(--primary) !important;
                background: linear-gradient(180deg, var(--primary-light), transparent);
            }
        </style>
    `;

    // DOM Elements - Sidebar & Toggle
    const sidebar = document.getElementById('editor-sidebar');
    const btnToggleSidebar = document.getElementById('btn-toggle-sidebar');
    const toggleIcon = btnToggleSidebar.querySelector('span');
    const textarea = document.getElementById('chapter-content-input');
    
    // Editor Font Size Persistence
    let editorFontSize = parseFloat(localStorage.getItem('editor-font-size') || '1.15');
    if (textarea) textarea.style.fontSize = editorFontSize + 'rem';

    document.getElementById('btn-editor-font-decrease').addEventListener('click', () => {
        editorFontSize = Math.max(0.8, editorFontSize - 0.1);
        textarea.style.fontSize = editorFontSize + 'rem';
        localStorage.setItem('editor-font-size', editorFontSize.toString());
    });
    document.getElementById('btn-editor-font-increase').addEventListener('click', () => {
        editorFontSize = Math.min(2.0, editorFontSize + 0.1);
        textarea.style.fontSize = editorFontSize + 'rem';
        localStorage.setItem('editor-font-size', editorFontSize.toString());
    });

    btnToggleSidebar.addEventListener('click', () => {
        sidebar.classList.toggle('sidebar-collapsed');
        if(sidebar.classList.contains('sidebar-collapsed')){
            toggleIcon.textContent = 'menu';
        } else {
            toggleIcon.textContent = 'menu_open';
        }
    });

    if(window.innerWidth <= 768) {
        sidebar.classList.add('sidebar-collapsed');
        toggleIcon.textContent = 'menu';
    }

    // Modal References
    const settingsModal = document.getElementById('story-settings-modal');
    const btnStorySettings = document.getElementById('btn-story-settings');
    const btnCloseSettings = document.getElementById('btn-close-settings');
    const storySettingsForm = document.getElementById('story-settings-form');
    
    // Form Inputs
    const setTit = document.getElementById('settings-title');
    const setStatus = document.getElementById('settings-status');
    const setDesc = document.getElementById('settings-desc');
    const setTags = document.getElementById('settings-tags');
    const setCompleted = document.getElementById('settings-completed');
    
    // Cover Elements
    const setCoverPry = document.getElementById('settings-cover-preview');
    const setCoverInp = document.getElementById('settings-cover-input');
    const setCoverImg = document.getElementById('settings-cover-img');
    const setCoverIco = document.getElementById('settings-cover-icon');
    let newCoverFile = null;

    const triggerSetUpload = () => setCoverInp.click();
    setCoverPry.addEventListener('click', triggerSetUpload);

    setCoverInp.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if(!file) return;
        
        if(file.size > 5 * 1024 * 1024) {
            if(window.showToast) window.showToast('Image too large (>5MB).', 'error');
            return;
        }

        newCoverFile = file;
        const reader = new FileReader();
        reader.onload = (ev) => {
            setCoverImg.src = ev.target.result;
            setCoverImg.style.display = 'block';
            setCoverIco.style.display = 'none';
        };
        reader.readAsDataURL(file);
    });

    btnStorySettings.addEventListener('click', () => {
        if(!currentStory) return;
        setTit.value = currentStory.title || '';
        setStatus.value = currentStory.status || 'draft';
        setDesc.value = currentStory.description || '';
        setTags.value = currentStory.tags ? currentStory.tags.join(', ') : '';
        setCompleted.checked = currentStory.isCompleted || false;
        
        if(currentStory.coverImage) {
            setCoverImg.src = currentStory.coverImage;
            setCoverImg.style.display = 'block';
            setCoverIco.style.display = 'none';
        } else {
            setCoverImg.style.display = 'none';
            setCoverIco.style.display = 'block';
        }
        newCoverFile = null;
        settingsModal.style.display = 'flex';
    });

    btnCloseSettings.addEventListener('click', () => { settingsModal.style.display = 'none'; });
    settingsModal.addEventListener('click', (e) => { if(e.target === settingsModal) settingsModal.style.display = 'none'; });

    // Other DOM Lookups
    const storyTitleEl = document.getElementById('editor-story-title');
    const chapterListCont = document.getElementById('chapter-list-container');
    const emptyState = document.getElementById('editor-empty');
    const activeEditor = document.getElementById('editor-active');
    
    const chapterTitleInput = document.getElementById('chapter-title-input');
    const chapterContentInput = document.getElementById('chapter-content-input');
    const saveStatus = document.getElementById('save-status');
    
    const btnAddChapter = document.getElementById('btn-add-chapter');
    const btnDeleteStory = document.getElementById('btn-delete-story');
    const btnPublishChapter = document.getElementById('btn-publish-chapter');
    const btnDeleteChapter = document.getElementById('btn-delete-chapter');

    let currentStory = null;
    let chapters = [];
    let currentChapterId = null;
    let saveTimeout = null;

    // Load Data
    const loadStoryData = async () => {
        try {
            const storyRef = doc(db, "stories", storyId);
            const storySnap = await getDoc(storyRef);

            if (!storySnap.exists()) {
                if(window.showToast) window.showToast("Story not found", "error");
                return window.appRouter.navigate('/write');
            }

            currentStory = storySnap.data();
            if(!auth.currentUser || currentStory.authorId !== auth.currentUser.uid) {
                if(window.showToast) window.showToast("Unauthorized", "error");
                return window.appRouter.navigate('/');
            }

            storyTitleEl.textContent = currentStory.title;
            await loadChapters();
        } catch(e) {
            console.error(e);
            if(window.showToast) window.showToast("Failed to load editor", "error");
        }
    };

    const loadChapters = async () => {
        try {
            const q = query(collection(db, `stories/${storyId}/chapters`), orderBy("order", "asc"));
            const snap = await getDocs(q);
            chapters = [];
            snap.forEach(doc => chapters.push({id: doc.id, ...doc.data()}));
            
            renderChapterList();
        } catch(e) {
            console.error("Load chapters error", e);
        }
    };

    let dragSrcEl = null;

    const handleDragStart = (e) => {
        dragSrcEl = e.currentTarget;
        e.currentTarget.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/html', e.currentTarget.innerHTML);
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        const target = e.currentTarget;
        if(target !== dragSrcEl) {
            target.classList.add('drag-over');
        }
        return false;
    };

    const handleDragLeave = (e) => {
        e.currentTarget.classList.remove('drag-over');
    };

    const handleDrop = async (e) => {
        e.stopPropagation();
        const target = e.currentTarget;
        target.classList.remove('drag-over');
        
        if (dragSrcEl !== target) {
            const draggedId = dragSrcEl.getAttribute('data-id');
            const targetId = target.getAttribute('data-id');
            
            // Reorder array array
            const draggedIdx = chapters.findIndex(c => c.id === draggedId);
            const targetIdx = chapters.findIndex(c => c.id === targetId);
            
            const [item] = chapters.splice(draggedIdx, 1);
            chapters.splice(targetIdx, 0, item);
            
            // Re-assign order metadata locally
            chapters.forEach((chap, idx) => {
                chap.order = idx + 1;
            });
            
            renderChapterList(); // Visually update immediately
            
            // Sync to Firestore via writeBatch
            try {
                const batch = writeBatch(db);
                chapters.forEach(chap => {
                    const ref = doc(db, `stories/${storyId}/chapters`, chap.id);
                    batch.update(ref, { order: chap.order });
                });
                await batch.commit();
                if(window.showToast) window.showToast('Chapter order saved.', 'success');
            } catch(err) {
                console.error(err);
                if(window.showToast) window.showToast('Error syncing order.', 'error');
            }
        }
        return false;
    };

    const handleDragEnd = (e) => {
        e.currentTarget.classList.remove('dragging');
        chapterListCont.querySelectorAll('.chapter-list-item').forEach(el => {
            el.classList.remove('drag-over');
        });
    };

    const renderChapterList = () => {
        if(chapters.length === 0) {
            chapterListCont.innerHTML = `<div class="text-center p-4 text-muted text-sm">No chapters yet. Add one!</div>`;
            return;
        }

        let html = '';
        chapters.forEach((chap, idx) => {
            const activeStr = chap.id === currentChapterId ? 'border-left: 3px solid var(--primary); background: var(--bg-hover);' : 'border-left: 3px solid transparent;';
            const statusBadge = chap.status === 'published' 
                ? `<span style="width: 8px; height: 8px; border-radius: 50%; background: var(--success); display: inline-block;"></span>`
                : `<span style="width: 8px; height: 8px; border-radius: 50%; background: var(--warning); display: inline-block;" title="Draft"></span>`;

            html += `
                <div class="chapter-list-item" data-id="${chap.id}" draggable="true" style="padding: 12px 16px; cursor: grab; ${activeStr} display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--border-color); transition: 0.1s;">
                    <div style="font-weight: 600; font-size: 0.95rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 75%; display: flex; align-items:center; gap: 8px; color: var(--text-primary);">
                        <span class="material-symbols-outlined text-muted" style="font-size: 16px; opacity:0.5;">drag_indicator</span>
                        ${chap.title || 'Untitled'}
                    </div>
                    ${statusBadge}
                </div>
            `;
        });
        chapterListCont.innerHTML = html;

        // Attach clicks and Drag events
        chapterListCont.querySelectorAll('.chapter-list-item').forEach(el => {
            el.addEventListener('click', (e) => {
                openChapter(el.getAttribute('data-id'));
            });
            el.addEventListener('dragstart', handleDragStart);
            el.addEventListener('dragenter', handleDragOver);
            el.addEventListener('dragover', handleDragOver);
            el.addEventListener('dragleave', handleDragLeave);
            el.addEventListener('drop', handleDrop);
            el.addEventListener('dragend', handleDragEnd);
        });
    };

    const openChapter = (id) => {
        const chap = chapters.find(c => c.id === id);
        if(!chap) return;

        currentChapterId = id;
        renderChapterList(); // to update active state

        chapterTitleInput.value = chap.title || '';
        chapterContentInput.value = chap.content || '';
        
        btnPublishChapter.textContent = chap.status === 'published' ? 'Unpublish' : 'Publish';
        btnPublishChapter.className = chap.status === 'published' ? 'btn btn-secondary' : 'btn btn-primary';

        emptyState.style.display = 'none';
        activeEditor.style.display = 'flex';

        // Auto close sidebar on mobile when chapter picked
        if(window.innerWidth <= 768) {
            sidebar.classList.add('sidebar-collapsed');
            toggleIcon.textContent = 'menu';
        }
    };

    // Auto-save logic
    const saveChapter = async () => {
        if(!currentChapterId) return;

        saveStatus.textContent = "Saving...";
        saveStatus.style.opacity = "1";
        saveStatus.style.color = "var(--text-muted)";

        const chapRef = doc(db, `stories/${storyId}/chapters`, currentChapterId);
        try {
            await updateDoc(chapRef, {
                title: chapterTitleInput.value,
                content: chapterContentInput.value,
                updatedAt: serverTimestamp()
            });
            
            const chap = chapters.find(c => c.id === currentChapterId);
            if(chap) {
                chap.title = chapterTitleInput.value;
                chap.content = chapterContentInput.value;
            }

            saveStatus.textContent = "Saved";
            saveStatus.style.color = "var(--success)";
            setTimeout(() => { saveStatus.style.opacity = "0"; renderChapterList(); }, 1500);

        } catch (e) {
            console.error(e);
            saveStatus.textContent = "Error saving";
            saveStatus.style.color = "var(--danger)";
        }
    };

    const debounceSave = () => {
        saveStatus.textContent = "Typing...";
        saveStatus.style.opacity = "1";
        saveStatus.style.color = "var(--text-muted)";
        if(saveTimeout) clearTimeout(saveTimeout);
        saveTimeout = setTimeout(saveChapter, 1200);
    };

    chapterTitleInput.addEventListener('input', debounceSave);
    chapterContentInput.addEventListener('input', debounceSave);

    // Save Story Settings Global
    storySettingsForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const subBtn = storySettingsForm.querySelector('button[type="submit"]');
        subBtn.textContent = 'Saving...';
        subBtn.disabled = true;

        const tagsInput = setTags.value;
        const tags = tagsInput.split(',').map(t => t.trim()).filter(t => t);

        try {
            const updateData = {
                title: setTit.value,
                status: setStatus.value,
                description: setDesc.value,
                isCompleted: setCompleted.checked,
                tags: tags,
                updatedAt: serverTimestamp()
            };

            if(newCoverFile) {
                const storageRef = ref(storage, `covers/${auth.currentUser.uid}/${Date.now()}_cover`);
                const snapshot = await uploadBytes(storageRef, newCoverFile);
                const coverURL = await getDownloadURL(snapshot.ref);
                updateData.coverImage = coverURL;
                currentStory.coverImage = coverURL;
            }

            await updateDoc(doc(db, "stories", storyId), updateData);

            currentStory.title = setTit.value;
            currentStory.status = setStatus.value;
            currentStory.description = setDesc.value;
            currentStory.isCompleted = setCompleted.checked;
            currentStory.tags = tags;
            
            storyTitleEl.textContent = setTit.value;
            if(window.showToast) window.showToast('Story settings saved globally.');
            settingsModal.style.display = 'none';

        } catch(err) {
            console.error(err);
            if(window.showToast) window.showToast('Error saving settings', 'error');
        } finally {
            subBtn.textContent = 'Save';
            subBtn.disabled = false;
        }
    });

    // Add Chapter
    btnAddChapter.addEventListener('click', async () => {
        try {
            const nextOrder = chapters.length + 1;
            const docRef = await addDoc(collection(db, `stories/${storyId}/chapters`), {
                order: nextOrder,
                title: 'New Chapter ' + nextOrder,
                content: '',
                status: 'draft',
                createdAt: serverTimestamp()
            });
            await loadChapters();
            openChapter(docRef.id);
            if(window.showToast) window.showToast('New chapter created');

            // Update local chapter count tracking
            await updateDoc(doc(db, "stories", storyId), {
                chapterCount: nextOrder
            });

        } catch(e) {
            console.error(e);
            if(window.showToast) window.showToast('Failed to create chapter', 'error');
        }
    });

    // Delete Chapter
    btnDeleteChapter.addEventListener('click', async () => {
        if(!currentChapterId) return;
        if(!confirm("Are you sure you want to delete this chapter? This cannot be undone.")) return;

        try {
            await deleteDoc(doc(db, `stories/${storyId}/chapters`, currentChapterId));
            currentChapterId = null;
            emptyState.style.display = 'flex';
            activeEditor.style.display = 'none';
            await loadChapters();
            if(window.showToast) window.showToast("Chapter deleted");

            await updateDoc(doc(db, "stories", storyId), { chapterCount: chapters.length });
        } catch(e) {
            console.error(e);
            if(window.showToast) window.showToast("Failed to delete chapter", "error");
        }
    });

    // Toggle Publish Status Local
    btnPublishChapter.addEventListener('click', async () => {
        if(!currentChapterId) return;
        const chap = chapters.find(c => c.id === currentChapterId);
        if(!chap) return;

        const newStatus = chap.status === 'published' ? 'draft' : 'published';
        
        try {
            await updateDoc(doc(db, `stories/${storyId}/chapters`, currentChapterId), { status: newStatus });
            chap.status = newStatus;
            btnPublishChapter.textContent = newStatus === 'published' ? 'Unpublish' : 'Publish';
            btnPublishChapter.className = newStatus === 'published' ? 'btn btn-secondary' : 'btn btn-primary';
            renderChapterList();
            if(window.showToast) window.showToast(`Chapter marked as ${newStatus}!`);

            if (newStatus === 'published') {
                const { NOTIFICATION_SERVICE } = await import('../services/notification-service.js');
                const subsSnap = await getDocs(collection(db, `stories/${storyId}/subscribers`));
                const storyDoc = await getDoc(doc(db, "stories", storyId));
                const sData = storyDoc.data();
                
                subsSnap.forEach(subDoc => {
                    const subUid = subDoc.id;
                    if (subUid !== auth.currentUser.uid) {
                        NOTIFICATION_SERVICE.notify(subUid, {
                            type: 'new_chapter',
                            title: 'Story Updated!',
                            message: `"${sData.title}" has a new chapter: "${chap.title}"`,
                            link: `/read/${storyId}/${currentChapterId}`,
                            fromUid: auth.currentUser.uid,
                            fromName: auth.currentUser.displayName || 'Author'
                        });
                    }
                });
            }
        } catch(e) {
            console.error(e);
            if(window.showToast) window.showToast("Failed to change status", "error");
        }
    });

    // Delete FULL Story
    btnDeleteStory.addEventListener('click', async () => {
        if(!confirm("Are you absolutely sure you want to DELETE THIS ENTIRE STORY? This will wipe all chapters permanently!")) return;
        
        try {
            if(window.showToast) window.showToast("Deleting story...", "info");
            
            // Delete all chapters first
            const chaptersSnap = await getDocs(collection(db, `stories/${storyId}/chapters`));
            if (!chaptersSnap.empty) {
                const batch = writeBatch(db);
                chaptersSnap.forEach(chap => {
                    batch.delete(doc(db, `stories/${storyId}/chapters`, chap.id));
                });
                await batch.commit();
            }

            // Delete story doc
            await deleteDoc(doc(db, "stories", storyId));
            
            if(window.showToast) window.showToast("Story deleted successfully");
            window.appRouter.navigate('/write');
        } catch (e) {
            console.error(e);
            if(window.showToast) window.showToast("Delete failed", "error");
        }
    });

    // Initialize
    if (auth.currentUser) {
        loadStoryData();
    } else {
        setTimeout(() => { if(auth.currentUser) loadStoryData(); }, 1500);
    }
}
