import { auth, db } from '../config/firebase.js';
import { collection, addDoc, doc, setDoc, serverTimestamp, query, where, getDocs } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js';

export function renderAdmin(container) {
    if (!auth.currentUser) {
        return window.appRouter.navigate('/login');
    }

    container.innerHTML = `
        <div class="admin-container fade-up" style="max-width: 900px; margin: 0 auto; padding: 2rem 1rem;">
            <h1 class="mb-8" style="font-weight: 900; font-family: var(--font-reader); font-size: 2.2rem; display:flex; align-items:center; gap: 12px;">
                <span class="material-symbols-outlined" style="font-size: 40px; color: var(--primary);">admin_panel_settings</span>
                Platform Curator
            </h1>

            <div style="background: var(--bg-surface); padding: 2rem; border-radius: var(--radius-xl); border: 1px solid var(--border-color); box-shadow: var(--shadow-sm); margin-bottom: 2rem;">
                <h3 style="font-weight: 800; margin-bottom: 1rem;">Search & Import Classics</h3>
                <p class="text-muted mb-6">Search from over 70,000 free eBooks via Project Gutenberg and import them into the community database.</p>
                
                <div style="display: flex; gap: 12px; margin-bottom: 2rem;">
                    <input type="text" id="guten-search-input" placeholder="Title or Author..." style="flex: 1; padding: 14px; border-radius: 12px; border: 1px solid var(--border-color); background: var(--bg-secondary); outline: none;">
                    <button id="btn-guten-search" class="btn btn-primary" style="padding: 0 24px; border-radius: 12px;">Search API</button>
                </div>

                <div id="guten-results" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 1.5rem;">
                    <p class="text-muted text-center" style="grid-column: 1/-1;">Use the search bar above to find classics.</p>
                </div>
            </div>
            
            <div id="importing-overlay" style="display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.7); z-index:10000; align-items:center; justify-content:center; flex-direction:column; color: white; backdrop-filter: blur(8px);">
                <span class="material-symbols-outlined spin" style="font-size: 64px; margin-bottom: 1rem;">sync</span>
                <h2 id="import-status-text">Importing Book Content...</h2>
                <p class="text-muted" style="color: rgba(255,255,255,0.7);">Please don't close this window.</p>
            </div>
        </div>
    `;

    const searchInput = document.getElementById('guten-search-input');
    const searchBtn = document.getElementById('btn-guten-search');
    const resultsGrid = document.getElementById('guten-results');
    const overlay = document.getElementById('importing-overlay');
    const statusText = document.getElementById('import-status-text');

    const searchGutenberg = async () => {
        const query = searchInput.value.trim();
        if (!query) return;

        searchBtn.disabled = true;
        searchBtn.textContent = 'Searching...';
        resultsGrid.innerHTML = `<div style="grid-column: 1/-1; text-align: center; padding: 2rem;"><span class="material-symbols-outlined spin" style="color: var(--primary);">autorenew</span></div>`;

        try {
            const res = await fetch(`https://gutendex.com/books/?search=${encodeURIComponent(query)}`);
            const data = await res.json();
            
            if (data.results.length === 0) {
                resultsGrid.innerHTML = `<p class="text-muted text-center" style="grid-column: 1/-1;">No books found for "${query}"</p>`;
            } else {
                resultsGrid.innerHTML = data.results.slice(0, 8).map(book => `
                    <div class="guten-book-card" style="background: var(--bg-secondary); border-radius: 12px; padding: 1rem; border: 1px solid var(--border-color); display:flex; flex-direction:column; gap: 10px;">
                        <img src="${book.formats['image/jpeg'] || ''}" style="width: 100%; aspect-ratio: 2/3; object-fit: cover; border-radius: 8px;">
                        <div style="flex: 1;">
                            <h4 style="font-weight: 800; font-size: 0.9rem; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${book.title}</h4>
                            <p class="text-xs text-muted">by ${book.authors?.[0]?.name || 'Unknown'}</p>
                        </div>
                        <button class="btn btn-primary btn-import" data-book='${JSON.stringify(book).replace(/'/g, "&apos;")}' style="font-size: 0.8rem; padding: 8px; width: 100%;">Import to Platform</button>
                    </div>
                `).join('');

                resultsGrid.querySelectorAll('.btn-import').forEach(btn => {
                    btn.onclick = () => importBook(JSON.parse(btn.dataset.book));
                });
            }
        } catch (err) {
            console.error(err);
            if (window.showToast) window.showToast("API Error", "error");
        } finally {
            searchBtn.disabled = false;
            searchBtn.textContent = 'Search API';
        }
    };

    const importBook = async (book) => {
        overlay.style.display = 'flex';
        statusText.textContent = `Syncing "${book.title}"...`;

        try {
            const storyId = `gutenberg_${book.id}`;
            
            // Check if already exists
            const existing = await getDocs(query(collection(db, "stories"), where("sourceUrl", "==", `https://www.gutenberg.org/ebooks/${book.id}`)));
            if (!existing.empty) {
                 if (window.showToast) window.showToast("Story already imported!");
                 overlay.style.display = 'none';
                 return;
            }

            const storyData = {
                title: book.title,
                authorName: book.authors?.[0]?.name || "Classic Author",
                description: `A classic work by ${book.authors?.[0]?.name || 'Unknown'}. Automatically curated from Project Gutenberg.`,
                tags: book.subjects.slice(0, 5).map(s => s.split('--')[0].trim()),
                coverImage: book.formats['image/jpeg'],
                status: 'published',
                sourceType: 'public_domain',
                sourceUrl: `https://www.gutenberg.org/ebooks/${book.id}`,
                viewCount: 0,
                bookmarkCount: 0,
                chapterCount: 1,
                isCompleted: true,
                authorId: 'system_gutenberg',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp()
            };

            const storyRef = doc(db, "stories", storyId);
            await setDoc(storyRef, storyData);

            // Import content as Chapter 1
            const sourceTextUrl = book.formats['text/plain; charset=utf-8'] || book.formats['text/plain'];
            if (sourceTextUrl) {
                statusText.textContent = "Fetching content from Project Gutenberg...";
                const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(sourceTextUrl)}`;
                const textRes = await fetch(proxyUrl);
                const textData = await textRes.json();
                let rawText = textData.contents;

                if (rawText) {
                    // Basic cleaning for storage
                    const start = rawText.indexOf('*** START OF');
                    const end = rawText.indexOf('*** END OF');
                    if (start !== -1 && end !== -1) {
                         rawText = rawText.substring(rawText.indexOf('\n', start + 10), end);
                    }
                    
                    await setDoc(doc(db, `stories/${storyId}/chapters`, 'chapter1'), {
                        order: 1,
                        title: 'Full Text',
                        content: rawText.substring(0, 800000), // Firestore limit is ~1MB, Gutenberg books are often larger. split if needed? 
                        status: 'published',
                        createdAt: serverTimestamp()
                    });
                }
            }

            if (window.showToast) window.showToast("Import successful!");
            window.appRouter.navigate(`/story/${storyId}`);
        } catch (err) {
            console.error(err);
            if (window.showToast) window.showToast("Import failed", "error");
        } finally {
            overlay.style.display = 'none';
        }
    };

    searchBtn.onclick = searchGutenberg;
    searchInput.onkeyup = (e) => { if (e.key === 'Enter') searchGutenberg(); };
}
