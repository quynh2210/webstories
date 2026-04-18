// js/pages/explore.js

import { db } from '../config/firebase.js';
import { collection, query, where, getDocs, orderBy } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js';
import { FEATURED_STORIES } from '../config/featured-stories.js';

export function renderExplore(container) {
    container.innerHTML = `
        <div class="explore-container fade-up" style="max-width: 800px; margin: 0 auto; padding: 2rem 1rem;">
            <h1 class="mb-4 text-center" style="font-weight: 800; font-family: var(--font-reader); font-size: 2rem;">Explore</h1>
            
            <div class="search-bar mb-6" style="display: flex; gap: var(--space-2); max-width: 600px; margin: 0 auto; background: var(--bg-surface); padding: 8px; border-radius: var(--radius-full); box-shadow: var(--shadow-sm); border: 1px solid var(--border-color); transition: box-shadow 0.3s; align-items:center;">
                <span class="material-symbols-outlined text-muted" style="margin-left: 12px;">search</span>
                <input type="text" id="search-input" placeholder="Search stories, authors..." style="flex: 1; border: none; box-shadow: none; background: transparent; padding: 8px; font-size: 1rem;">
                <button class="btn btn-primary icon-btn" id="search-btn" style="width: 44px; height: 44px; border-radius: 50%;">
                    <span class="material-symbols-outlined" style="font-size:20px;">arrow_forward</span>
                </button>
            </div>

            <!-- Modern Filters -->
            <div class="filters-wrapper mb-8" style="position: relative;">
                    <div class="filters" style="margin-top:20px; margin-bottom:10px; display: flex; flex-wrap: nowrap; gap: var(--space-3); overflow-x: auto; padding: 0 1rem 1rem; -webkit-overflow-scrolling: touch; scrollbar-width: none;">
                        <button class="filter-chip active" style="flex-shrink: 0;">🔥 Trending</button>
                        <button class="filter-chip" style="flex-shrink: 0;">Community (UGC)</button>
                        <button class="filter-chip" style="flex-shrink: 0;">Classics</button>
                        <button class="filter-chip" style="flex-shrink: 0;">Recently Updated</button>
                        <button class="filter-chip" style="flex-shrink: 0;">Completed</button>
                    </div>
            </div>

            <!-- Results -->
            <div id="explore-results" class="story-grid section-spacer">
                <div style="grid-column: 1/-1; text-align: center; padding: 3rem;">
                    <span class="material-symbols-outlined spin" style="font-size: 32px; color: var(--primary);">autorenew</span>
                </div>
            </div>
        </div>
    `;

    loadExploreData();
}

async function loadExploreData() {
    const grid = document.getElementById('explore-results');
    const searchInput = document.getElementById('search-input');
    const searchBtn = document.getElementById('search-btn');
    const filterChips = document.querySelectorAll('.filter-chip');
    
    // Parse URL params for tags
    const urlParams = new URLSearchParams(window.location.search);
    let initialTag = urlParams.get('tag');
    
    if (!grid) return;

    let allStories = [...FEATURED_STORIES.map(s => ({...s, sourceType: 'featured'}))];
    let currentFilter = initialTag || '🔥 Trending';

    // Set active chip and search input if it matches initialTag
    if (initialTag) {
        searchInput.value = initialTag;
        filterChips.forEach(chip => {
            if (chip.textContent.trim().toLowerCase() === initialTag.toLowerCase()) {
                filterChips.forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
            }
        });
    }

    const renderStories = (list) => {
        if (list.length === 0) {
            grid.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 4rem 1rem;">
                    <span class="material-symbols-outlined" style="font-size: 64px; opacity: 0.1;">explore_off</span>
                    <p class="text-muted mt-4">No stories found. Try a different search!</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = list.map(story => `
            <div class="story-card fade-up" style="background: var(--bg-surface); border-radius: var(--radius-lg); overflow: hidden; box-shadow: var(--shadow-sm); border: 1px solid var(--border-color); transition: all 0.3s ease; position:relative; cursor: pointer;">
                <div class="card-link" data-id="${story.id}" style="aspect-ratio: 2/3; overflow: hidden; background: var(--bg-hover);">
                    <img src="${story.coverImage || ''}" style="width:100%; height:100%; object-fit:cover;" onerror="this.src='/img/default-avatar.jpg'">
                    <div style="position: absolute; bottom: 0; left: 0; right: 0; padding: 1.5rem 1rem 0.75rem; background: linear-gradient(0deg, rgba(0,0,0,0.8) 0%, transparent 100%); color: white;">
                        <span class="title" style="display: block; font-weight: 800; font-size: 0.95rem; margin-bottom: 2px; display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden;">${story.title}</span>
                        <div style="display: flex; justify-content: space-between; align-items: center; opacity:0.9;">
                             ${story.id.startsWith('featured_') || story.id.startsWith('gutenberg_') ? `
                                <span style="font-size: 0.7rem; color: #fff;">by ${story.authorName}</span>
                             ` : `
                                <span class="author-link-mini" data-uid="${story.authorId || ''}" style="font-size: 0.7rem; color: #fff; text-decoration: underline; cursor: pointer;">by ${story.authorName}</span>
                             `}
                             <div style="display:flex; align-items:center; gap:3px; font-size: 0.7rem;">
                                <span class="material-symbols-outlined" style="font-size:12px;">visibility</span> ${story.viewCount || 0}
                             </div>
                        </div>
                    </div>
                </div>
            </div>
        `).join('');

        grid.querySelectorAll('.story-card').forEach(card => {
            card.onclick = (e) => {
                const authorLink = e.target.closest('.author-link-mini');
                if (authorLink) {
                    const uid = authorLink.dataset.uid;
                    if (uid) window.appRouter.navigate(`/author/${uid}`);
                } else {
                    const id = card.querySelector('.card-link').dataset.id;
                    window.appRouter.navigate(`/story/${id}`);
                }
            };
        });
    };

    const applySearchAndFilter = () => {
        const queryText = searchInput.value.toLowerCase().trim();
        let filtered = [...allStories];

        if (currentFilter === 'Community (UGC)') {
            filtered = filtered.filter(s => s.sourceType === 'user' || !s.sourceType);
        } else if (currentFilter === 'Classics') {
            filtered = filtered.filter(s => s.sourceType === 'public_domain');
        } else if (currentFilter === 'Completed') {
            filtered = filtered.filter(s => s.isCompleted === true || s.sourceType === 'public_domain');
        } else if (currentFilter !== '🔥 Trending' && currentFilter !== 'Recently Updated') {
            filtered = filtered.filter(s => 
                (s.tags || []).some(t => t.toLowerCase() === currentFilter.toLowerCase())
            );
        }

        if (queryText) {
            filtered = filtered.filter(s => 
                s.title.toLowerCase().includes(queryText) || 
                (s.authorName && s.authorName.toLowerCase().includes(queryText)) ||
                (s.tags && s.tags.some(t => t.toLowerCase().includes(queryText)))
            );
        }

        renderStories(filtered);
    };

    const fetchStories = async () => {
        try {
            // Step 1: Render UGC first (fast)
            const q = query(collection(db, "stories"), where("status", "==", "published"));
            const snap = await getDocs(q);
            const ugc = [];
            snap.forEach(doc => ugc.push({ id: doc.id, ...doc.data(), sourceType: 'user' }));
            
            allStories = [...FEATURED_STORIES.map(s => ({...s, sourceType: 'featured'})), ...ugc];
            applySearchAndFilter(); 

            // Step 2: Render API after
            try {
                const res = await fetch('https://gutendex.com/books/?topic=fiction&languages=en&page=1');
                const data = await res.json();
                const classics = data.results.slice(0, 12).map(book => ({
                    id: `gutenberg_${book.id}`,
                    title: book.title,
                    authorName: book.authors?.[0]?.name || "Classic Author",
                    coverImage: book.formats['image/jpeg'],
                    sourceType: 'public_domain',
                    sourceRef: book.formats['text/plain; charset=utf-8'] || book.formats['text/plain'] || book.formats['text/html'],
                    isCompleted: true,
                    viewCount: '10k+'
                }));
                allStories = [...ugc, ...classics];
                applySearchAndFilter();
            } catch(e) { console.warn("Background API fetch failed", e); }
        } catch (err) {
            console.error(err);
            grid.innerHTML = '<p class="text-center text-danger">Failed to load stories.</p>';
        }
    };

    // Listeners
    searchBtn.onclick = applySearchAndFilter;
    searchInput.onkeyup = (e) => { if (e.key === 'Enter') applySearchAndFilter(); };

    filterChips.forEach(chip => {
        chip.onclick = () => {
            filterChips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            currentFilter = chip.textContent.trim();
            applySearchAndFilter();
        };
    });

    fetchStories();
}
