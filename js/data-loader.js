/**
 * Data Loader Module
 * Handles loading JSON data for Quran and Tafsir
 */

class DataLoader {
    constructor() {
        this.cache = {
            chapters: null,
            quran: {}, // { chapterId: versesArray }
            tafsir: {} // { tafsirKey: { chapterId: tafsirArray } }
        };
        
        // Tafsir configurations mapping to files and display names
        this.tafsirsInfo = {
            'ibn-kathir': { name: 'تفسير ابن كثير', id: 'ibn-kathir' },
            'sa-di': { name: 'تفسير السعدي', id: 'sa-di' },
            'jalalayn': { name: 'تفسير الجلالين', id: 'jalalayn' },
            'muyassar': { name: 'التفسير الميسر', id: 'muyassar' },
            'baghawi': { name: 'تفسير البغوي', id: 'baghawi' },
            'wasit': { name: 'التفسير الوسيط', id: 'wasit' }
        };
        
        // For local development, check if data is available
        this.basePath = 'data/';
    }

    /**
     * Helper to fetch JSON from path
     */
    async _fetchJson(path) {
        try {
            const response = await fetch(path);
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            return await response.json();
        } catch (e) {
            console.error(`Failed to load ${path}:`, e);
            throw e;
        }
    }

    /**
     * Load list of all chapters
     */
    async loadChapters() {
        if (this.cache.chapters) return this.cache.chapters;
        
        try {
            const data = await this._fetchJson(`${this.basePath}chapters.json`);
            this.cache.chapters = data;
            return data;
        } catch (e) {
            console.error("Could not load chapters list.", e);
            return [];
        }
    }

    /**
     * Load verses for a specific chapter
     */
    async loadQuranChapter(chapterId) {
        if (this.cache.quran[chapterId]) return this.cache.quran[chapterId];
        
        try {
            const data = await this._fetchJson(`${this.basePath}quran/${chapterId}.json`);
            this.cache.quran[chapterId] = data;
            return data;
        } catch (e) {
            console.error(`Could not load quran text for chapter ${chapterId}.`, e);
            return null;
        }
    }

    /**
     * Load a specific tafsir for a specific chapter
     */
    async loadTafsir(tafsirKey, chapterId) {
        // Initialize cache structure if needed
        if (!this.cache.tafsir[tafsirKey]) {
            this.cache.tafsir[tafsirKey] = {};
        }
        
        // Return from cache if available
        if (this.cache.tafsir[tafsirKey][chapterId]) {
            return this.cache.tafsir[tafsirKey][chapterId];
        }
        
        try {
            const data = await this._fetchJson(`${this.basePath}tafsir/${tafsirKey}/${chapterId}.json`);
            this.cache.tafsir[tafsirKey][chapterId] = data;
            return data;
        } catch (e) {
            console.error(`Could not load ${tafsirKey} for chapter ${chapterId}.`, e);
            return null; // Handle missing data gracefully
        }
    }

    /**
     * Load all selected tafsirs for a chapter simultaneously
     */
    async loadMultipleTafsirs(tafsirKeys, chapterId) {
        const promises = tafsirKeys.map(key => this.loadTafsir(key, chapterId));
        return Promise.all(promises);
    }

    /**
     * Get tafsir text for a specific ayah across selected tafsirs
     */
    getAyahTafsirs(tafsirKeys, chapterId, ayahNumber) {
        const verseKey = `${chapterId}:${ayahNumber}`;
        const results = [];
        
        tafsirKeys.forEach(key => {
            const chapterData = this.cache.tafsir[key] && this.cache.tafsir[key][chapterId];
            
            let text = "التفسير غير متوفر حالياً لهذه الآية.";
            
            if (chapterData) {
                // Find the verse in the tafsir data
                const verseData = chapterData.find(v => v.verse_key === verseKey);
                if (verseData && verseData.text) {
                    text = verseData.text;
                }
            }
            
            results.push({
                key: key,
                name: this.tafsirsInfo[key].name,
                text: text
            });
        });
        
        return results;
    }

    getTafsirInfo() {
        return this.tafsirsInfo;
    }
}

// Global instance
window.dataLoader = new DataLoader();
