// js/router.js
import { renderHome } from './pages/home.js';
import { renderExplore } from './pages/explore.js';
import { renderLibrary } from './pages/library.js';
import { renderLogin } from './pages/auth.js';
import { renderRegister } from './pages/register.js';
import { renderStoryDetail } from './pages/story-detail.js';
import { renderReader } from './pages/reader.js';
import { renderWrite } from './pages/write.js';
import { renderProfile } from './pages/profile.js';
import { renderEditor } from './pages/editor.js';
import { renderAuthorProfile } from './pages/author-profile.js'; // kept for potential direct use
import { renderSettings } from './pages/settings.js';
import { renderChat } from './pages/chat.js';
import { renderStore } from './pages/store.js';
import { renderNotifications } from './pages/notifications.js';
import { renderLanding } from './pages/landing.js';
import { renderAdmin } from './pages/admin.js';

export class Router {
    constructor() {
        this.routes = {
            '/': (container) => {
                if (window.currentUser) renderHome(container);
                else renderLanding(container);
            },
            '/login': renderLogin,
            '/register': renderRegister,
            '/explore': renderExplore,
            '/library': renderLibrary,
            '/write': renderWrite,
            '/profile': renderProfile,
            '/author': renderProfile,
            '/settings': renderSettings,
            '/chat': renderChat,
            '/store': renderStore,
            '/notifications': renderNotifications,
            '/admin': renderAdmin
        };
        
        this.appRoot = document.getElementById('app-root');
        
        // Handle browser back/forward buttons
        window.addEventListener('popstate', () => this.handleRoute());
    }

    init() {
        this.handleRoute();
        
        // Intercept clicks on links
        document.body.addEventListener('click', (e) => {
            const link = e.target.closest('a[data-link]');
            if (link) {
                e.preventDefault();
                this.navigate(link.getAttribute('href'));
            }
        });

        // Global Error handler for broken images
        document.addEventListener('error', (e) => {
            if (e.target.tagName === 'IMG') {
                const isAvatar = e.target.closest('.author-link') || 
                                 e.target.closest('.author-header') || 
                                 e.target.closest('.user-profile-widget') ||
                                 e.target.closest('.comment-avatar') ||
                                 e.target.src.includes('avatar') || 
                                 e.target.style.borderRadius === '50%';

                if (isAvatar) {
                    e.target.src = '/img/default-avatar.jpg';
                } else {
                    e.target.src = 'data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="300" viewBox="0 0 200 300"%3E%3Crect width="100%25" height="100%25" fill="%23e0f2fe"/%3E%3Cpath d="M70 110h60v80H70z" fill="%2394a3b8"/%3E%3Cpath d="M80 120h40v40H80z" fill="%23cbd5e1"/%3E%3Cpath d="M100 160l-15-15h30z" fill="%23cbd5e1"/%3E%3C/svg%3E';
                }
                e.target.onerror = null; 
            }
        }, true);
    }

    handleRoute() {
        const path = window.location.pathname;
        let renderFunc = this.routes[path];
        
        // Dynamic route handling
        if (path.startsWith('/story/')) {
            renderFunc = renderStoryDetail;
        } else if (path.startsWith('/read/')) {
            renderFunc = renderReader;
        } else if (path.startsWith('/editor/')) {
            renderFunc = renderEditor;
        } else if (path.startsWith('/author/')) {
            renderFunc = renderProfile; // renderProfile handles viewing other users too
        } else if (path.startsWith('/chat/')) {
            renderFunc = renderChat;
        }

        if(!renderFunc) {
            renderFunc = this.renderNotFound;
        }
        
        this.appRoot.innerHTML = '';
        this.appRoot.className = 'fade-in';
        document.body.classList.remove('landing-page-active');
        
        // Trigger reflow to restart animation
        void this.appRoot.offsetWidth; 
        
        // Execute route render function
        document.body.classList.remove('focus-mode');
        renderFunc(this.appRoot, path);
        
        this.updateActiveNavLinks(path);
    }

    navigate(path) {
        if (window.location.pathname === path && !path.includes('?')) return;
        window.history.pushState(null, '', path);
        this.handleRoute();
        window.scrollTo(0, 0);
    }

    updateActiveNavLinks(currentPath) {
        document.querySelectorAll('nav .nav-item').forEach(link => {
            if (link.getAttribute('href') === currentPath) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
    }

    renderNotFound(container) {
        container.innerHTML = `
            <div class="text-center mt-4">
                <h2>404 - Không tìm thấy trang</h2>
                <p class="text-muted mt-2">Trang bạn yêu cầu không tồn tại.</p>
                <a href="/" data-link class="btn btn-primary mt-4">Về trang chủ</a>
            </div>
        `;
    }
}
