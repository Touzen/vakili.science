const { fetchPressBlogPosts } = require("../lib/pressHelpers");

const PRESS_FEED_URL =
    process.env.PRESS_FEED_URL || "https://thomasvakili.se/press-feed.json";

module.exports = async function () {
    return fetchPressBlogPosts(PRESS_FEED_URL);
};
