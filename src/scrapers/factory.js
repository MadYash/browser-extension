import { IndiaMartScraper } from './indiamart';

export function getScraper(hostname) {
    if (hostname.includes('indiamart.com') || hostname === '' || window.location.protocol === 'file:') {
        return new IndiaMartScraper();
    }
    // Add other scrapers here
    return null;
}
