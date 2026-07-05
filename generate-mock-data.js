const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');

// Ensure directories exist
const dirs = [
    'data',
    'data/quran',
    'data/tafsir',
    'data/tafsir/ibn-kathir',
    'data/tafsir/jalalayn',
    'data/tafsir/sa-di',
    'data/tafsir/muyassar',
    'data/tafsir/baghawi',
    'data/tafsir/wasit'
];

dirs.forEach(dir => {
    const fullPath = path.join(__dirname, dir);
    if (!fs.existsSync(fullPath)) {
        fs.mkdirSync(fullPath, { recursive: true });
    }
});

// Mock Chapters
const chapters = [
    {
        id: 1,
        name_arabic: "الفاتحة",
        verses_count: 7
    },
    {
        id: 112,
        name_arabic: "الإخلاص",
        verses_count: 4
    },
    {
        id: 113,
        name_arabic: "الفلق",
        verses_count: 5
    },
    {
        id: 114,
        name_arabic: "الناس",
        verses_count: 6
    }
];

fs.writeFileSync(path.join(DATA_DIR, 'chapters.json'), JSON.stringify(chapters, null, 2));
console.log('Saved mock chapters.');

// Mock Quran Data (Al-Fatihah)
const fatihahVerses = [
    { id: 1, verse_key: "1:1", text_uthmani: "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ" },
    { id: 2, verse_key: "1:2", text_uthmani: "ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَـٰلَمِينَ" },
    { id: 3, verse_key: "1:3", text_uthmani: "ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ" },
    { id: 4, verse_key: "1:4", text_uthmani: "مَـٰلِكِ يَوْمِ ٱلدِّينِ" },
    { id: 5, verse_key: "1:5", text_uthmani: "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ" },
    { id: 6, verse_key: "1:6", text_uthmani: "ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ" },
    { id: 7, verse_key: "1:7", text_uthmani: "صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ" }
];
fs.writeFileSync(path.join(DATA_DIR, 'quran', '1.json'), JSON.stringify(fatihahVerses, null, 2));

// Mock Tafsirs for Al-Fatihah
const tafsirs = ['ibn-kathir', 'jalalayn', 'sa-di', 'muyassar', 'baghawi', 'wasit'];

tafsirs.forEach(tafsirKey => {
    const tafsirData = fatihahVerses.map((verse, index) => ({
        verse_key: verse.verse_key,
        text: `<p>هذا نص تفسير تجريبي (${tafsirKey}) للآية الكريمة: <span class="green">${verse.text_uthmani}</span></p><p>في التطبيق الحقيقي سيتم جلب التفسير كاملاً من خوادم Quran.com. عذراً، لا يمكن جلب البيانات الحقيقية حالياً بسبب قيود الاتصال في بيئة التطوير.</p>`
    }));
    
    fs.writeFileSync(path.join(DATA_DIR, 'tafsir', tafsirKey, '1.json'), JSON.stringify(tafsirData, null, 2));
});

console.log('Saved mock data for Al-Fatihah.');
