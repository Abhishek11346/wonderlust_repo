const Listing = require("../models/listing.js");
const Booking = require("../models/booking.js");
const { CATEGORIES, CATEGORY_NAMES, AMENITIES } = require("../utils/constants.js");
const { geocodeLocation } = require("../utils/geocode.js");
const { destroyImage } = require("../utils/cloudinaryHelper.js");

const ITEMS_PER_PAGE = 9;

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const computeRatingStats = (reviews = []) => {
    const valid = reviews.filter((r) => r && typeof r.rating === "number");
    if (valid.length === 0) return { avgRating: null, reviewCount: 0 };
    const sum = valid.reduce((acc, r) => acc + r.rating, 0);
    return {
        avgRating: Number((sum / valid.length).toFixed(1)),
        reviewCount: valid.length,
    };
};

const getListingImages = (listing) => {
    if (Array.isArray(listing.images) && listing.images.length > 0) {
        return listing.images;
    }
    if (listing.image && listing.image.url) {
        return [listing.image];
    }
    return [];
};

module.exports.index = async (req, res) => {
    const {
        q = "",
        category = "",
        country = "",
        minPrice = "",
        maxPrice = "",
        guests = "",
        sort = "",
    } = req.query;

    let selectedAmenities = [];
    if (Array.isArray(req.query.amenities)) {
        selectedAmenities = req.query.amenities.filter((a) => AMENITIES.includes(a));
    } else if (typeof req.query.amenities === "string" && req.query.amenities.trim()) {
        selectedAmenities = req.query.amenities
            .split(",")
            .map((a) => a.trim())
            .filter((a) => AMENITIES.includes(a));
    }

    const filter = {};
    const trimmedQ = typeof q === "string" ? q.trim() : "";
    if (trimmedQ) {
        const regex = new RegExp(escapeRegex(trimmedQ), "i");
        filter.$or = [{ title: regex }, { location: regex }, { country: regex }];
    }

    if (category && CATEGORY_NAMES.includes(category)) {
        filter.category = category;
    }

    const trimmedCountry = typeof country === "string" ? country.trim() : "";
    if (trimmedCountry) {
        filter.country = trimmedCountry;
    }

    const minNum = minPrice !== "" ? Number(minPrice) : NaN;
    const maxNum = maxPrice !== "" ? Number(maxPrice) : NaN;
    if (Number.isFinite(minNum) && minNum >= 0) {
        filter.price = { ...filter.price, $gte: minNum };
    }
    if (Number.isFinite(maxNum) && maxNum >= 0) {
        filter.price = { ...filter.price, $lte: maxNum };
    }

    const guestsNum = guests !== "" ? Number(guests) : NaN;
    if (Number.isFinite(guestsNum) && guestsNum >= 1) {
        filter.maxGuests = { $gte: guestsNum };
    }

    if (selectedAmenities.length > 0) {
        filter.amenities = { $all: selectedAmenities };
    }

    const pageNum = Math.max(1, parseInt(req.query.page, 10) || 1);

    let allListings = [];
    let totalCount = 0;

    if (sort === "rating_desc") {
        const raw = await Listing.find(filter).populate("reviews", "rating");
        const enriched = raw.map((doc) => {
            const stats = computeRatingStats(doc.reviews);
            return { doc, ...stats };
        });
        enriched.sort((a, b) => (b.avgRating ?? -1) - (a.avgRating ?? -1) || b.reviewCount - a.reviewCount);
        totalCount = enriched.length;
        const start = (pageNum - 1) * ITEMS_PER_PAGE;
        allListings = enriched.slice(start, start + ITEMS_PER_PAGE).map((item) => {
            item.doc._avgRating = item.avgRating;
            item.doc._reviewCount = item.reviewCount;
            return item.doc;
        });
    } else {
        const sortMap = {
            price_asc: { price: 1 },
            price_desc: { price: -1 },
            newest: { createdAt: -1, _id: -1 },
        };
        const sortOption = sortMap[sort] || { createdAt: -1, _id: -1 };
        totalCount = await Listing.countDocuments(filter);
        allListings = await Listing.find(filter)
            .sort(sortOption)
            .skip((pageNum - 1) * ITEMS_PER_PAGE)
            .limit(ITEMS_PER_PAGE)
            .populate("reviews", "rating");

        for (const doc of allListings) {
            const stats = computeRatingStats(doc.reviews);
            doc._avgRating = stats.avgRating;
            doc._reviewCount = stats.reviewCount;
        }
    }

    const totalPages = Math.max(1, Math.ceil(totalCount / ITEMS_PER_PAGE));
    const countries = (await Listing.distinct("country")).filter(Boolean).sort((a, b) => a.localeCompare(b));
    const savedSet = new Set(
        req.user && Array.isArray(req.user.savedListings)
            ? req.user.savedListings.map((id) => id.toString())
            : []
    );

    const buildQuery = (overrides = {}) => {
        const params = new URLSearchParams();
        const merged = {
            q: trimmedQ,
            category: filter.category || "",
            country: trimmedCountry,
            minPrice: minPrice !== "" ? minPrice : "",
            maxPrice: maxPrice !== "" ? maxPrice : "",
            guests: guests !== "" ? guests : "",
            sort,
            amenities: selectedAmenities,
            ...overrides,
        };
        if (merged.q) params.set("q", merged.q);
        if (merged.category) params.set("category", merged.category);
        if (merged.country) params.set("country", merged.country);
        if (merged.minPrice !== "") params.set("minPrice", merged.minPrice);
        if (merged.maxPrice !== "") params.set("maxPrice", merged.maxPrice);
        if (merged.guests !== "") params.set("guests", merged.guests);
        if (merged.sort) params.set("sort", merged.sort);
        if (Array.isArray(merged.amenities) && merged.amenities.length > 0) {
            for (const a of merged.amenities) params.append("amenities", a);
        }
        if (merged.page && merged.page > 1) params.set("page", String(merged.page));
        const qs = params.toString();
        return qs ? `/listings?${qs}` : "/listings";
    };

    const hasActiveFilters = Boolean(
        trimmedQ ||
            filter.category ||
            trimmedCountry ||
            minPrice !== "" ||
            maxPrice !== "" ||
            guests !== "" ||
            selectedAmenities.length > 0 ||
            sort
    );

    res.render("listings/index.ejs", {
        allListings,
        categories: CATEGORIES,
        amenitiesList: AMENITIES,
        countries,
        savedSet,
        totalCount,
        currentPage: pageNum,
        totalPages,
        hasActiveFilters,
        buildQuery,
        filters: {
            q: trimmedQ,
            category: filter.category || "",
            country: trimmedCountry,
            minPrice,
            maxPrice,
            guests,
            sort,
            amenities: selectedAmenities,
        },
    });
};

module.exports.renderNewForm = (req, res) => {
    res.render("listings/new.ejs", {
        categories: CATEGORY_NAMES,
        amenitiesList: AMENITIES,
    });
};

module.exports.showListing = async (req, res) => {
    let { id } = req.params;
    const listing = await Listing.findById(id)
        .populate({
            path: "reviews",
            options: { sort: { createdAt: -1 } },
            populate: { path: "author" },
        })
        .populate("owner");
    if (!listing) {
        req.flash("error", "Listing you requested does not exist!");
        return res.redirect("/listings");
    }

    const { avgRating, reviewCount } = computeRatingStats(listing.reviews);
    const listingImages = getListingImages(listing);
    const isSaved = Boolean(
        req.user &&
            Array.isArray(req.user.savedListings) &&
            req.user.savedListings.some((savedId) => savedId.equals(listing._id))
    );

    const now = new Date();
    const today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
    const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    const bookedRanges = await Booking.find({
        listing: listing._id,
        checkOut: { $gt: today },
        $or: [
            { status: "confirmed" },
            { status: "pending_payment", expiresAt: { $gt: new Date() } },
        ],
    })
        .select("checkIn checkOut")
        .sort({ checkIn: 1 });

    const bookedRangesIso = bookedRanges.map((b) => ({
        checkIn: new Date(b.checkIn).toISOString().slice(0, 10),
        checkOut: new Date(b.checkOut).toISOString().slice(0, 10),
    }));

    res.render("listings/show.ejs", {
        listing,
        listingImages,
        avgRating,
        reviewCount,
        isSaved,
        bookedRanges,
        bookedRangesIso,
        todayIso,
    });
};

module.exports.createListing = async (req, res) => {
    const uploadedFiles = Array.isArray(req.files) ? req.files : req.file ? [req.file] : [];
    if (uploadedFiles.length === 0) {
        req.flash("error", "Please upload at least one listing image.");
        return res.redirect("/listings/new");
    }

    const images = uploadedFiles.map((file) => ({
        url: file.path,
        filename: file.filename,
    }));

    const newListing = new Listing(req.body.listing);
    newListing.owner = req.user._id;
    newListing.images = images;
    newListing.image = images[0];

    const geometry = await geocodeLocation(newListing.location, newListing.country);
    if (geometry) {
        newListing.geometry = geometry;
    }

    await newListing.save();
    req.flash("success", "New listing created!");
    res.redirect(`/listings/${newListing._id}`);
};

module.exports.renderEditForm = async (req, res) => {
    let { id } = req.params;
    let listing = await Listing.findById(id);
    if (!listing) {
        req.flash("error", "Listing you requested does not exist!");
        return res.redirect("/listings");
    }

    const listingImages = getListingImages(listing);
    let originalImageUrl = listingImages[0] ? listingImages[0].url : "";
    if (originalImageUrl.includes("/upload/")) {
        originalImageUrl = originalImageUrl.replace("/upload/", "/upload/w_250/");
    }

    res.render("listings/edit.ejs", {
        listing,
        listingImages,
        originalImageUrl,
        categories: CATEGORY_NAMES,
        amenitiesList: AMENITIES,
    });
};

module.exports.updateListing = async (req, res) => {
    let { id } = req.params;
    let listing = await Listing.findById(id);
    if (!listing) {
        req.flash("error", "Listing you requested does not exist!");
        return res.redirect("/listings");
    }

    const locationChanged =
        listing.location !== req.body.listing.location ||
        listing.country !== req.body.listing.country;

    listing.set(req.body.listing);

    let currentImages = getListingImages(listing).map((img) => ({
        url: img.url,
        filename: img.filename,
    }));

    const uploadedFiles = Array.isArray(req.files) ? req.files : req.file ? [req.file] : [];
    const newImages = uploadedFiles.map((file) => ({
        url: file.path,
        filename: file.filename,
    }));

    let removeFilenames = [];
    if (Array.isArray(req.body.removeImages)) {
        removeFilenames = req.body.removeImages;
    } else if (typeof req.body.removeImages === "string" && req.body.removeImages) {
        removeFilenames = [req.body.removeImages];
    }

    const combinedAfterRemoval = [
        ...currentImages.filter((img) => !removeFilenames.includes(img.filename)),
        ...newImages,
    ];

    if (combinedAfterRemoval.length === 0) {
        req.flash("error", "A listing must keep at least one image.");
        return res.redirect(`/listings/${id}/edit`);
    }

    if (removeFilenames.length > 0) {
        const toDelete = currentImages.filter((img) => removeFilenames.includes(img.filename));
        for (const img of toDelete) {
            await destroyImage(img.filename);
        }
    }

    listing.images = combinedAfterRemoval;
    listing.image = combinedAfterRemoval[0];

    if (locationChanged || !listing.geometry || !listing.geometry.coordinates) {
        const geometry = await geocodeLocation(listing.location, listing.country);
        if (geometry) {
            listing.geometry = geometry;
        }
    }

    await listing.save();
    req.flash("success", "Listing updated!");
    res.redirect(`/listings/${id}`);
};

module.exports.destroyListing = async (req, res) => {
    let { id } = req.params;
    let deletedListing = await Listing.findByIdAndDelete(id);
    if (!deletedListing) {
        req.flash("error", "Listing not found!");
        return res.redirect("/listings");
    }

    const filenames = new Set();
    if (deletedListing.image && deletedListing.image.filename) {
        filenames.add(deletedListing.image.filename);
    }
    if (Array.isArray(deletedListing.images)) {
        for (const img of deletedListing.images) {
            if (img && img.filename) filenames.add(img.filename);
        }
    }
    for (const filename of filenames) {
        await destroyImage(filename);
    }

    req.flash("success", "Listing deleted!");
    res.redirect("/listings");
};
