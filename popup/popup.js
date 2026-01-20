// Popup JavaScript - Simplified to just show QR code

// Initialize popup
document.addEventListener('DOMContentLoaded', async () => {
    await loadCurrentUrl();
    await generateQRForCurrentUrl();

    // Close button
    document.getElementById('close-btn').addEventListener('click', () => {
        window.close();
    });

    // Copy URL button
    document.getElementById('copy-url-btn').addEventListener('click', copyCurrentUrl);
});

// Load current tab URL
async function loadCurrentUrl() {
    try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab && tab.url) {
            document.getElementById('current-url').value = tab.url;
        }
    } catch (error) {
        console.error('Error loading current URL:', error);
        document.getElementById('current-url').value = 'Unable to load URL';
    }
}

// Generate QR code for current URL
async function generateQRForCurrentUrl() {
    const urlInput = document.getElementById('current-url');
    const url = urlInput.value;

    if (!url || url === 'Unable to load URL') {
        console.error('No URL to generate QR code');
        return;
    }

    try {
        showLoading(true);

        // Generate QR code with the actual URL
        generateQRCode(url, 'qr-canvas');

        console.log('QR code generated for:', url);
    } catch (error) {
        console.error('Error generating QR code:', error);
    } finally {
        showLoading(false);
    }
}

// Show loading overlay
function showLoading(show) {
    const overlay = document.getElementById('loading-overlay');
    if (show) {
        overlay.classList.remove('hidden');
    } else {
        overlay.classList.add('hidden');
    }
}

// Copy current URL to clipboard
async function copyCurrentUrl() {
    const urlInput = document.getElementById('current-url');
    const url = urlInput.value;

    if (!url || url === 'Unable to load URL') {
        return;
    }

    try {
        await navigator.clipboard.writeText(url);

        // Visual feedback - change button color briefly
        const btn = document.getElementById('copy-url-btn');
        btn.style.background = '#10b981';
        setTimeout(() => {
            btn.style.background = '';
        }, 1000);

        console.log('URL copied to clipboard');
    } catch (error) {
        console.error('Error copying URL:', error);
    }
}
