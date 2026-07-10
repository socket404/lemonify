const fs = require('fs');
const path = require('path');
const https = require('https');

const assetsDir = path.join(__dirname, '..', 'src', 'assets');
const fontsDir = path.join(assetsDir, 'fonts');
const imagesDir = path.join(assetsDir, 'images');

// Make directories
if (!fs.existsSync(fontsDir)) {
    fs.mkdirSync(fontsDir, { recursive: true });
}
if (!fs.existsSync(imagesDir)) {
    fs.mkdirSync(imagesDir, { recursive: true });
}

// 1. Copy background image from brain artifacts if available
const brainBgPath = "C:\\Users\\NEW\\.gemini\\antigravity-ide\\brain\\a5967b0e-8f23-4e48-9d52-e9eb4831b368\\profile_card_bg_1781418192671.png";
const destBgPath = path.join(imagesDir, 'profile_bg.png');

if (fs.existsSync(brainBgPath)) {
    try {
        fs.copyFileSync(brainBgPath, destBgPath);
        console.log(`[OK] Copied background image to: ${destBgPath}`);
    } catch (err) {
        console.error(`[Error] Failed to copy background image:`, err);
    }
} else {
    console.log(`[Info] Brain background image not found at ${brainBgPath}.`);
}

// 2. Download Poppins fonts from Google Fonts repo
const fontsToDownload = [
    {
        name: 'Poppins-Regular.ttf',
        url: 'https://github.com/google/fonts/raw/main/ofl/poppins/Poppins-Regular.ttf'
    },
    {
        name: 'Poppins-Medium.ttf',
        url: 'https://github.com/google/fonts/raw/main/ofl/poppins/Poppins-Medium.ttf'
    },
    {
        name: 'Poppins-SemiBold.ttf',
        url: 'https://github.com/google/fonts/raw/main/ofl/poppins/Poppins-SemiBold.ttf'
    },
    {
        name: 'Poppins-Bold.ttf',
        url: 'https://github.com/google/fonts/raw/main/ofl/poppins/Poppins-Bold.ttf'
    }
];

function downloadFile(url, dest) {
    return new Promise((resolve, reject) => {
        const file = fs.createWriteStream(dest);
        https.get(url, (response) => {
            if (response.statusCode === 302 || response.statusCode === 301) {
                // Handle redirect
                downloadFile(response.headers.location, dest).then(resolve).catch(reject);
                return;
            }
            if (response.statusCode !== 200) {
                reject(new Error(`Failed to get '${url}' (Status Code: ${response.statusCode})`));
                return;
            }
            response.pipe(file);
            file.on('finish', () => {
                file.close();
                resolve();
            });
        }).on('error', (err) => {
            fs.unlink(dest, () => {}); // Delete local temp file
            reject(err);
        });
    });
}

async function setupFonts() {
    for (const font of fontsToDownload) {
        const dest = path.join(fontsDir, font.name);
        if (fs.existsSync(dest)) {
            console.log(`[OK] Font ${font.name} already exists.`);
            continue;
        }
        console.log(`[Downloading] ${font.name} ...`);
        try {
            await downloadFile(font.url, dest);
            console.log(`[OK] Downloaded ${font.name}`);
        } catch (err) {
            console.error(`[Error] Failed to download ${font.name}:`, err.message);
        }
    }
    console.log('[Setup Complete] All assets verified!');
}

setupFonts();
