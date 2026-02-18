// indiamart.js
// Scraper for IndiaMART dashboard

export class IndiaMartScraper {
    constructor() {
        this.name = "IndiaMART";
    }

    scrape(doc) {
        let data = [];
        
        try {
            // Strategy 1: Modern IndiaMART Dashboard (ag-grid)
            data = this.scrapeAgGrid(doc);
            if (data.length > 0) return data;

            // Strategy 2: Standard HTML Tables (Generic Fallback)
            data = this.scrapeStandardTable(doc);
            if (data.length > 0) return data;

            // Strategy 3: Generic List/Card Structure
            data = this.scrapeGenericList(doc);
            
            console.log(`Scraped ${data.length} items.`);
            return data;
        } catch (error) {
            console.error("Scraping error:", error);
            throw error;
        }
    }

    scrapeAgGrid(doc) {
        const data = [];
        const rows = doc.querySelectorAll('.ag-center-cols-container .ag-row');
        
        rows.forEach(row => {
            const item = {};
            const source = row.querySelector('[col-id="source"] .bl_unfld_new, [col-id="source"] .sourceIcon')?.getAttribute('title') || row.querySelector('[col-id="source"]')?.textContent?.trim();
            const product = row.querySelector('[col-id="requirement"]')?.textContent?.trim();
            
            const senderCell = row.querySelector('[col-id="sender"]');
            const buyerName = senderCell?.querySelector('.sender-name')?.textContent?.trim();
            const buyerPhone = senderCell?.querySelector('.sender-phone')?.textContent?.trim();
            
            const location = row.querySelector('[col-id="location"]')?.textContent?.trim();
            const date = row.querySelector('[col-id="datetime"] .date-cell')?.textContent?.trim();
            
            if (buyerName || product || buyerPhone) {
                item["Source"] = source || "";
                item["Product"] = product || "";
                item["Buyer Name"] = buyerName || "";
                item["Contact Info"] = buyerPhone || "";
                item["Location"] = location || "";
                item["Date"] = date || "";
                data.push(item);
            }
        });
        return data;
    }

    scrapeStandardTable(doc) {
        const data = [];
        const tables = doc.querySelectorAll('table');
        
        tables.forEach(table => {
            // Try to find headers
            const headers = Array.from(table.querySelectorAll('th')).map(th => th.textContent.trim());
            const rows = table.querySelectorAll('tr');
            
            rows.forEach(row => {
                const cells = row.querySelectorAll('td');
                if (cells.length === 0) return; // Skip header row or empty rows

                const item = {};
                // Strategy: Map by header index if available, else look for content patterns
                if (headers.length > 0 && headers.length === cells.length) {
                    headers.forEach((header, index) => {
                        item[header] = cells[index].textContent.trim();
                    });
                } else {
                    // Fallback: Heuristic extraction
                    item["Column 1"] = cells[0]?.textContent?.trim() || "";
                    item["Column 2"] = cells[1]?.textContent?.trim() || "";
                    // Try to identify phone numbers or emails
                    cells.forEach(cell => {
                        const text = cell.textContent.trim();
                        if (/^\d{10}$/.test(text.replace(/\D/g, ''))) item["Phone"] = text;
                        if (text.includes('@')) item["Email"] = text;
                    });
                }
                
                if (Object.keys(item).length > 0) data.push(item);
            });
        });
        return data;
    }

    scrapeGenericList(doc) {
        const data = [];
        // Look for common list item class names used in dashboards
        const rows = doc.querySelectorAll('.lead-row, .order-row, .list-item, .card, .row');
        
        rows.forEach(row => {
            const item = {};
            // Try to find common fields by class name
            const name = row.querySelector('.name, .buyer-name, .title, .sender-name')?.textContent?.trim();
            const phone = row.querySelector('.phone, .mobile, .contact, .sender-phone')?.textContent?.trim();
            const email = row.querySelector('.email')?.textContent?.trim();
            const product = row.querySelector('.product, .item-name, .requirement')?.textContent?.trim();
            
            if (name || phone || product) {
                item["Name"] = name || "";
                item["Phone"] = phone || "";
                item["Email"] = email || "";
                item["Product"] = product || "";
                data.push(item);
            }
        });
        return data;
    }
}
