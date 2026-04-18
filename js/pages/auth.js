// js/pages/auth.js
import { auth } from '../config/firebase.js';
import { signInWithEmailAndPassword } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js';

export function renderLogin(container) {
    container.innerHTML = `
        <div class="modern-auth-box fade-up">
            <h2 class="text-center mb-6" style="font-weight: 800; font-size: 1.75rem;">Log In</h2>
            <form id="login-form">
                <div class="modern-input-group">
                    <label>Email</label>
                    <input type="email" id="login-email" required placeholder="name@example.com">
                </div>
                <div class="modern-input-group">
                    <label>Password</label>
                    <input type="password" id="login-password" required placeholder="••••••••">
                </div>
                <button type="submit" class="btn btn-primary w-100 mt-2" style="width: 100%; height: 48px; font-weight: bold; border-radius: var(--radius-lg);">
                    Enter Story World
                </button>
            </form>
            <p class="text-center text-sm text-muted mt-6">
                Don't have an account? <a href="/register" data-link style="font-weight: 600;">Sign Up Now</a>
            </p>
        </div>
    `;

    const form = container.querySelector('#login-form');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        const btn = form.querySelector('button');

        try {
            btn.textContent = 'Logging in...';
            btn.disabled = true;
            await signInWithEmailAndPassword(auth, email, password);
            window.appRouter.navigate('/');
        } catch (error) {
            console.error('Login error:', error);
            alert('Login failed. Please check your email and password.');
            btn.textContent = 'Log In';
            btn.disabled = false;
        }
    });
}
