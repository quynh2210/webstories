import { auth } from '../config/firebase.js';
import { FEATURED_STORIES } from '../config/featured-stories.js';

export async function renderLanding(container) {
    // Scroll to top
    window.scrollTo(0, 0);

    const trendingStories = FEATURED_STORIES.slice(0, 6);

    container.innerHTML = `
        <div class="landing-container fade-in">
            <!-- Hero Section -->
            <section class="landing-hero">
                <div class="hero-content">
                    <h1 class="hero-title">Your stories, your community.</h1>
                    <p class="hero-subtitle">Discover a peaceful space to read, write, and grow with a passionate community of storytellers.</p>
                    <div class="hero-actions">
                        <a href="/register" data-link class="btn btn-primary btn-lg">Start Journey</a>
                        <div class="hero-login-link">Already have an account? <a href="/login" data-link>Log In</a></div>
                    </div>
                </div>
                <div class="hero-image">
                    <img src="https://images.unsplash.com/photo-1512820790803-83ca734da794?q=80&w=1000&auto=format&fit=crop" alt="Reading stories illustration">
                </div>
            </section>

            <!-- Trending Section -->
            <section class="landing-section">
                <div class="section-header">
                    <h2 class="section-title">Trending Stories</h2>
                    <p class="section-subtitle">Jump into the most loved stories this week.</p>
                </div>
                <div class="landing-book-grid">
                    ${trendingStories.map(story => `
                        <div class="landing-book-card" onclick="window.appRouter.navigate('/story/${story.id}')">
                            <div class="book-cover-wrapper">
                                <img src="${story.coverImage || ''}" alt="${story.title}">
                            </div>
                            <div class="book-info">
                                <h3>${story.title}</h3>
                                <p>${story.authorName}</p>
                            </div>
                        </div>
                    `).join('')}
                </div>
                <div class="text-center mt-8">
                    <a href="/explore" data-link class="btn btn-secondary" style="padding: 12px 32px; border-radius: 100px;">Explore all stories</a>
                </div>
            </section>

            <!-- Features -->
            <section class="landing-features">
                <div class="feature-card">
                    <span class="material-symbols-outlined feature-icon">auto_stories</span>
                    <h3>Curated Reading</h3>
                    <p>Read beautifully crafted stories from classics to community favorites.</p>
                </div>
                <div class="feature-card">
                    <span class="material-symbols-outlined feature-icon">edit_square</span>
                    <h3>Write & Share</h3>
                    <p>Powerful tools to help you draft, organize chapters, and publish with ease.</p>
                </div>
                <div class="feature-card">
                    <span class="material-symbols-outlined feature-icon">group</span>
                    <h3>Passionate Community</h3>
                    <p>Connect with others through comments, discussions, and support.</p>
                </div>
            </section>

            <!-- CTA Section -->
            <section class="landing-cta">
                <div class="cta-content">
                    <h2>Ready to join us?</h2>
                    <p>Be a part of a growing world of literature and creativity.</p>
                    <a href="/register" data-link class="btn btn-primary btn-lg">Sign Up Free</a>
                </div>
            </section>

            <footer class="landing-footer">
                <div class="footer-top">
                    <div class="footer-logo">Stories.</div>
                    <div class="footer-links">
                        <a href="/explore" data-link>Explore</a>
                        <a href="/login" data-link>Log In</a>
                        <a href="/register" data-link>Join</a>
                    </div>
                </div>
                <div class="footer-bottom">
                    <p>&copy; 2026 Stories Platform. Made with love for writers.</p>
                    <p>Support • Terms • Privacy</p>
                </div>
            </footer>
        </div>
    `;

    // Apply specific classes to body for landing page styling
    document.body.classList.add('landing-page-active');
}
