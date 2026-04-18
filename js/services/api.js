// js/services/api.js

/**
 * Service để gọi public domain API (Gutendex)
 */
export const apiService = {
    async fetchPublicDomainStories(page = 1, limit = 12) {
        try {
            // Gutendex: topic fiction, english, with sorting
            const response = await fetch(`https://gutendex.com/books/?topic=fiction&languages=en&page=${page}`);
            if (!response.ok) throw new Error("Gutenberg API error");
            const data = await response.json();

            return data.results.slice(0, limit).map(book => {
                return {
                    storyId: `gutenberg_${book.id}`,
                    title: book.title,
                    authorName: book.authors && book.authors.length > 0 ? book.authors[0].name : "Unknown",
                    coverImageUrl: book.formats['image/jpeg'] || 'https://via.placeholder.com/200x300?text=No+Cover',
                    tags: ["public domain", "classic"],
                    sourceType: 'public_domain',
                    sourceRef: book.formats['text/html'] || book.formats['text/plain; charset=utf-8']
                };
            });
        } catch (error) {
            console.error("Failed to fetch public domain stories:", error);
            return [];
        }
    }
};