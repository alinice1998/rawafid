/**
 * Main Application Logic
 * Coordinates between UI, Data Loader, and user interactions
 */

document.addEventListener('DOMContentLoaded', async () => {
    const dataLoader = window.dataLoader;
    const ui = window.uiController;
    
    // DOM Elements
    const surahDropdown = document.getElementById('surah-dropdown');
    const surahDropdownHeader = document.getElementById('surah-dropdown-header');
    const selectedSurahText = document.getElementById('selected-surah-text');
    const surahSearch = document.getElementById('surah-search');
    const surahList = document.getElementById('surah-list');

    const ayahDropdown = document.getElementById('ayah-dropdown');
    const ayahDropdownHeader = document.getElementById('ayah-dropdown-header');
    const selectedAyahText = document.getElementById('selected-ayah-text');
    const ayahSearch = document.getElementById('ayah-search');
    const ayahList = document.getElementById('ayah-list');

    const btnPrevAyah = document.getElementById('prev-ayah');
    const btnNextAyah = document.getElementById('next-ayah');
    const quranTextPanel = document.getElementById('quran-text');
    const surahNameTitle = document.getElementById('current-surah-name');
    const ayahNumberBadge = document.getElementById('current-ayah-number');
    const tafsirCheckboxes = document.querySelectorAll('.tafsir-cb-label input[type="checkbox"]');
    const tafsirGrid = document.getElementById('tafsir-grid');
    
    // App State
    let state = {
        chapters: [],
        currentChapter: null, // Object
        currentAyah: null,    // Number
        selectedTafsirs: ['ibn-kathir', 'sa-di'] // Default selections
    };

    /**
     * Initialize the application
     */
    async function init() {
        ui.showLoading();
        
        try {
            // Load chapters list
            state.chapters = await dataLoader.loadChapters();
            
            // Populate Surah Select
            populateSurahSelect();
            
            // Set up event listeners
            setupEventListeners();
            
            // Check URL hash for deep linking (e.g., #1:1)
            handleUrlHash();
            
            // If no hash, select Al-Fatihah (1)
            if (!state.currentChapter) {
                selectSurah(1);
            }
            
        } catch (error) {
            console.error("Initialization failed:", error);
            alert("حدث خطأ أثناء تحميل البيانات. تأكد من أنك قمت بتشغيل سكريبت fetch-data.js أولاً.");
        } finally {
            ui.hideLoading();
        }
    }

    /**
     * Populate the Surah dropdown
     */
    function populateSurahSelect(filter = '') {
        surahList.innerHTML = '';
        
        const filteredChapters = state.chapters.filter(chapter => 
            chapter.name_arabic.includes(filter) || 
            chapter.id.toString() === filter
        );

        if (filteredChapters.length === 0) {
            surahList.innerHTML = '<li class="no-results">لا توجد نتائج</li>';
            return;
        }

        filteredChapters.forEach(chapter => {
            const li = document.createElement('li');
            li.dataset.id = chapter.id;
            li.textContent = `${chapter.id}. سورة ${chapter.name_arabic}`;
            
            if (state.currentChapter && state.currentChapter.id === chapter.id) {
                li.classList.add('selected');
                selectedSurahText.textContent = li.textContent;
            }

            li.addEventListener('click', () => {
                selectSurah(chapter.id);
                closeAllDropdowns();
            });

            surahList.appendChild(li);
        });

        if (!state.currentChapter) {
            selectedSurahText.textContent = "اختر السورة";
        }
    }

    /**
     * Populate the Ayah dropdown based on current Surah
     */
    function populateAyahSelect(versesCount, filter = '') {
        ayahList.innerHTML = '';
        
        let hasResults = false;
        for (let i = 1; i <= versesCount; i++) {
            if (filter === '' || i.toString().includes(filter)) {
                hasResults = true;
                const li = document.createElement('li');
                li.dataset.id = i;
                li.textContent = `الآية ${i}`;
                
                if (state.currentAyah === i) {
                    li.classList.add('selected');
                    selectedAyahText.textContent = li.textContent;
                }

                li.addEventListener('click', () => {
                    selectAyah(i);
                    closeAllDropdowns();
                });

                ayahList.appendChild(li);
            }
        }

        if (!hasResults) {
            ayahList.innerHTML = '<li class="no-results">لا توجد نتائج</li>';
        }

        ayahDropdownHeader.classList.remove('disabled');
        if (!state.currentAyah) {
            selectedAyahText.textContent = "اختر الآية";
        }
    }

    /**
     * Select a Surah programmatically
     */
    async function selectSurah(chapterId) {
        // Update UI Selection
        state.chapters.forEach(c => {
            const li = surahList.querySelector(`li[data-id="${c.id}"]`);
            if(li) li.classList.remove('selected');
        });
        
        const selectedLi = surahList.querySelector(`li[data-id="${chapterId}"]`);
        if(selectedLi) {
            selectedLi.classList.add('selected');
            selectedSurahText.textContent = selectedLi.textContent;
        }

        await loadChapterData(parseInt(chapterId));
    }

    /**
     * Select an Ayah programmatically
     */
    async function selectAyah(ayahNumber) {
        // Update UI Selection
        const items = ayahList.querySelectorAll('li');
        items.forEach(li => li.classList.remove('selected'));
        
        const selectedLi = ayahList.querySelector(`li[data-id="${ayahNumber}"]`);
        if(selectedLi) {
            selectedLi.classList.add('selected');
            selectedAyahText.textContent = selectedLi.textContent;
        }

        await displayAyahData(parseInt(ayahNumber));
    }

    /**
     * Update URL Hash
     */
    function updateUrlHash() {
        if (state.currentChapter && state.currentAyah) {
            window.location.hash = `${state.currentChapter.id}:${state.currentAyah}`;
        }
    }

    /**
     * Handle URL Hash on load or change
     */
    async function handleUrlHash() {
        const hash = window.location.hash.substring(1);
        if (hash) {
            const [chapterIdStr, ayahStr] = hash.split(':');
            const chapterId = parseInt(chapterIdStr);
            const ayah = parseInt(ayahStr);
            
            if (!isNaN(chapterId) && !isNaN(ayah)) {
                const chapter = state.chapters.find(c => c.id === chapterId);
                if (chapter && ayah >= 1 && ayah <= chapter.verses_count) {
                    await selectSurah(chapterId);
                    await selectAyah(ayah);
                    return true;
                }
            }
        }
        return false;
    }

    /**
     * Load data for a specific chapter
     */
    async function loadChapterData(chapterId, ayahToSelect = 1) {
        ui.showLoading();
        
        try {
            const chapter = state.chapters.find(c => c.id === chapterId);
            if (!chapter) return;
            
            state.currentChapter = chapter;
            
            // Populate Ayah dropdown
            populateAyahSelect(chapter.verses_count);
            
            // Pre-fetch Quran verses
            await dataLoader.loadQuranChapter(chapterId);
            
            // Pre-fetch currently selected tafsirs
            await dataLoader.loadMultipleTafsirs(state.selectedTafsirs, chapterId);
            
            // Select the specified ayah
            await selectAyah(ayahToSelect);
            
            // Update Surah UI list to highlight correct one
            populateSurahSelect();
            
        } catch (error) {
            console.error("Error loading chapter data:", error);
        } finally {
            ui.hideLoading();
        }
    }

    /**
     * Display data for the current Ayah
     */
    async function displayAyahData(ayahNumber) {
        if (!state.currentChapter) return;
        
        state.currentAyah = parseInt(ayahNumber);
        const chapterId = state.currentChapter.id;
        
        // Update header
        surahNameTitle.textContent = `سورة ${state.currentChapter.name_arabic}`;
        ayahNumberBadge.textContent = `الآية ${state.currentAyah}`;
        
        // Ensure data is loaded
        const verses = await dataLoader.loadQuranChapter(chapterId);
        
        // Ensure tafsirs are loaded (in case selection changed)
        await dataLoader.loadMultipleTafsirs(state.selectedTafsirs, chapterId);
        
        // Display Quran text
        if (verses) {
            const verse = verses.find(v => v.id === state.currentAyah || v.verse_key === `${chapterId}:${state.currentAyah}`);
            if (verse) {
                ui.renderQuranVerse(quranTextPanel, verse.text_uthmani);
            } else {
                quranTextPanel.innerHTML = "النص القرآني قيد التحميل... يرجى الانتظار واختيار الآية مرة أخرى.";
            }
        } else {
            quranTextPanel.innerHTML = "النص القرآني غير متوفر لهذه الآية.";
        }
        
        // Display Tafsirs
        const tafsirDataList = dataLoader.getAyahTafsirs(state.selectedTafsirs, chapterId, state.currentAyah);
        ui.renderTafsirCards(tafsirGrid, tafsirDataList);
        
        // Update navigation buttons
        updateNavigationButtons();
        
        // Update URL
        updateUrlHash();
    }

    /**
     * Update Prev/Next buttons state
     */
    function updateNavigationButtons() {
        if (!state.currentChapter || !state.currentAyah) return;
        
        btnPrevAyah.disabled = state.currentAyah <= 1;
        btnNextAyah.disabled = state.currentAyah >= state.currentChapter.verses_count;
    }

    /**
     * Handle Tafsir Checkbox changes
     */
    async function handleTafsirSelectionChange() {
        // Enforce max 4 selections
        const checkedBoxes = document.querySelectorAll('.tafsir-cb-label input[type="checkbox"]:checked');
        
        if (checkedBoxes.length > 4) {
            alert("يمكنك اختيار 4 تفاسير للمقارنة كحد أقصى.");
            this.checked = false; // Undo the check
            return;
        }
        
        // Update state
        state.selectedTafsirs = Array.from(checkedBoxes).map(cb => cb.value);
        
        // If we have an active chapter/ayah, reload display
        if (state.currentChapter && state.currentAyah) {
            ui.showLoading();
            await dataLoader.loadMultipleTafsirs(state.selectedTafsirs, state.currentChapter.id);
            await displayAyahData(state.currentAyah);
            ui.hideLoading();
        }
    }

    /**
     * Close all custom dropdowns
     */
    function closeAllDropdowns() {
        surahDropdown.classList.remove('open');
        ayahDropdown.classList.remove('open');
    }

    /**
     * Set up all event listeners
     */
    function setupEventListeners() {
        // Custom Dropdown UI Events
        surahDropdownHeader.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = surahDropdown.classList.contains('open');
            closeAllDropdowns();
            if (!isOpen) {
                surahDropdown.classList.add('open');
                surahSearch.focus();
            }
        });

        ayahDropdownHeader.addEventListener('click', (e) => {
            if (ayahDropdownHeader.classList.contains('disabled')) return;
            e.stopPropagation();
            const isOpen = ayahDropdown.classList.contains('open');
            closeAllDropdowns();
            if (!isOpen) {
                ayahDropdown.classList.add('open');
                ayahSearch.focus();
            }
        });

        // Search Events
        surahSearch.addEventListener('input', (e) => {
            populateSurahSelect(e.target.value);
        });

        ayahSearch.addEventListener('input', (e) => {
            if (state.currentChapter) {
                populateAyahSelect(state.currentChapter.verses_count, e.target.value);
            }
        });

        // Close dropdowns when clicking outside
        document.addEventListener('click', (e) => {
            if (!surahDropdown.contains(e.target) && !ayahDropdown.contains(e.target)) {
                closeAllDropdowns();
            }
        });
        
        // Prev Ayah
        btnPrevAyah.addEventListener('click', () => {
            if (state.currentAyah > 1) {
                selectAyah(state.currentAyah - 1);
            }
        });
        
        // Next Ayah
        btnNextAyah.addEventListener('click', () => {
            if (state.currentChapter && state.currentAyah < state.currentChapter.verses_count) {
                selectAyah(state.currentAyah + 1);
            }
        });
        
        // Tafsir checkboxes
        tafsirCheckboxes.forEach(cb => {
            cb.addEventListener('change', handleTafsirSelectionChange);
        });
        
        // Keyboard navigation (Left/Right arrows)
        document.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight' && !btnPrevAyah.disabled) {
                btnPrevAyah.click();
            } else if (e.key === 'ArrowLeft' && !btnNextAyah.disabled) {
                btnNextAyah.click();
            }
        });
    }

    // Start the app
    init();
});
