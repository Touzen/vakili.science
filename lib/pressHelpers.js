const normalizePressFeed = (payload) => {
    const rawItems = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.items)
            ? payload.items
            : [];

    return rawItems
        .filter(
            (item) =>
                item &&
                typeof item.title === "string" &&
                item.title.trim() !== "" &&
                typeof item.url === "string" &&
                /^https?:\/\//.test(item.url.trim())
        )
        .map((item) => ({
            title: item.title.trim(),
            url: item.url.trim(),
            date: typeof item.date === "string" ? item.date.trim() : "",
            lang:
                typeof item.lang === "string" && item.lang.trim() !== ""
                    ? item.lang.trim().toLowerCase()
                    : "en",
            description:
                typeof item.description === "string" ? item.description.trim() : "",
            topics: Array.isArray(item.topics)
                ? item.topics.filter((t) => typeof t === "string" && t.trim() !== "")
                : [],
        }))
        .sort((a, b) => b.date.localeCompare(a.date));
};

const groupPressPostsByLang = (items) => {
    const normalized = normalizePressFeed(items);
    return {
        all: normalized,
        sv: normalized.filter((item) => item.lang === "sv"),
        en: normalized.filter((item) => item.lang === "en"),
    };
};

const fetchPressBlogPosts = async (
    feedUrl,
    { fetchImpl = globalThis.fetch, timeoutMs = 4000 } = {}
) => {
    if (typeof fetchImpl !== "function" || !feedUrl) {
        return groupPressPostsByLang([]);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
        const response = await fetchImpl(feedUrl, {
            signal: controller.signal,
            headers: { Accept: "application/json" },
        });
        if (!response.ok) {
            return groupPressPostsByLang([]);
        }
        const payload = await response.json();
        return groupPressPostsByLang(payload);
    } catch (_) {
        return groupPressPostsByLang([]);
    } finally {
        clearTimeout(timer);
    }
};

module.exports = {
    normalizePressFeed,
    groupPressPostsByLang,
    fetchPressBlogPosts,
};
