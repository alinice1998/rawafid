const fs = require('fs');
const path = require('path');
const https = require('https');

const DATA_DIR = path.join(__dirname, 'data');

// Helper to make HTTPS requests
function fetchJson(url) {
    return new Promise((resolve, reject) => {
        https.get(url, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    resolve(JSON.parse(data));
                } catch (e) {
                    reject(new Error(`Failed to parse JSON from ${url}: ${e.message}`));
                }
            });
        }).on('error', reject);
    });
}

// Sleep helper to avoid rate limits
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function fetchChapters() {
    console.log('Fetching chapters list...');
    const url = 'https://api.quran.com/api/v4/chapters';
    const data = await fetchJson(url);
    const filePath = path.join(DATA_DIR, 'chapters.json');
    fs.writeFileSync(filePath, JSON.stringify(data.chapters, null, 2));
    console.log(`Saved ${data.chapters.length} chapters.`);
    return data.chapters;
}

async function fetchQuranVerses(chapterId) {
    console.log(`Fetching verses for chapter ${chapterId}...`);
    // Using uthmani script
    const url = `https://api.quran.com/api/v4/quran/verses/uthmani?chapter_number=${chapterId}`;
    const data = await fetchJson(url);
    const filePath = path.join(DATA_DIR, 'quran', `${chapterId}.json`);
    fs.writeFileSync(filePath, JSON.stringify(data.verses, null, 2));
    console.log(`Saved ${data.verses.length} verses for chapter ${chapterId}.`);
}

// API v4 IDs for tafsirs
const TAFSIR_IDS = {
    'muyassar': 16,
    'baghawi': 94,
    'wasit': 93
};

async function fetchTafsirFromQuranCom(tafsirKey, tafsirId, chapterId, versesCount) {
    console.log(`Fetching ${tafsirKey} for chapter ${chapterId}...`);
    const versesTafsir = [];
    
    for (let ayah = 1; ayah <= versesCount; ayah++) {
        const url = `https://api.quran.com/api/v4/tafsirs/${tafsirId}/by_ayah/${chapterId}:${ayah}`;
        try {
            const data = await fetchJson(url);
            if (data && data.tafsir) {
                versesTafsir.push({
                    verse_key: `${chapterId}:${ayah}`,
                    text: data.tafsir.text
                });
            }
            await sleep(200); // 200ms delay to respect rate limits
        } catch (error) {
            console.error(`Error fetching ${tafsirKey} ${chapterId}:${ayah}:`, error.message);
        }
    }
    
    const filePath = path.join(DATA_DIR, 'tafsir', tafsirKey, `${chapterId}.json`);
    fs.writeFileSync(filePath, JSON.stringify(versesTafsir, null, 2));
    console.log(`Saved ${tafsirKey} for chapter ${chapterId}.`);
}

// Map CDN names
const CDN_TAFSIRS = {
    'ibn-kathir': 'ar-tafsir-ibn-kathir',
    'jalalayn': 'ar-tafseer-al-jalalayn',
    'sa-di': 'ar-tafsir-al-sa-di'
};

async function fetchTafsirFromCdn(tafsirKey, cdnName, chapterId) {
    console.log(`Fetching ${tafsirKey} (CDN) for chapter ${chapterId}...`);
    const url = `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@main/tafsir/${cdnName}/${chapterId}.json`;
    try {
        const data = await fetchJson(url);
        // Format to match our structure if needed, or save directly
        // The CDN returns an array of objects with {text: "..."} which matches verse numbers index + 1
        const formattedData = data.map((item, index) => ({
            verse_key: `${chapterId}:${index + 1}`,
            text: item.text
        }));
        
        const filePath = path.join(DATA_DIR, 'tafsir', tafsirKey, `${chapterId}.json`);
        fs.writeFileSync(filePath, JSON.stringify(formattedData, null, 2));
        console.log(`Saved ${tafsirKey} for chapter ${chapterId}.`);
    } catch (error) {
        console.error(`Error fetching ${tafsirKey} ${chapterId}:`, error.message);
    }
}

async function main() {
    // For testing/initial setup, we'll fetch Al-Fatihah (1) and the last 3 surahs (112, 113, 114)
    // To fetch all, change this to chapterId <= 114
    const TARGET_CHAPTERS = [1, 112, 113, 114]; 
    
    try {
        const chapters = await fetchChapters();
        
        for (const chapterId of TARGET_CHAPTERS) {
            const chapter = chapters.find(c => c.id === chapterId);
            if (!chapter) continue;
            
            // 1. Fetch Quran text
            await fetchQuranVerses(chapterId);
            
            // 2. Fetch Tafsirs from Quran.com API
            for (const [key, id] of Object.entries(TAFSIR_IDS)) {
                await fetchTafsirFromQuranCom(key, id, chapterId, chapter.verses_count);
            }
            
            // 3. Fetch Tafsirs from CDN
            for (const [key, cdnName] of Object.entries(CDN_TAFSIRS)) {
                await fetchTafsirFromCdn(key, cdnName, chapterId);
            }
            
            console.log(`--- Completed chapter ${chapterId} ---`);
        }
        console.log('Data fetching complete!');
    } catch (error) {
        console.error('An error occurred:', error);
    }
}

main();
