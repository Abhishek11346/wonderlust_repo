module.exports.geocodeLocation = async (location, country) => {
    const query = [location, country].filter(Boolean).join(", ").trim();
    if (!query) return null;
    try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`;
        const response = await fetch(url, {
            headers: { "User-Agent": "WonderlustApp/1.0" },
            signal: AbortSignal.timeout(4000),
        });
        if (!response.ok) return null;
        const data = await response.json();
        if (!Array.isArray(data) || data.length === 0) return null;
        const lat = Number(data[0].lat);
        const lon = Number(data[0].lon);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
        return {
            type: "Point",
            coordinates: [lon, lat],
        };
    } catch {
        return null;
    }
};
