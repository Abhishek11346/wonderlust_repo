const express = require("express");
const router = express.Router({ mergeParams: true });
const wrapAsync = require('../utils/wrapAsync.js');
const { validateReview, isLoggedIn, isReviewOwner } = require("../middleware.js");
const reviewController = require("../controllers/reviews.js");

router.post(
    "/",
    isLoggedIn,
    validateReview,
    wrapAsync(reviewController.createReview)
);

router.get(
    "/:reviewId/edit",
    isLoggedIn,
    isReviewOwner,
    wrapAsync(reviewController.renderEditReviewForm)
);

router.patch(
    "/:reviewId",
    isLoggedIn,
    isReviewOwner,
    validateReview,
    wrapAsync(reviewController.updateReview)
);

router.delete(
    "/:reviewId",
    isLoggedIn,
    isReviewOwner,
    wrapAsync(reviewController.destroyReview)
);

module.exports = router;
