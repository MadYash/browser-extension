// background.js: Service Worker
// Handles downloads and file generation

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "download") {
        const { data, filename } = request;
        
        try {
            // Generate CSV string
            const headers = Object.keys(data[0] || {});
            const csvRows = [
                headers.join(","), 
                ...data.map(row => headers.map(h => {
                    const cell = row[h] === null || row[h] === undefined ? "" : row[h];
                    // Escape double quotes and handle special characters
                    const stringCell = String(cell).replace(/"/g, '""');
                    return `"${stringCell}"`;
                }).join(","))
            ];
            
            const csvString = csvRows.join("\n");
            const blob = new Blob([csvString], { type: "text/csv" }); // This won't work in SW contexts directly the same way
            
            // In a Service Worker, we can generate a data URL using FileReader logic if available, 
            // but Blob URL creation works slightly differently. actually URL.createObjectURL is supported 
            // in some SW contexts but revoked quickly.
            // A better way for extensions is often to use a strict detailed approach:
            
            // Actually, we can just use data URI for small files, or the proper way:
            const reader = new FileReader();
            reader.readAsDataURL(blob);
            reader.onloadend = function() {
                const base64data = reader.result;
                chrome.downloads.download({
                    url: base64data,
                    filename: filename || "data.csv"
                }, (downloadId) => {
                    if (chrome.runtime.lastError) {
                        console.error("Download failed:", chrome.runtime.lastError);
                        sendResponse({ success: false, error: chrome.runtime.lastError.message });
                    } else {
                        console.log("Download started with ID:", downloadId);
                        sendResponse({ success: true, downloadId });
                    }
                });
            }
            
            return true; // async response
        } catch (error) {
            console.error("Error generating CSV:", error);
            sendResponse({ success: false, error: error.message });
        }
    }
});
