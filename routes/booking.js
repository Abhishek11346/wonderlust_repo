const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn, validateBooking, isBookingOwnerOrHost } = require("../middleware.js");
const bookingController = require("../controllers/bookings.js");

router.get("/bookings", isLoggedIn, wrapAsync(bookingController.listBookings));

router.post(
    "/listings/:id/bookings",
    isLoggedIn,
    validateBooking,
    wrapAsync(bookingController.createBooking)
);

router.get(
    "/bookings/:bookingId/pay",
    isLoggedIn,
    wrapAsync(bookingController.renderPaymentPage)
);

router.post(
    "/bookings/:bookingId/pay/razorpay/order",
    isLoggedIn,
    wrapAsync(bookingController.createRazorpayOrderHandler)
);

router.post(
    "/bookings/:bookingId/pay/razorpay/verify",
    isLoggedIn,
    wrapAsync(bookingController.verifyRazorpayPaymentHandler)
);

router.get(
    "/bookings/:bookingId/receipt",
    isLoggedIn,
    wrapAsync(bookingController.renderReceipt)
);

router.patch(
    "/bookings/:bookingId/cancel",
    isLoggedIn,
    isBookingOwnerOrHost,
    wrapAsync(bookingController.cancelBooking)
);

module.exports = router;
