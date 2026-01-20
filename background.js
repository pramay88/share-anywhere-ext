// Background Service Worker
// Handles context menus and background tasks

// Create context menu on installation
chrome.runtime.onInstalled.addListener(() => {
    // Create context menu for selected text
    chrome.contextMenus.create({
        id: 'share-selected-text',
        title: 'Share with ShareAnywhere',
        contexts: ['selection']
    });

    console.log('ShareAnywhere extension installed');
});

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === 'share-selected-text') {
        const selectedText = info.selectionText;

        // Store selected text in storage for popup to access
        chrome.storage.local.set({
            pendingText: selectedText,
            pendingTextTimestamp: Date.now()
        });

        // Open popup (or you could open a new window)
        chrome.action.openPopup();
    }
});

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'getSelectedText') {
        // Get pending text from storage
        chrome.storage.local.get(['pendingText', 'pendingTextTimestamp'], (result) => {
            // Only return text if it was set in the last 5 seconds
            const isRecent = result.pendingTextTimestamp &&
                (Date.now() - result.pendingTextTimestamp) < 5000;

            if (isRecent && result.pendingText) {
                sendResponse({ text: result.pendingText });
                // Clear pending text
                chrome.storage.local.remove(['pendingText', 'pendingTextTimestamp']);
            } else {
                sendResponse({ text: null });
            }
        });

        return true; // Keep channel open for async response
    }
});

console.log('ShareAnywhere background service worker loaded');
