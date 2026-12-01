const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
    normalizePressFeed,
    groupPressPostsByLang,
    fetchPressBlogPosts,
} = require("../lib/pressHelpers");

describe("normalizePressFeed", () => {
    it("normalizes, filters invalid items, and sorts newest-first", () => {
        const payload = {
            generatedAt: "2026-12-01T00:00:00Z",
            items: [
                {
                    title: "  Older Swedish essay  ",
                    url: "https://thomasvakili.se/posts/old/",
                    date: "2025-05-01",
                    lang: "SV",
                    description: "  Summary  ",
                    topics: ["ai", ""],
                },
                {
                    title: "Missing URL",
                    url: "/relative/path/",
                    date: "2026-11-01",
                },
                {
                    title: "Newer English essay",
                    url: "https://thomasvakili.se/posts/new/",
                    date: "2026-10-30",
                    topics: ["ai", "tech"],
                },
            ],
        };

        const items = normalizePressFeed(payload);
        assert.equal(items.length, 2);
        assert.deepEqual(items[0], {
            title: "Newer English essay",
            url: "https://thomasvakili.se/posts/new/",
            date: "2026-10-30",
            lang: "en",
            description: "",
            topics: ["ai", "tech"],
        });
        assert.deepEqual(items[1], {
            title: "Older Swedish essay",
            url: "https://thomasvakili.se/posts/old/",
            date: "2025-05-01",
            lang: "sv",
            description: "Summary",
            topics: ["ai"],
        });
    });
});

describe("groupPressPostsByLang", () => {
    it("splits items into all, sv, and en buckets", () => {
        const grouped = groupPressPostsByLang({
            items: [
                { title: "Sv", url: "https://thomasvakili.se/sv/", date: "2026-11-01", lang: "sv" },
                { title: "En", url: "https://thomasvakili.se/en/", date: "2026-10-01", lang: "en" },
            ],
        });
        assert.equal(grouped.all.length, 2);
        assert.equal(grouped.sv.length, 1);
        assert.equal(grouped.en.length, 1);
    });
});

describe("fetchPressBlogPosts", () => {
    it("returns grouped posts on HTTP 200", async () => {
        const mockFetch = async () => ({
            ok: true,
            json: async () => ({
                items: [
                    {
                        title: "AI essay",
                        url: "https://thomasvakili.se/posts/ai/",
                        date: "2026-11-15",
                        lang: "sv",
                    },
                ],
            }),
        });
        const result = await fetchPressBlogPosts("https://thomasvakili.se/press-feed.json", {
            fetchImpl: mockFetch,
        });
        assert.equal(result.sv.length, 1);
        assert.equal(result.sv[0].title, "AI essay");
    });

    it("falls back gracefully on non-200 or network error", async () => {
        const notFound = await fetchPressBlogPosts("https://thomasvakili.se/press-feed.json", {
            fetchImpl: async () => ({ ok: false, status: 404 }),
        });
        assert.deepEqual(notFound, { all: [], sv: [], en: [] });

        const networkErr = await fetchPressBlogPosts("https://thomasvakili.se/press-feed.json", {
            fetchImpl: async () => {
                throw new Error("ECONNREFUSED");
            },
        });
        assert.deepEqual(networkErr, { all: [], sv: [], en: [] });
    });
});
