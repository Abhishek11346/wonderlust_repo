const express = require("express");
const router = express.Router({mergeParams : true});
const wrapAsync = require('../utils/wrapAsync.js'); // Assuming this is the correct path to your utility function
const Review = require('../models/review.js');
const Listing = require('../models/listing.js');
const { validateReview ,isLoggedIn ,isReviewOwner} = require("../middleware.js");
const reviewController = require("../controllers/reviews.js");


// for REVIEW
router.post(
    "/",
     isLoggedIn,
     validateReview,
     wrapAsync(reviewController.createReview));

router.delete(
    "/:reviewId",
    isLoggedIn,
    isReviewOwner,
    // validateReview,
    wrapAsync(reviewController.destroyReview)
);


module.exports= router;