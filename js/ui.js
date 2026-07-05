/**
 * UI Controller
 * Handles interactions, themes, and animations
 */

class UIController {
    constructor() {
        this.body = document.body;
        this.themeToggle = document.getElementById('theme-toggle');
        this.fontIncrease = document.getElementById('font-increase');
        this.fontDecrease = document.getElementById('font-decrease');
        this.quranText = document.getElementById('quran-text');
        this.loadingOverlay = document.getElementById('loading-overlay');
        
        this.currentFontSize = 2.2; // rem
        this.minFontSize = 1.5;
        this.maxFontSize = 3.5;
        
        this._initEvents();
        this._loadPreferences();
    }

    _initEvents() {
        // Theme toggle
        this.themeToggle.addEventListener('click', () => {
            this.body.classList.toggle('theme-dark');
            const icon = this.themeToggle.querySelector('i');
            
            if (this.body.classList.contains('theme-dark')) {
                icon.className = 'fa-solid fa-moon';
                localStorage.setItem('theme', 'dark');
            } else {
                icon.className = 'fa-solid fa-sun';
                localStorage.setItem('theme', 'light');
            }
        });

        // Font size controls
        this.fontIncrease.addEventListener('click', () => {
            if (this.currentFontSize < this.maxFontSize) {
                this.currentFontSize += 0.2;
                this._updateFontSize();
            }
        });

        this.fontDecrease.addEventListener('click', () => {
            if (this.currentFontSize > this.minFontSize) {
                this.currentFontSize -= 0.2;
                this._updateFontSize();
            }
        });
    }

    _updateFontSize() {
        document.documentElement.style.setProperty('--quran-font-size', `${this.currentFontSize}rem`);
        localStorage.setItem('quranFontSize', this.currentFontSize);
    }

    _loadPreferences() {
        // Load Theme
        const savedTheme = localStorage.getItem('theme');
        const icon = this.themeToggle.querySelector('i');
        
        if (savedTheme === 'light') {
            this.body.classList.remove('theme-dark');
            icon.className = 'fa-solid fa-sun';
        } else {
            // Default is dark
            this.body.classList.add('theme-dark');
            icon.className = 'fa-solid fa-moon';
        }

        // Load Font Size
        const savedFontSize = localStorage.getItem('quranFontSize');
        if (savedFontSize) {
            this.currentFontSize = parseFloat(savedFontSize);
            this._updateFontSize();
        }
    }

    showLoading() {
        this.loadingOverlay.classList.remove('hidden');
    }

    hideLoading() {
        this.loadingOverlay.classList.add('hidden');
    }

    /**
     * Renders tafsir cards into the grid
     */
    renderTafsirCards(container, tafsirDataList) {
        container.innerHTML = '';
        
        if (tafsirDataList.length === 0) {
            container.innerHTML = '<div class="glass-panel" style="grid-column: 1/-1; text-align: center;">يرجى اختيار تفسير واحد على الأقل للمقارنة.</div>';
            return;
        }
        
        // Adjust grid columns based on number of items
        if (tafsirDataList.length === 1) {
            container.style.gridTemplateColumns = '1fr';
        } else if (tafsirDataList.length === 2) {
            container.style.gridTemplateColumns = 'repeat(2, 1fr)';
        } else {
            container.style.gridTemplateColumns = 'repeat(auto-fit, minmax(350px, 1fr))';
        }

        tafsirDataList.forEach(tafsir => {
            const card = document.createElement('div');
            card.className = 'tafsir-card';
            
            // Format the text: some APIs return HTML, some return plain text.
            // We ensure line breaks are preserved if it's plain text.
            let formattedText = tafsir.text;
            if (!formattedText.includes('<p') && !formattedText.includes('<br')) {
                formattedText = formattedText.replace(/\n/g, '<br>');
            }
            
            card.innerHTML = `
                <div class="tafsir-card-header">
                    <h3>${tafsir.name}</h3>
                </div>
                <div class="tafsir-card-content">
                    ${formattedText}
                </div>
            `;
            
            container.appendChild(card);
        });
    }

    /**
     * Update the Quran text display
     */
    renderQuranVerse(container, verseText) {
        // Add end of ayah symbol
        container.innerHTML = `${verseText} <span class="ayah-end"></span>`;
    }
}

// Global instance
window.uiController = new UIController();
