import { apiService } from '../services/api.js';
import { db } from '../config/firebase.js';
import { collection, query, where, getDocs, limit, orderBy } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js';
import { FEATURED_STORIES } from '../config/featured-stories.js';

export function renderHome(container) {
    container.innerHTML = `
        <div class="home-container fade-up" style="max-width: 1100px; margin: 0 auto; padding: 2rem 1.5rem;">
            <!-- Hero Banner -->
            <section class="hero-section hero-banner mb-12" style="background: var(--banner-color); color: var(--text-primary); border-radius: 24px; padding: 2.5rem 1.5rem; text-align: center; box-shadow: 0 15px 30px rgba(0,0,0,0.2); position:relative; overflow:hidden; min-height: 250px; display: flex; align-items: center; justify-content: center; margin-top:20px;">
                <div style="position:relative; z-index:2;">
                    <h1 style="font-family: var(--font-reader); margin-bottom: 1rem; font-size: 2.2rem; font-weight: 900; letter-spacing: -1px; color: var(--text-primary);">Where Stories Live.</h1>
                    <p style="opacity: 0.9; margin-bottom: 2rem; font-size: 1.1rem; max-width: 500px; margin-left: auto; margin-right: auto; line-height: 1.5; color: var(--text-secondary);">Discover amazing adventures today.</p>
                    <a href="/explore" data-link class="btn btn-primary" style="padding: 12px 32px; border-radius: var(--radius-full); font-size: 1rem; box-shadow: 0 8px 16px rgba(0,0,0,0.1);">Explore Now</a>
                </div>
            </section>

            <!-- Featured Highlights -->
            <section class="mb-12">
                <div style="margin-top:20px;display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                    <h2 style="font-size: 1.8rem; font-weight: 800;">Featured Highlights</h2>
                  
                </div>
                <div class="story-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 1.5rem; margin-top: 20px;">
                    ${FEATURED_STORIES.map(s => renderHomeCard(s)).join('')}
                </div>
            </section>

            <!-- Recently Updated -->
            <section class="mb-12">
                <div style="margin-top:20px;display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                    <h2 style="font-size: 1.8rem; font-weight: 800;">Recently Updated</h2>
                    <a href="/explore" data-link style="font-weight: 700; color: var(--primary); text-decoration:none; font-size: 0.9rem;">See All <span class="material-symbols-outlined" style="vertical-align:middle; font-size:18px;">arrow_forward</span></a>
                </div>
                <div id="ugc-recent-grid" class="story-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 1.5rem; margin-top: 20px;">
                    ${generateSkeletonCards(6)}
                </div>
            </section>

            <!-- Classics from API -->
            <section class="mb-12" style="margin-right: -1.5rem;
    margin-left: -1.5rem; margin-top: 20px;background: var(--bg-hover); padding: 4rem 1.5rem; border-radius: 40px;">
                <div style="max-width: 1100px; margin: 0 auto;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2.5rem;">
                        <div>
                            <h2 style="font-size: 1.8rem; font-weight: 800; margin-bottom: 0.5rem;">Timeless Classics</h2>
                            <p class="text-muted">Masterpieces from the public domain library.</p>
                        </div>
                        <a href="/explore" data-link class="btn btn-secondary" style="border-radius:20px;">View More</a>
                    </div>
                    <div id="api-classics-grid" class="story-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 1.5rem; margin-top: 20px;">
                        ${generateSkeletonCards(4)}
                    </div>
                </div>
            </section>
        </div>
    `;

    loadRecentUGC();
    loadAPIClassics();
}

async function loadRecentUGC() {
    const grid = document.getElementById('ugc-recent-grid');
    try {
        // Simplified query to avoid index errors on new accounts
        const q = query(collection(db, "stories"), limit(10));
        const snap = await getDocs(q);
        const all = [];
        snap.forEach(doc => all.push({id: doc.id, ...doc.data()}));
        
        // Filter in JS to avoid index requirement
        const stories = all.filter(s => s.status === 'published')
                           .sort((a,b) => (b.updatedAt?.toMillis() || 0) - (a.updatedAt?.toMillis() || 0))
                           .slice(0, 6);
                           
        if (stories.length === 0) {
            grid.innerHTML = '<p class="text-muted">No stories published yet. Be the first!</p>';
            return;
        }
        grid.innerHTML = stories.map(s => renderHomeCard(s)).join('');
    } catch(e) { console.error(e); }
}

async function loadAPIClassics() {
    const grid = document.getElementById('api-classics-grid');
    const stories = await apiService.fetchPublicDomainStories(1, 12);
    if (stories.length === 0) {
        grid.innerHTML = '<p class="text-muted">Classics are currently resting. Try again later.</p>';
        return;
    }
    grid.innerHTML = stories.map(s => renderHomeCard({
        id: s.storyId,
        title: s.title,
        authorName: s.authorName,
        coverImage: s.coverImageUrl
    })).join('');
}

function renderHomeCard(story) {
    return `
        <a href="/story/${story.id}" class="home-story-card" data-link style="text-decoration:none; color:inherit; display:flex; flex-direction:column; gap:12px;">
            <div style="aspect-ratio: 2/3; border-radius: 16px; overflow:hidden; background:var(--bg-secondary); box-shadow: 0 10px 20px rgba(0,0,0,0.05); transition: transform 0.3s ease;">
                <img src="${story.coverImage || ''}" style="width:100%; height:100%; object-fit:cover;" onerror="this.src='data:image/svg+xml;charset=UTF-8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22200%22 height=%22300%22 viewBox=%220 0 200 300%22%3E%3Crect width=%22100%25%22 height=%22100%25%22 fill=%22%23e0f2fe%22/%3E%3Cpath d=%22M70 110h60v80H70z%22 fill=%22%2394a3b8%22/%3E%3C/svg%3E'">
            </div>
            <div>
                <h4 style="font-weight: 800; font-size: 1rem; margin-bottom: 4px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-height:1.3;">${story.title}</h4>
                <p class="text-xs text-muted" style="font-weight:600;">${story.authorName}</p>
            </div>
        </a>
    `;
}

function generateSkeletonCards(count) {
    let html = '';
    for (let i = 0; i < count; i++) {
        html += `
            <div style="display:flex; flex-direction:column; gap:12px;">
                <div style="aspect-ratio: 2/3; background: var(--bg-hover); border-radius: 16px; animation: pulse 1.5s infinite;"></div>
                <div style="height: 16px; width: 80%; background: var(--bg-hover); border-radius: 4px; animation: pulse 1.5s infinite;"></div>
                <div style="height: 12px; width: 40%; background: var(--bg-hover); border-radius: 4px; animation: pulse 1.5s infinite;"></div>
            </div>
        `;
    }
    return html;
}
