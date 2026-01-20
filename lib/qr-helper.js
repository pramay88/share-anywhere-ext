// Generate QR code
function generateQRCode(url, containerId) {
    const container = document.getElementById(containerId);
    if (!container) {
        console.error('QR container not found:', containerId);
        return;
    }

    // Clear previous QR code
    container.innerHTML = '';

    // Create QR code using QRCode library
    try {
        if (typeof QRCode === 'undefined') {
            console.error('QRCode library not loaded');
            container.innerHTML = '<p style="color: red; font-size: 12px;">QR library not loaded</p>';
            return;
        }

        new QRCode(container, {
            text: url,
            width: 200,
            height: 200,
            colorDark: "#000000",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.H
        });

        console.log('QR code generated for:', url);
    } catch (error) {
        console.error('Error generating QR code:', error);
        container.innerHTML = '<p style="color: red; font-size: 12px;">QR generation failed</p>';
    }
}
