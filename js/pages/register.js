// js/pages/register.js
import { auth, db } from '../config/firebase.js';
import { createUserWithEmailAndPassword, updateProfile } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-auth.js';
import { doc, setDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.9.0/firebase-firestore.js';

export function renderRegister(container) {
    container.innerHTML = `
        <div class="modern-auth-box fade-up">
            <h2 class="text-center mb-6" style="font-weight: 800; font-size: 1.75rem;">Sign Up</h2>
            <form id="register-form">
                <div class="modern-input-group">
                    <label>Display Name</label>
                    <input type="text" id="reg-name" required placeholder="Talented Author">
                </div>
                <div class="modern-input-group">
                    <label>Email</label>
                    <input type="email" id="reg-email" required placeholder="name@example.com">
                </div>
                <div class="modern-input-group">
                    <label>Password</label>
                    <input type="password" id="reg-password" required placeholder="••••••••">
                </div>
                <button type="submit" class="btn btn-primary w-100 mt-2" style="width: 100%; height: 48px; font-weight: bold; border-radius: var(--radius-lg);">
                    Create Account
                </button>
            </form>
            <p class="text-center text-sm text-muted mt-6">
                Already have an account? <a href="/login" data-link style="font-weight: 600;">Log In</a>
            </p>
        </div>
    `;

    const form = container.querySelector('#register-form');
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('reg-name').value;
        const email = document.getElementById('reg-email').value;
        const password = document.getElementById('reg-password').value;
        const btn = form.querySelector('button');

        try {
            btn.textContent = 'Creating account...';
            btn.disabled = true;

            // 1. Create User in Firebase Auth
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            // 2. Update name in Auth Profile
            await updateProfile(user, { displayName: name });

            // 3. Create document in Firestore 'users' collection
            await setDoc(doc(db, 'users', user.uid), {
                uid: user.uid,
                displayName: name,
                email: user.email,
                role: 'user',
                exp: 0,
                level: 1,
                followersCount: 0,
                followingCount: 0,
                storiesCount: 0,
                bookmarksCount: 0,
                createdAt: serverTimestamp()
            });

            // 4. Redirect
            if(window.showToast) window.showToast('Registration successful!');
            window.appRouter.navigate('/');
        } catch (error) {
            console.error('Registration error:', error);
            alert('Registration failed: ' + error.message);
            btn.textContent = 'Sign Up';
            btn.disabled = false;
        }
    });
}
