const express = require("express");
const router = express.Router();
const wrapAsync = require('../utils/wrapAsync.js'); // Assuming this is the correct path to your utility function
const { isLoggedIn, isOwner, validateListing } = require("../middleware.js");
const listingController = require("../controllers/listings.js");
const multer = require("multer");
const {storage} =require("../cloudConfig.js")
const upload = multer({storage});


router.get(
    '/',
     validateListing,
     wrapAsync(listingController.index));

router.get(
    '/new',
     isLoggedIn, listingController.renderNewForm);

// show route
router.get('/:id',
     validateListing,
     wrapAsync(listingController.showListing));


// create route
router.post('/',
    isLoggedIn,
   
    upload.single("listing[image]"),
     validateListing,
    wrapAsync(listingController.createListing)
);

// router.post( "/",
//     (req,res) =>{
//         console.log(req.file);
//     res.send(req.file);
// });

router.get('/:id/edit',
    isLoggedIn,
    isOwner,
    validateListing,
     wrapAsync(listingController.renderEditForm));

router.patch('/:id',
    isLoggedIn,
    isOwner,
     upload.single("listing[image]"),
    validateListing,
    wrapAsync(listingController.updateListing));

router.delete('/:id',
    isLoggedIn,
    isOwner,
    wrapAsync(listingController.destroyListing));

module.exports= router;