const Listing = require('./models/listing.js');
const Review = require('./models/review.js');
const Booking = require('./models/booking.js');
const ExpressError = require('./utils/ExpressError.js');
const { listingSchema, reviewSchema, bookingSchema, passwordChangeSchema } = require("./schema.js");

module.exports.isLoggedIn = (req, res, next) => {
    if (!req.isAuthenticated()) {
        req.session.redirectUrl = req.originalUrl;
        req.flash("error", "You must be logged in!");
        return res.redirect("/login");
    }
    next();
};

module.exports.saveRedirectUrl = (req, res, next) => {
    if (req.session.redirectUrl) {
        res.locals.redirectUrl = req.session.redirectUrl;
        delete req.session.redirectUrl;
    }
    next();
};

module.exports.isOwner = async (req, res, next) => {
    let { id } = req.params;
    let listing = await Listing.findById(id);
    if (!listing) {
        req.flash("error", "Listing you requested does not exist!");
        return res.redirect("/listings");
    }
    if (!listing.owner || !listing.owner.equals(res.locals.currUser._id)) {
        req.flash("error", "You don't have permission for this listing!");
        return res.redirect(`/listings/${id}`);
    }
    next();
};

module.exports.normalizeListingBody = (req, res, next) => {
    if (req.body && req.body.listing) {
        const a = req.body.listing.amenities;
        if (typeof a === "string") {
            req.body.listing.amenities = [a];
        } else if (!Array.isArray(a)) {
            req.body.listing.amenities = [];
        }
    }
    next();
};

module.exports.validateListing = (req, res, next) => {
    let { error } = listingSchema.validate(req.body);
    if (error) {
        let errMsg = error.details.map((el) => el.message).join(", ");
        throw new ExpressError(400, errMsg);
    }
    next();
};

module.exports.validateReview = (req, res, next) => {
    let { error } = reviewSchema.validate(req.body);
    if (error) {
        let errMsg = error.details.map((el) => el.message).join(", ");
        throw new ExpressError(400, errMsg);
    }
    next();
};

module.exports.validateBooking = (req, res, next) => {
    let { error } = bookingSchema.validate(req.body);
    if (error) {
        let errMsg = error.details.map((el) => el.message).join(", ");
        req.flash("error", errMsg);
        return res.redirect(`/listings/${req.params.id}`);
    }
    next();
};

module.exports.validatePasswordChange = (req, res, next) => {
    let { error } = passwordChangeSchema.validate(req.body);
    if (error) {
        let errMsg = error.details.map((el) => el.message).join(", ");
        req.flash("error", errMsg);
        return res.redirect("/profile");
    }
    next();
};

module.exports.isReviewOwner = async (req, res, next) => {
    let { id, reviewId } = req.params;
    let review = await Review.findById(reviewId);
    if (!review) {
        req.flash("error", "Review not found!");
        return res.redirect(`/listings/${id}`);
    }
    if (!review.author || !review.author.equals(res.locals.currUser._id)) {
        req.flash("error", "You don't have permission for this review!");
        return res.redirect(`/listings/${id}`);
    }
    next();
};

module.exports.isBookingOwnerOrHost = async (req, res, next) => {
    let { bookingId } = req.params;
    let booking = await Booking.findById(bookingId).populate("listing");
    if (!booking) {
        req.flash("error", "Booking not found!");
        return res.redirect("/bookings");
    }
    const userId = res.locals.currUser._id;
    const isGuest = booking.user.equals(userId);
    const isHost = booking.listing && booking.listing.owner && booking.listing.owner.equals(userId);
    if (!isGuest && !isHost) {
        req.flash("error", "You don't have permission to cancel this booking!");
        return res.redirect("/bookings");
    }
    next();
};
