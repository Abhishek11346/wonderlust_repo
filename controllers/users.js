const User = require("../models/user.js");
const Listing = require("../models/listing.js");
const Review = require("../models/review.js");
const Booking = require("../models/booking.js");

module.exports.renderSignupForm = (req, res) => {
    res.render("users/signup.ejs");
};

module.exports.signUp = async (req, res, next) => {
    try {
        let { username, email, password } = req.body;
        username = typeof username === "string" ? username.trim() : "";
        email = typeof email === "string" ? email.trim().toLowerCase() : "";
        const newUser = new User({ username, email });
        const registeredUser = await User.register(newUser, password);
        req.login(registeredUser, (err) => {
            if (err) {
                return next(err);
            }
            req.flash("success", "Welcome to Wanderlust!");
            res.redirect("/listings");
        });
    } catch (e) {
        if (e.code === 11000 && e.keyPattern && e.keyPattern.username) {
            req.flash("error", "That username is already taken. Please choose a different username.");
        } else {
            req.flash("error", e.message);
        }
        res.redirect("/signup");
    }
};

module.exports.renderLoginForm = (req, res) => {
    res.render("users/login.ejs");
};

module.exports.logIn = async (req, res) => {
    req.flash("success", "Welcome back to Wanderlust!");
    res.redirect(res.locals.redirectUrl || "/listings");
};

module.exports.logOut = (req, res, next) => {
    req.logout((err) => {
        if (err) {
            return next(err);
        }
        req.flash("success", "You are logged out!");
        res.redirect("/listings");
    });
};

module.exports.toggleFavorite = async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id).select("_id");
    if (!listing) {
        if (req.headers.accept && req.headers.accept.includes("application/json")) {
            return res.status(404).json({ error: "Listing not found" });
        }
        req.flash("error", "Listing not found!");
        return res.redirect("/listings");
    }

    const user = await User.findById(req.user._id);
    const savedIndex = user.savedListings.findIndex((savedId) => savedId.equals(listing._id));
    let saved = false;
    if (savedIndex >= 0) {
        user.savedListings.splice(savedIndex, 1);
    } else {
        user.savedListings.push(listing._id);
        saved = true;
    }
    await user.save();

    if (req.headers.accept && req.headers.accept.includes("application/json")) {
        return res.json({ saved, count: user.savedListings.length });
    }

    req.flash("success", saved ? "Added to your wishlist!" : "Removed from your wishlist.");
    const backUrl = req.get("Referrer") || `/listings/${id}`;
    res.redirect(backUrl);
};

module.exports.renderWishlist = async (req, res) => {
    const user = await User.findById(req.user._id).populate({
        path: "savedListings",
        populate: { path: "reviews", select: "rating" },
    });

    const listings = (user.savedListings || []).map((doc) => {
        const valid = (doc.reviews || []).filter((r) => r && typeof r.rating === "number");
        doc._avgRating = valid.length
            ? Number((valid.reduce((acc, r) => acc + r.rating, 0) / valid.length).toFixed(1))
            : null;
        doc._reviewCount = valid.length;
        return doc;
    });

    res.render("users/wishlist.ejs", { listings });
};

module.exports.renderProfile = async (req, res) => {
    const user = await User.findById(req.user._id);
    const myListings = await Listing.find({ owner: req.user._id }).sort({ createdAt: -1 });
    const myReviews = await Review.find({ author: req.user._id }).sort({ createdAt: -1 });
    const tripCount = await Booking.countDocuments({ user: req.user._id, status: "confirmed" });
    const myListingIds = myListings.map((l) => l._id);
    const hostBookingCount = myListingIds.length
        ? await Booking.countDocuments({ listing: { $in: myListingIds }, status: "confirmed" })
        : 0;

    res.render("users/profile.ejs", {
        user,
        myListings,
        reviewCount: myReviews.length,
        wishlistCount: user.savedListings.length,
        tripCount,
        hostBookingCount,
    });
};

module.exports.changePassword = async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id);
    try {
        await user.changePassword(currentPassword, newPassword);
        req.flash("success", "Password updated successfully!");
    } catch (err) {
        req.flash("error", err.message || "Could not update password.");
    }
    res.redirect("/profile");
};
