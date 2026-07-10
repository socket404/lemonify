const fs = require('fs');
const path = require('path');

const srcDir = "C:\\Users\\NEW\\.gemini\\antigravity-ide\\brain\\a5967b0e-8f23-4e48-9d52-e9eb4831b368";
const destDir = path.join(__dirname, '..', 'src', 'assets', 'images');

if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
}

const imagesToCopy = [
    { src: 'profile_card_bg_1781418192671.png', dest: 'profile_bg.png' },
    { src: 'profile_bg_cosmic_1781421521712.png', dest: 'profile_bg_cosmic.png' },
    { src: 'profile_bg_cyberpunk_1781421549212.png', dest: 'profile_bg_cyberpunk.png' },
    { src: 'profile_bg_mesh_1781421575351.png', dest: 'profile_bg_mesh.png' },
    { src: 'media__1781422219465.jpg', dest: 'logo.jpg' }
];

for (const img of imagesToCopy) {
    const srcPath = path.join(srcDir, img.src);
    const destPath = path.join(destDir, img.dest);
    if (fs.existsSync(srcPath)) {
        try {
            fs.copyFileSync(srcPath, destPath);
            console.log(`[OK] Copied ${img.src} -> ${destPath}`);
        } catch (err) {
            console.error(`[Error] Failed to copy ${img.src}:`, err.message);
        }
    } else {
        console.warn(`[Warning] Source file not found: ${srcPath}`);
    }
}
console.log('Copy alternatives and logo complete!');
