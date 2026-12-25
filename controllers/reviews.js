const Review = require("../models/review.js");
const Listing = require("../models/listing.js");

module.exports.createReview = async (req, res) => {
    let listing = await Listing.findById(req.params.id);
    if (!listing) {
        req.flash("error", "Listing not found!");
        return res.redirect("/listings");
    }
    let newReview = new Review(req.body.review);
    newReview.author = req.user._id;
    listing.reviews.push(newReview);

    await newReview.save();
    await listing.save();
    req.flash("success", "New review created!");
    res.redirect(`/listings/${listing.id}`);
};

module.exports.renderEditReviewForm = async (req, res) => {
    let { id, reviewId } = req.params;
    const listing = await Listing.findById(id).select("title");
    const review = await Review.findById(reviewId);
    if (!listing || !review) {
        req.flash("error", "Listing or review not found!");
        return res.redirect("/listings");
    }
    res.render("listings/editReview.ejs", { listing, review });
};

module.exports.updateReview = async (req, res) => {
    let { id, reviewId } = req.params;
    const review = await Review.findByIdAndUpdate(
        reviewId,
        {
            rating: req.body.review.rating,
            comment: req.body.review.comment,
        },
        { new: true, runValidators: true }
    );
    if (!review) {
        req.flash("error", "Review not found!");
        return res.redirect(`/listings/${id}`);
    }
    req.flash("success", "Review updated!");
    res.redirect(`/listings/${id}`);
};

module.exports.destroyReview = async (req, res) => {
    let { id, reviewId } = req.params;
    await Listing.findByIdAndUpdate(id, { $pull: { reviews: reviewId } });
    await Review.findByIdAndDelete(reviewId);
    req.flash("success", "Review deleted!");
    res.redirect(`/listings/${id}`);
};
