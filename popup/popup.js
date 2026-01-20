// Popup JavaScript - Main interaction logic
// Firebase and share service functions are loaded globally from previous scripts

// DOM Elements
let currentTab = 'url';
let currentShareCode = null;

// Initialize popup
document.addEventListener('DOMContentLoaded', async () => {
    await initializeUI();
    await loadCurrentUrl();
    setupEventListeners();

    // Auto-share the current URL when extension opens
    setTimeout(async () => {
        await shareUrl();
    }, 500);
});

// Initialize UI
async function initializeUI() {
    // Set up tab switching
    const tabButtons = document.querySelectorAll('.tab-btn');
    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
}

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

// Switch tabs
function switchTab(tabName) {
    currentTab = tabName;

    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
    });

    // Update tab panes
    document.querySelectorAll('.tab-pane').forEach(pane => {
        pane.classList.toggle('active', pane.id === `${tabName}-tab`);
    });
}

// Setup event listeners
function setupEventListeners() {
    // URL Tab
    document.getElementById('copy-url-btn').addEventListener('click', copyCurrentUrl);
    document.getElementById('share-url-btn').addEventListener('click', shareUrl);
    document.getElementById('copy-code-btn').addEventListener('click', () => copyToClipboard(currentShareCode, 'Code'));
    document.getElementById('copy-link-btn').addEventListener('click', copyShareLink);

    // Text Tab
    document.getElementById('text-input').addEventListener('input', updateTextStats);
    document.getElementById('share-text-btn').addEventListener('click', shareText);
    document.getElementById('copy-text-code-btn').addEventListener('click', () => copyToClipboard(currentShareCode, 'Code'));
    document.getElementById('copy-text-link-btn').addEventListener('click', copyShareLink);
}

// Copy current URL to clipboard
async function copyCurrentUrl() {
    const urlInput = document.getElementById('current-url');
    try {
        await navigator.clipboard.writeText(urlInput.value);
        showToast('URL copied to clipboard!');
    } catch (error) {
        console.error('Error copying URL:', error);
        showToast('Failed to copy URL', 'error');
    }
}

// Share URL
async function shareUrl() {
    const urlInput = document.getElementById('current-url');
    const url = urlInput.value;

    if (!url || url === 'Unable to load URL') {
        showToast('No URL to share', 'error');
        return;
    }

    try {
        showLoading(true);

        const result = await createUrlTransfer(url);
        currentShareCode = result.shareCode;

        // Display share code
        document.getElementById('url-share-code').textContent = result.shareCode;

        // Generate QR code
        const receiveUrl = getReceiveUrl(result.shareCode);
        generateQRCode(receiveUrl, 'qr-canvas');

        // Show result
        document.getElementById('url-result').classList.remove('hidden');

        showToast('URL shared successfully!');
    } catch (error) {
        console.error('Error sharing URL:', error);
        showToast(error.message || 'Failed to share URL', 'error');
    } finally {
        showLoading(false);
    }
}

// Update text stats
function updateTextStats() {
    const textInput = document.getElementById('text-input');
    const text = textInput.value;

    const characters = text.length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;

    document.getElementById('text-stats').innerHTML = `
        <span>${characters.toLocaleString()} characters</span>
        <span>${words.toLocaleString()} words</span>
    `;
}

// Share text
async function shareText() {
    const textInput = document.getElementById('text-input');
    const text = textInput.value.trim();

    if (!text) {
        showToast('Please enter some text to share', 'error');
        return;
    }

    try {
        showLoading(true);

        const result = await createTextTransfer(text);
        currentShareCode = result.shareCode;

        // Display share code
        document.getElementById('text-share-code').textContent = result.shareCode;

        // Generate QR code
        const receiveUrl = getReceiveUrl(result.shareCode);
        generateQRCode(receiveUrl, 'text-qr-canvas');

        // Show result
        document.getElementById('text-result').classList.remove('hidden');

        showToast('Text shared successfully!');
    } catch (error) {
        console.error('Error sharing text:', error);
        showToast(error.message || 'Failed to share text', 'error');
    } finally {
        showLoading(false);
    }
}

// Copy to clipboard
async function copyToClipboard(text, label = 'Text') {
    try {
        await navigator.clipboard.writeText(text);
        showToast(`${label} copied to clipboard!`);
    } catch (error) {
        console.error('Error copying to clipboard:', error);
        showToast(`Failed to copy ${label.toLowerCase()}`, 'error');
    }
}

// Copy share link
async function copyShareLink() {
    if (!currentShareCode) {
        showToast('No share code available', 'error');
        return;
    }

    const link = getReceiveUrl(currentShareCode);
    await copyToClipboard(link, 'Link');
}

// Generate QR code
function generateQRCode(url, canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    // Use QRCode library (loaded from CDN)
    QRCode.toCanvas(canvas, url, {
        width: 200,
        margin: 2,
        color: {
            dark: '#000000',
            light: '#FFFFFF'
        }
    }, (error) => {
        if (error) {
            console.error('Error generating QR code:', error);
        }
    });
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

// Show toast notification
function showToast(message, type = 'success') {
    // Create toast element
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    toast.style.cssText = `
        position: fixed;
        bottom: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: ${type === 'error' ? '#ef4444' : '#10b981'};
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 500;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        z-index: 10000;
        animation: slideUp 0.3s ease;
    `;

    document.body.appendChild(toast);

    // Remove after 3 seconds
    setTimeout(() => {
        toast.style.animation = 'slideDown 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Add CSS animations for toast
const style = document.createElement('style');
style.textContent = `
    @keyframes slideUp {
        from {
            opacity: 0;
            transform: translateX(-50%) translateY(20px);
        }
        to {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
        }
    }
    
    @keyframes slideDown {
        from {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
        }
        to {
            opacity: 0;
            transform: translateX(-50%) translateY(20px);
        }
    }
`;
document.head.appendChild(style);
