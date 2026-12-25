const express = require("express");
const router = express.Router({ mergeParams: true });
const wrapAsync = require('../utils/wrapAsync.js');
const passport = require("passport");
const { saveRedirectUrl, isLoggedIn, validatePasswordChange } = require("../middleware.js");
const userController = require("../controllers/users.js");

const trimEmail = (req, res, next) => {
    if (req.body && typeof req.body.email === "string") {
        req.body.email = req.body.email.trim();
    }
    next();
};

router.get('/signup', userController.renderSignupForm);

router.post('/signup', wrapAsync(userController.signUp));

router.get('/login', userController.renderLoginForm);

router.post(
    '/login',
    trimEmail,
    saveRedirectUrl,
    passport.authenticate("local", {
        failureRedirect: "/login",
        failureFlash: true,
    }),
    userController.logIn
);

router.get('/logout', userController.logOut);

router.get('/wishlist', isLoggedIn, wrapAsync(userController.renderWishlist));

router.post('/listings/:id/favorite', isLoggedIn, wrapAsync(userController.toggleFavorite));

router.get('/profile', isLoggedIn, wrapAsync(userController.renderProfile));

router.post(
    '/profile/password',
    isLoggedIn,
    validatePasswordChange,
    wrapAsync(userController.changePassword)
);

module.exports = router;
