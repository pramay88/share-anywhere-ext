// Share Service - Handles share code generation and Firebase operations

// Initialize Firebase (will be loaded from CDN in popup.html)
let db = null;
let firebaseApp = null;

function initializeFirebase() {
    if (db) return db;

    // Check if Firebase is loaded
    if (typeof firebase === 'undefined') {
        console.error('Firebase is not loaded! Check if CDN scripts are loading.');
        throw new Error('Firebase SDK not loaded. Please reload the extension.');
    }

    if (typeof window.firebaseConfig === 'undefined') {
        console.error('Firebase config is not loaded!');
        throw new Error('Firebase configuration not found.');
    }

    try {
        // Initialize Firebase app if not already initialized
        if (!firebaseApp) {
            // Check if already initialized
            if (firebase.apps.length === 0) {
                firebaseApp = firebase.initializeApp(window.firebaseConfig);
                console.log('Firebase initialized successfully');
            } else {
                firebaseApp = firebase.apps[0];
                console.log('Using existing Firebase app');
            }
        }

        db = firebase.firestore();
        console.log('Firestore initialized successfully');
        return db;
    } catch (error) {
        console.error('Error initializing Firebase:', error);
        throw error;
    }
}

// Generate random 6-character share code
function generateShareCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
}

// Check if share code is unique
async function isShareCodeUnique(code) {
    try {
        const firestore = initializeFirebase();
        const snapshot = await firestore
            .collection('transfers')
            .where('share_code', '==', code)
            .limit(1)
            .get();

        return snapshot.empty;
    } catch (error) {
        console.error('Error checking code uniqueness:', error);
        throw error;
    }
}

// Create text transfer
async function createTextTransfer(text, customCode = null, expiresInHours = 24) {
    try {
        const firestore = initializeFirebase();

        // Generate or validate share code
        let shareCode;
        if (customCode && customCode.length >= 6) {
            const isUnique = await isShareCodeUnique(customCode);
            if (!isUnique) {
                throw new Error('This code is already in use. Please choose another.');
            }
            shareCode = customCode.toUpperCase();
        } else {
            // Generate unique code
            let attempts = 0;
            do {
                shareCode = generateShareCode();
                attempts++;
                if (attempts > 10) {
                    throw new Error('Failed to generate unique code. Please try again.');
                }
            } while (!(await isShareCodeUnique(shareCode)));
        }

        // Calculate expiration
        const expiresAt = expiresInHours
            ? new Date(Date.now() + expiresInHours * 60 * 60 * 1000)
            : null;

        // Create transfer record
        const transferData = {
            share_code: shareCode,
            type: 'text',
            text_content: text,
            created_at: firebase.firestore.FieldValue.serverTimestamp(),
            expires_at: expiresAt,
            metadata: {
                character_count: text.length,
                source: 'chrome-extension'
            }
        };

        const docRef = await firestore.collection('transfers').add(transferData);

        console.log('Text transfer created:', shareCode);
        return {
            shareCode,
            transferId: docRef.id
        };
    } catch (error) {
        console.error('Error creating text transfer:', error);
        throw error;
    }
}

// Create URL transfer
async function createUrlTransfer(url, customCode = null, expiresInHours = 24) {
    try {
        const firestore = initializeFirebase();

        // Generate or validate share code
        let shareCode;
        if (customCode && customCode.length >= 6) {
            const isUnique = await isShareCodeUnique(customCode);
            if (!isUnique) {
                throw new Error('This code is already in use. Please choose another.');
            }
            shareCode = customCode.toUpperCase();
        } else {
            // Generate unique code
            let attempts = 0;
            do {
                shareCode = generateShareCode();
                attempts++;
                if (attempts > 10) {
                    throw new Error('Failed to generate unique code. Please try again.');
                }
            } while (!(await isShareCodeUnique(shareCode)));
        }

        // Calculate expiration
        const expiresAt = expiresInHours
            ? new Date(Date.now() + expiresInHours * 60 * 60 * 1000)
            : null;

        // Create transfer record with URL as text content (same as QuickShare)
        const transferData = {
            share_code: shareCode,
            type: 'text',
            text_content: url,
            created_at: firebase.firestore.FieldValue.serverTimestamp(),
            expires_at: expiresAt,
            metadata: {
                url: url,
                source: 'chrome-extension',
                isUrl: true
            }
        };

        const docRef = await firestore.collection('transfers').add(transferData);

        console.log('URL transfer created:', shareCode);
        return {
            shareCode,
            transferId: docRef.id
        };
    } catch (error) {
        console.error('Error creating URL transfer:', error);
        throw error;
    }
}

// Get web app base URL (you can configure this)
function getWebAppUrl() {
    // Update this to your actual web app URL
    return 'https://share-anywhere.vercel.app';
}

// Generate receive URL
function getReceiveUrl(shareCode) {
    return `${getWebAppUrl()}/receive?code=${encodeURIComponent(shareCode)}`;
}

// Log that share service is loaded
console.log('Share service loaded. Firebase available:', typeof firebase !== 'undefined');
