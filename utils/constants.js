module.exports.CATEGORIES = [
    { name: "Trending", icon: "fa-solid fa-fire" },
    { name: "Rooms", icon: "fa-solid fa-bed" },
    { name: "Iconic Cities", icon: "fa-solid fa-mountain-city" },
    { name: "Mountains", icon: "fa-solid fa-mountain" },
    { name: "Castles", icon: "fa-brands fa-fort-awesome" },
    { name: "Amazing Pools", icon: "fa-solid fa-person-swimming" },
    { name: "Arctic", icon: "fa-regular fa-snowflake" },
    { name: "Farms", icon: "fa-solid fa-cow" },
    { name: "Camping", icon: "fa-solid fa-campground" },
];

module.exports.CATEGORY_NAMES = module.exports.CATEGORIES.map((c) => c.name);

module.exports.AMENITIES = [
    "WiFi",
    "AC",
    "Pool",
    "Parking",
    "Pet-friendly",
    "Kitchen",
    "Workspace",
    "TV",
];
