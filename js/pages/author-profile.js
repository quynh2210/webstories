// js/pages/author-profile.js
import { db } from '../config/firebase.js';
import { doc, getDoc, collection, query, where, getDocs } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js';

export async function renderAuthorProfile(container, renderPath) {
    const authorId = renderPath.split('/')[2];
    if (!authorId) return window.appRouter.navigate('/');

    container.innerHTML = `
        <div class="author-profile-container fade-up" style="max-width: 900px; margin: 0 auto; padding: 3rem 1rem;">
            <div id="author-loading" class="text-center py-20">
                <span class="material-symbols-outlined spin" style="font-size: 48px; color: var(--primary);">autorenew</span>
            </div>
            <div id="author-content" style="display: none;"></div>
        </div>
    `;

    const content = document.getElementById('author-content');
    const loading = document.getElementById('author-loading');

    try {
        // Fetch Author Info
        const userSnap = await getDoc(doc(db, "users", authorId));
        if (!userSnap.exists()) throw new Error("Author not found");
        const userData = userSnap.data();

        // Fetch Published Works
        const storiesQuery = query(collection(db, "stories"), where("authorId", "==", authorId), where("status", "==", "published"));
        const storiesSnap = await getDocs(storiesQuery);
        const stories = [];
        storiesSnap.forEach(d => stories.push({ id: d.id, ...d.data() }));

        loading.style.display = 'none';
        content.style.display = 'block';

        content.innerHTML = `
            <div class="author-header" style="text-align: center; margin-bottom: 4rem;">
                <div style="width: 120px; height: 120px; margin: 0 auto 1.5rem; border-radius: 50%; overflow: hidden; border: 4px solid white; box-shadow: var(--shadow-md);">
                    <img src="${userData.photoURL || 'https://via.placeholder.com/120'}" style="width:100%; height:100%; object-fit:cover;">
                </div>
                <h1 style="font-size: 2rem; font-weight: 800; margin-bottom: 0.5rem;">${userData.displayName || 'Anonymous Author'}</h1>
                <p style="color: var(--text-muted); font-size: 0.95rem; max-width: 500px; margin: 0 auto;">${userData.bio || 'This author has not added a bio yet.'}</p>
                <div style="display: flex; justify-content: center; gap: 2rem; margin-top: 2rem;">
                    <div style="text-align: center;"><div style="font-weight: 800; font-size: 1.2rem;">${stories.length}</div><div style="font-size: 0.8rem; color: var(--text-muted);">Works</div></div>
                    <div style="text-align: center;"><div style="font-weight: 800; font-size: 1.2rem;">0</div><div style="font-size: 0.8rem; color: var(--text-muted);">Followers</div></div>
                </div>
            </div>

            <h2 style="font-size: 1.5rem; font-weight: 800; margin-bottom: 2rem;">Published Works</h2>
            <div class="story-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: var(--space-6);">
                ${stories.map(story => `
                    <a href="/story/${story.id}" class="story-card" data-link>
                        <div style="aspect-ratio: 2/3; overflow: hidden; border-radius: var(--radius-lg); background: var(--bg-hover); box-shadow: var(--shadow-sm);">
                            <img src="${story.coverImage || 'https://via.placeholder.com/160x240?text=No+Cover'}" style="width:100%; height:100%; object-fit:cover;" loading="lazy">
                        </div>
                        <div class="info" style="padding-top: 10px;">
                            <span class="title" style="font-weight: 700; font-size: 0.95rem;">${story.title}</span>
                            <div style="font-size: 0.8rem; color: var(--text-muted); display: flex; align-items: center; gap: 4px; margin-top: 4px;">
                                <span class="material-symbols-outlined" style="font-size: 14px;">visibility</span> ${story.viewCount || 0}
                            </div>
                        </div>
                    </a>
                `).join('')}
            </div>
            ${stories.length === 0 ? '<p class="text-center text-muted">No published stories yet.</p>' : ''}
        `;
    } catch (e) {
        console.error(e);
        loading.innerHTML = `<div class="text-danger">Failed to load author profile.</div>`;
    }
}
