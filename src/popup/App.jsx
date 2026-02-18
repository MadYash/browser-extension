import { useState } from 'react'
import './index.css'

function App() {
  const [status, setStatus] = useState('idle');
  const [data, setData] = useState(null);
  const [count, setCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [isCrawling, setIsCrawling] = useState(false);

  const sendMessageWithRecovery = async (tabId, payload) => {
    try {
      return await chrome.tabs.sendMessage(tabId, payload);
    } catch (err) {
      const message = String(err?.message || '');
      if (!message.includes('Receiving end does not exist')) {
        throw err;
      }

      await chrome.scripting.executeScript({
        target: { tabId },
        files: ['contentScript.js']
      });

      return await chrome.tabs.sendMessage(tabId, payload);
    }
  };

  const handleScrape = async () => {
    setStatus('scraping');
    
    // Get active tab
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    // Check if we are on IndiaMART or a local test file
    if (!tab?.url?.includes('indiamart.com') && !tab?.url?.startsWith('file://')) {
      setStatus('error');
      // For testing, we might want to bypass this check or inject dummy data
      alert("Please navigate to IndiaMART dashboard or a local test file first.");
      return;
    }

    try {
      // Send message to content script
      const response = await sendMessageWithRecovery(tab.id, { action: "scrape_data" });
      
      if (response && response.success) {
        setData(response.data);
        setCount(response.count);
        setStatus('scraped');
      } else {
        setStatus('error');
        console.error("Scrape failed:", response);
      }
    } catch (err) {
      console.error("Communication error:", err);
      setStatus('error');
    }
  };

  const handleCrawl = async () => {
    setIsCrawling(true);
    setStatus('scraping');
    setCount(0);
    setCurrentPage(0);

     // Get active tab
     const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
     // Check if we are on IndiaMART or a local test file
     if (!tab?.url?.includes('indiamart.com') && !tab?.url?.startsWith('file://')) {
       setStatus('error');
       alert("Please navigate to IndiaMART dashboard or a local test file first.");
       setIsCrawling(false);
       return;
     }
 
     try {
       // Send message to content script
       // Note: Long running message might timeout if not handled properly, 
       // but for simple cases it usually works if the script keeps the port open.
       const response = await sendMessageWithRecovery(tab.id, { action: "scrape_all_pages" });
       
       if (response && response.success) {
         setData(response.data);
         setCount(response.count);
         setStatus('scraped');
       } else {
         setStatus('error');
         console.error("Crawl failed:", response);
       }
     } catch (err) {
       console.error("Communication error:", err);
       setStatus('error');
     } finally {
        setIsCrawling(false);
     }
  };

  const handleDownload = () => {
    if (!data) return;
    
    // Send data to background for download
    chrome.runtime.sendMessage({ 
      action: "download", 
      data: data,
      filename: "indiamart_leads.csv"
    }, (response) => {
        if (chrome.runtime.lastError) {
             console.error(chrome.runtime.lastError);
             return;
        }
       if (response && response.success) {
         setStatus('downloaded');
       } else {
         console.error("Download failed", response);
       }
    });
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center justify-center p-4">
      <h1 className="text-2xl font-bold text-blue-600 mb-6">IndiaMART Exporter</h1>
      
      <div className="bg-white shadow-md rounded-lg p-6 w-full max-w-sm">
        <div className="text-center mb-6">
            {status === 'idle' && <p className="text-gray-600">Ready to export leads.</p>}
            {status === 'scraping' && <p className="text-yellow-600 font-semibold animate-pulse">Scraping in progress...</p>}
            {status === 'scraped' && <p className="text-green-600 font-semibold">Found {count} leads!</p>}
            {status === 'downloaded' && <p className="text-blue-600 font-semibold">Download started!</p>}
            {status === 'error' && <p className="text-red-500 font-semibold">An error occurred.</p>}
        </div>

        <div className="space-y-3">
          <div className="flex gap-2">
            <button 
              onClick={handleScrape} 
              disabled={status === 'scraping' || isCrawling}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-2 text-sm rounded disabled:opacity-50 transition-colors"
            >
              {status === 'scraping' ? 'Scraping...' : 'Scrape Page'}
            </button>
            <button 
              onClick={handleCrawl} 
              disabled={status === 'scraping' || isCrawling}
              className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-medium py-2 px-2 text-sm rounded disabled:opacity-50 transition-colors"
            >
              {isCrawling ? 'Crawling...' : 'Scrape All'}
            </button>
          </div>
          
          {status === 'scraped' && (
            <button 
              onClick={handleDownload}
              className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded transition duration-150 ease-in-out"
            >
              Download CSV
            </button>
          )}
        </div>
      </div>
      
      <p className="mt-6 text-xs text-gray-400">Navigate to IndiaMART Seller Dashboard.</p>
    </div>
  )
}

export default App
