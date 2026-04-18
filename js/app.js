// js/app.js
import { Router } from './router.js';
import { auth } from './config/firebase.js';
import { onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js';
import { NOTIFICATION_SERVICE } from './services/notification-service.js';

document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize global router
    window.appRouter = new Router();
    
    // 3. Pulse scale for skeletons
    const style = document.createElement('style');
    style.innerHTML = `@keyframes pulse { 0% { opacity: 0.6; } 50% { opacity: 1; } 100% { opacity: 0.6; } }`;
    document.head.appendChild(style);
    
    // 4. Theme initialization
    const savedTheme = localStorage.getItem('user-theme-id') || 'theme-dark';
    document.body.classList.remove('theme-light');
    document.body.classList.add(savedTheme);

    // 5. Setup Global Auth Listener
    window.currentUser = null;
    let notifUnsub = null;
    let routerInitialized = false;

    onAuthStateChanged(auth, (user) => {
        window.currentUser = user;
        
        // Initial clean up
        if (notifUnsub) { notifUnsub(); notifUnsub = null; }

        if (user) {
            // Start listening for notifications
            notifUnsub = NOTIFICATION_SERVICE.listenUnread(user.uid, (unreadCount) => {
                const dotDesktop = document.getElementById('notif-dot-desktop');
                const dotMobile = document.getElementById('notif-dot-mobile');
                if (dotDesktop) dotDesktop.style.display = unreadCount > 0 ? 'block' : 'none';
                if (dotMobile) dotMobile.style.display = unreadCount > 0 ? 'block' : 'none';
            });
        } else {
             const dotDesktop = document.getElementById('notif-dot-desktop');
             const dotMobile = document.getElementById('notif-dot-mobile');
             if (dotDesktop) dotDesktop.style.display = 'none';
             if (dotMobile) dotMobile.style.display = 'none';
        }

        updateAppShellUI(user);

        // ONLY initialize router once auth is resolved
        if (!routerInitialized) {
            window.appRouter.init();
            routerInitialized = true;
        }
    });

    // 4. Mobile Dropdown Logic
    document.addEventListener('click', (e) => {
        const toggleBtn = e.target.closest('#mobile-more-btn');
        const dropdown = document.getElementById('mobile-dropdown');
        if (toggleBtn && dropdown) {
            dropdown.classList.toggle('show');
            e.stopPropagation();
        } else if (dropdown && dropdown.classList.contains('show')) {
            dropdown.classList.remove('show');
        }
    });

    // 5. Global Link click -> hide dropdown
    document.body.addEventListener('click', (e) => {
        const link = e.target.closest('a[data-link]');
        const dropdown = document.getElementById('mobile-dropdown');
        if (link && dropdown) {
            dropdown.classList.remove('show');
        }
    });
});

// 6. Global Toast Notification System
window.showToast = function(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast-msg ${type}`;
    
    // Icon based on type
    const iconName = type === 'success' ? 'check_circle' : (type === 'error' ? 'error' : 'info');
    toast.innerHTML = `<span class="material-symbols-outlined">${iconName}</span> ${message}`;

    container.appendChild(toast);

    // Auto dismiss after 3.5s
    const timer = setTimeout(() => dismissToast(toast), 3500);

    // Click to dismiss
    toast.addEventListener('click', () => {
        clearTimeout(timer);
        dismissToast(toast);
    });
};

function dismissToast(toast) {
    if (toast.classList.contains('closing')) return;
    toast.classList.add('closing');
    setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
    }, 300); // Wait for transition
}

function updateAppShellUI(user) {
    const desktopProfile = document.getElementById('desktop-user-profile');
    const mobileAuthSection = document.querySelector('.topbar-nav');
    const sidebar = document.getElementById('desktop-sidebar');

    if (user) {
        if(sidebar) sidebar.style.display = 'flex';

        if(desktopProfile) {
            desktopProfile.innerHTML = `
                <a href="/profile" class="nav-item" data-link style="display:flex; align-items:center; gap:var(--space-2); color:var(--text-primary); font-weight:bold;">
                    <span class="material-symbols-outlined" style="background:var(--bg-hover); border-radius:50%; padding:4px;">person</span>
                    ${user.displayName || 'Author'}
                </a>
            `;
        }
        
        if(mobileAuthSection) {
            mobileAuthSection.innerHTML = `
                <a href="/" class="icon-btn" data-link title="Home"><span class="material-symbols-outlined">home</span></a>
                <a href="/explore" class="icon-btn" data-link title="Explore"><span class="material-symbols-outlined">search</span></a>
                <a href="/library" class="icon-btn" data-link title="Library"><span class="material-symbols-outlined">bookmarks</span></a>
                <a href="/write" class="icon-btn" data-link title="Write"><span class="material-symbols-outlined">edit_square</span></a>
                
                <div class="dropdown-wrapper">
                    <button class="icon-btn dropdown-toggle" id="mobile-more-btn"><span class="material-symbols-outlined">more_vert</span></button>
                    <div class="dropdown-menu" id="mobile-dropdown">
                        <a href="/profile" data-link><span class="material-symbols-outlined">account_circle</span> Profile</a>
                        <a href="/chat" data-link><span class="material-symbols-outlined">chat</span> Messages</a>
                        <a href="/notifications" data-link style="position:relative;">
                            <span class="material-symbols-outlined">notifications</span> Notifications
                            <span id="notif-dot-mobile" style="display:none; position:absolute; top:10px; left:25px; width:8px; height:8px; background:var(--danger); border-radius:50%; border:2px solid var(--bg-surface);"></span>
                        </a>
                        <a href="/admin" data-link><span class="material-symbols-outlined">auto_awesome</span> Curator Tool</a>
                        <a href="/store" data-link><span class="material-symbols-outlined">palette</span> Theme Store</a>
                        <a href="/settings" data-link><span class="material-symbols-outlined">settings</span> Settings</a>
                    </div>
                </div>
            `;
        }
    } else {
        if(sidebar && window.location.pathname === '/') sidebar.style.display = 'none';

        if(desktopProfile) {
            desktopProfile.innerHTML = `
                <div style="display:flex; gap:10px;">
                    <a href="/login" class="btn btn-secondary" data-link style="padding: 8px 16px; font-size: 0.9rem;">Log In</a>
                    <a href="/register" class="btn btn-primary" data-link style="padding: 8px 16px; font-size: 0.9rem;">Join</a>
                </div>
            `;
        }

        if(mobileAuthSection) {
            mobileAuthSection.innerHTML = `
                <a href="/Stories" class="icon-btn" data-link title="Home"><span class="material-symbols-outlined">home</span></a>
                <a href="/explore" class="icon-btn" data-link title="Explore"><span class="material-symbols-outlined">search</span></a>
                <a href="/login" class="btn btn-secondary" data-link style="padding: 6px 12px; font-size: 0.8rem; border-radius: 8px;">Log In</a>
                <a href="/register" class="btn btn-primary" data-link style="padding: 6px 12px; font-size: 0.8rem; border-radius: 8px;">Join</a>
            `;
        }
    }
}
