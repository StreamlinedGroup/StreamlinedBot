const Parser = require('rss-parser');
const cron = require('node-cron');

const parser = new Parser();

const sentItems = new Map();
const feeds = [
    "https://nitter.net/arno_maris/rss"
]

exports.start = function() {
    cron.schedule('*/1 * * * *', async () => {
        for (const feedUrl of feeds) {
            try {
                const feed = await parser.parseURL(feedUrl);
                for (const item of feed.items) {
                    if (!sentItems.has(item.link)) {
                        console.log(`New item found: ${item.title} - ${item.link}`);
                        sentItems.set(item.link, true);
                    }
                }
            } catch (error) {
                console.error(`Error fetching feed ${feedUrl}:`, error);
            }
        }
    });
}