const express = require("express");
const router = express.Router();
const wrapAsync = require('../utils/wrapAsync.js');
const { isLoggedIn, isOwner, validateListing, normalizeListingBody } = require("../middleware.js");
const listingController = require("../controllers/listings.js");
const multer = require("multer");
const { storage } = require("../cloudConfig.js");
const upload = multer({ storage });

router.get('/', wrapAsync(listingController.index));

router.get('/new', isLoggedIn, listingController.renderNewForm);

router.get('/:id', wrapAsync(listingController.showListing));

router.post(
    '/',
    isLoggedIn,
    upload.array("listing[images]", 5),
    normalizeListingBody,
    validateListing,
    wrapAsync(listingController.createListing)
);

router.get('/:id/edit', isLoggedIn, isOwner, wrapAsync(listingController.renderEditForm));

router.patch(
    '/:id',
    isLoggedIn,
    isOwner,
    upload.array("listing[images]", 5),
    normalizeListingBody,
    validateListing,
    wrapAsync(listingController.updateListing)
);

router.delete('/:id', isLoggedIn, isOwner, wrapAsync(listingController.destroyListing));

module.exports = router;
