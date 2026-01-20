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
            return tab.url;
        }
    } catch (error) {
        console.error('Error loading current URL:', error);
        document.getElementById('current-url').value = 'Unable to load URL';
        return null;
    }
}

// Check if URL is a browser internal page
function isBrowserInternalPage(url) {
    if (!url) return true;

    const internalProtocols = [
        'chrome://',
        'chrome-extension://',
        'brave://',
        'edge://',
        'about:',
        'file://',
        'view-source:'
    ];

    return internalProtocols.some(protocol => url.startsWith(protocol));
}

// Generate QR code for current URL
async function generateQRForCurrentUrl() {
    const urlInput = document.getElementById('current-url');
    const url = urlInput.value;

    if (!url || url === 'Unable to load URL') {
        showMessage('No URL available');
        return;
    }

    // Check if it's a browser internal page
    if (isBrowserInternalPage(url)) {
        showMessage('QR codes cannot be generated for browser internal pages');
        return;
    }

    try {
        showLoading(true);

        // Generate QR code with the actual URL
        generateQRCode(url, 'qr-canvas');

        console.log('QR code generated for:', url);
    } catch (error) {
        console.error('Error generating QR code:', error);
        showMessage('Failed to generate QR code');
    } finally {
        showLoading(false);
    }
}

// Show message in QR container
function showMessage(message) {
    const qrContainer = document.getElementById('qr-canvas');
    qrContainer.innerHTML = `<p style="color: var(--text-secondary); font-size: 13px; padding: 20px;">${message}</p>`;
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

    // Don't copy browser internal URLs
    if (isBrowserInternalPage(url)) {
        return;
    }

    try {
        await navigator.clipboard.writeText(url);

        // Visual feedback - change button color briefly
        const btn = document.getElementById('copy-url-btn');
        btn.style.background = '#58504fff';
        setTimeout(() => {
            btn.style.background = '';
        }, 1000);

        console.log('URL copied to clipboard');
    } catch (error) {
        console.error('Error copying URL:', error);
    }
}
