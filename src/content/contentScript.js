// contentScript.js
// Handles DOM scraping and messaging

import { getScraper } from '../scrapers/factory';

async function scrapeAllPages(scraper) {
    let allData = [];
    let pageCount = 0;
    
    // Scrape first page immediately
    let currentPageData = scraper.scrape(document);
    allData = [...allData, ...currentPageData];
    pageCount++;
    console.log(`Page ${pageCount} scraped. Found ${currentPageData.length} items.`);

    // Loop until no more pages or limit reached
    while (true) {
        // Find 'Next' button
        // Specific selector for IndiaMART ag-grid next button
        const nextBtn = document.querySelector('.ag-paging-button[ref="btNext"]');
        
        // Check if button exists and is not disabled
        // ag-grid adds 'ag-disabled' class when on last page
        if (!nextBtn || nextBtn.classList.contains('ag-disabled')) {
            console.log("No more pages (next button disabled or missing).");
            break;
        }

        console.log("Clicking Next...");
        nextBtn.click();
        
        // Wait for data to load - simplistic 2s delay
        // Better approach: Wait for network idle or DOM change, but simplistic works for now
        await new Promise(r => setTimeout(r, 2000));
        
        // Scrape new page
        currentPageData = scraper.scrape(document);
        allData = [...allData, ...currentPageData];
        pageCount++;
        console.log(`Page ${pageCount} scraped. Total items: ${allData.length}`);
        
        // Safety Break: Stop after 50 pages to prevent infinite loops during testing
        if (pageCount >= 50) break;
    }

    return { success: true, count: allData.length, data: allData };
}

// Listen for messages/commands from popup
if (!window.__INDIAMART_EXPORTER_LISTENER__) {
    window.__INDIAMART_EXPORTER_LISTENER__ = true;

    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "scrape_data") {
        try {
            const hostname = window.location.hostname;
            const scraper = getScraper(hostname);
            
            if (scraper) {
                const data = scraper.scrape(document);
                sendResponse({ success: true, count: data.length, data });
            } else {
                sendResponse({ success: false, error: "No scraper found for this domain." });
            }
        } catch (error) {
            console.error("Scraping error:", error);
            sendResponse({ success: false, error: error.message });
        }
    } else if (request.action === "scrape_all_pages") {
        (async () => {
             try {
                const hostname = window.location.hostname;
                const scraper = getScraper(hostname);
                
                if (scraper) {
                    const result = await scrapeAllPages(scraper);
                    sendResponse(result);
                } else {
                    sendResponse({ success: false, error: "No scraper found for this domain." });
                }
            } catch (error) {
                console.error("Crawling error:", error);
                sendResponse({ success: false, error: error.message });
            }
        })();
        return true; // Keep channel open for async response
    }
    return true; // async response
    });
}
