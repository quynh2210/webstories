// js/pages/store.js
import { auth, db } from '../config/firebase.js';
import { doc, getDoc } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js';
import { USER_SERVICE } from '../services/user-service.js';

export async function renderStore(container) {
    const user = auth.currentUser;
    if (!user) {
        container.innerHTML = `<div class="text-center py-20"><h2>Please log in to visit the store.</h2><a href="/login" class="btn btn-primary mt-4" data-link>Access Store</a></div>`;
        return;
    }

    container.innerHTML = `
        <div class="store-page fade-up" style="max-width: 1000px; margin: 0 auto; padding: 2rem 1.5rem;">
            <div style="display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 3rem;">
                <div>
                   <h1 style="font-weight: 900; font-size: 2.2rem; margin-bottom: 0.5rem;">Theme Vault</h1>
                   <p class="text-muted">Customize your experience with points earned from reading.</p>
                </div>
                <div style="background: var(--bg-surface); padding: 12px 24px; border-radius: 20px; border: 1px solid var(--border-color); display: flex; align-items: center; gap: 10px; box-shadow: var(--shadow-sm);">
                    <span class="material-symbols-outlined" style="color: var(--warning); font-size: 24px;">stars</span>
                    <span id="store-user-exp" style="font-weight: 900; font-size: 1.2rem;">---</span>
                    <span style="font-size: 0.8rem; font-weight: 700; color: var(--text-muted);">EXP</span>
                </div>
            </div>

            <h2 style="font-weight: 800; margin-bottom: 1.5rem;">Marketplace</h2>
            <div id="store-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.5rem;">
                <!-- Cards here -->
            </div>
        </div>

        <!-- Custom Confirmation Modal -->
        <div id="store-confirm-modal" class="modal-overlay" style="display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.8); z-index:10000; align-items:center; justify-content:center; backdrop-filter: blur(4px);">
            <div style="background:var(--bg-surface); width:90%; max-width: 380px; border-radius: 24px; padding: 2rem; text-align:center;">
                <h3 style="font-weight: 800; margin-bottom: 1rem;">Confirm Purchase?</h3>
                <p id="confirm-theme-name" style="color:var(--primary); font-weight:700; font-size: 1.2rem;"></p>
                <p class="text-muted mt-2 mb-6" id="confirm-theme-price"></p>
                <div style="display:flex; gap:12px;">
                    <button class="btn btn-secondary" onclick="document.getElementById('store-confirm-modal').style.display='none'" style="flex:1; border-radius:12px;">Cancel</button>
                    <button id="btn-final-buy" class="btn btn-primary" style="flex:1; border-radius:12px; font-weight:800;">Buy & Apply</button>
                </div>
            </div>
        </div>
    `;

    const grid = document.getElementById('store-grid');
    const expDisplay = document.getElementById('store-user-exp');

    const themes = [
        { id: 'theme-dark', name: 'Deep Obsidian', desc: 'The default pure void experience.', price: 0, color: '#000', accent: '#6366f1' },
        { id: 'theme-light', name: 'Polar Frost', desc: 'Sleek Arctic light mode.', price: 50, color: '#f8fafc', accent: '#3b82f6' },
        { id: 'theme-sunlight', name: 'Solar Flare', desc: 'Pure black with gold energy.', price: 100, color: '#000', accent: '#fbbf24' },
        { id: 'theme-cyber', name: 'Neon Cyber', desc: 'Techno-logic futuristic cyan.', price: 150, color: '#000', accent: '#06b6d4' },
        { id: 'theme-lava', name: 'Magma Flow', desc: 'Deep heat and volcanic red.', price: 200, color: '#000', accent: '#ef4444' },
        { id: 'theme-forest', name: 'Deep Forest', desc: 'Organic emerald on shadows.', price: 250, color: '#000', accent: '#10b981' },
        { id: 'theme-royal', name: 'Imperial Violet', desc: 'Regal purple on deep onyx.', price: 300, color: '#000', accent: '#a855f7' },
        { id: 'theme-midnight-rose', name: 'Crimson Rose', desc: 'Elegant rose in the void.', price: 350, color: '#000', accent: '#f43f5e' }
    ];

    async function loadStore() {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        const data = userDoc.data();
        const purchased = data.purchasedThemes || ['theme-dark'];
        const userExp = data.exp || 0;

        expDisplay.textContent = userExp.toLocaleString();

        grid.innerHTML = themes.map(t => {
            const isOwned = purchased.includes(t.id);
            return `
                <div class="theme-card" style="background: var(--bg-surface); border: 1px solid var(--border-color); border-radius: 20px; padding: 1.5rem; display: flex; flex-direction: column; gap: 1rem; transition: transform 0.2s;">
                    <div style="height: 120px; background: ${t.color}; border-radius: 12px; border: 1px solid var(--border-color); display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden;">
                         <div style="width: 60px; height: 60px; border-radius: 50%; background: ${t.accent}; box-shadow: 0 0 30px ${t.accent};"></div>
                    </div>
                    <div>
                        <h4 style="font-weight: 800; font-size: 1.1rem; margin-bottom: 4px;">${t.name}</h4>
                        <p class="text-xs text-muted">${t.desc}</p>
                    </div>
                    <div style="margin-top: auto; display: flex; justify-content: space-between; align-items: center;">
                        ${isOwned ? `
                            <span style="color: var(--success); font-weight: 800; font-size: 0.8rem; display:flex; align-items:center; gap:4px;"><span class="material-symbols-outlined" style="font-size:16px;">check_circle</span> Owned</span>
                            <button class="btn btn-secondary btn-apply" data-id="${t.id}" style="padding: 8px 16px; font-size: 0.8rem; border-radius: 12px;">Apply</button>
                        ` : `
                            <div style="display:flex; align-items:center; gap:6px; color: var(--warning); font-weight:900;">
                                <span class="material-symbols-outlined" style="font-size: 18px;">stars</span> ${t.price}
                            </div>
                            <button class="btn btn-primary btn-buy" data-id="${t.id}" data-price="${t.price}" data-name="${t.name}" style="padding: 8px 24px; font-size: 0.85rem; border-radius: 12px; font-weight: 800;">Buy</button>
                        `}
                    </div>
                </div>
            `;
        }).join('');

        // Apply Listeners
        grid.querySelectorAll('.btn-apply').forEach(btn => {
            btn.onclick = () => {
                USER_SERVICE.applyTheme(btn.dataset.id);
                if (window.showToast) window.showToast(`Applied ${btn.dataset.id}`);
            };
        });

        // Buy Listeners
        grid.querySelectorAll('.btn-buy').forEach(btn => {
            btn.onclick = () => {
                if (userExp < btn.dataset.price) {
                    if (window.showToast) window.showToast("Not enough EXP! Keep reading to earn more.", "error");
                    return;
                }
                
                const modal = document.getElementById('store-confirm-modal');
                document.getElementById('confirm-theme-name').textContent = btn.dataset.name;
                document.getElementById('confirm-theme-price').textContent = `Cost: ${btn.dataset.price} EXP`;
                modal.style.display = 'flex';
                
                document.getElementById('btn-final-buy').onclick = async () => {
                    modal.style.display = 'none';
                    if (window.showToast) window.showToast("Processing...");
                    try {
                        await USER_SERVICE.purchaseTheme(user.uid, btn.dataset.id, parseInt(btn.dataset.price));
                        USER_SERVICE.applyTheme(btn.dataset.id);
                        if (window.showToast) window.showToast("Purchased & Applied!");
                        loadStore(); // Refresh UI
                    } catch(e) { if(window.showToast) window.showToast(e.message, "error"); }
                };
            };
        });
    }

    loadStore();
}
