const mongoose = require("mongoose");
const Booking = require("../models/booking.js");
const Listing = require("../models/listing.js");
const {
    isRazorpayConfigured,
    createRazorpayOrder,
    verifyRazorpaySignature,
} = require("../utils/payment.js");

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const GST_RATE = 0.18;
const HOLD_MINUTES = 15;

const parseDateOnly = (dateStr) => {
    if (typeof dateStr !== "string") return null;
    const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
    ) {
        return null;
    }
    return date;
};

const getTodayUtcMidnight = () => {
    const now = new Date();
    return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
};

const formatDateUtc = (date) =>
    new Date(date).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
    });

const isPendingExpired = (booking) =>
    booking.status === "pending_payment" &&
    booking.expiresAt &&
    new Date(booking.expiresAt).getTime() <= Date.now();

const activeBookingFilter = () => ({
    $or: [
        { status: "confirmed" },
        { status: "pending_payment", expiresAt: { $gt: new Date() } },
    ],
});

const expireIfNeeded = async (booking) => {
    if (isPendingExpired(booking)) {
        booking.status = "cancelled";
        booking.expiresAt = null;
        await booking.save();
        return true;
    }
    return false;
};

module.exports.parseDateOnly = parseDateOnly;
module.exports.getTodayUtcMidnight = getTodayUtcMidnight;
module.exports.formatDateUtc = formatDateUtc;
module.exports.activeBookingFilter = activeBookingFilter;

module.exports.createBooking = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
        req.flash("error", "Invalid listing ID.");
        return res.redirect("/listings");
    }

    const listing = await Listing.findById(id);
    if (!listing) {
        req.flash("error", "Listing not found!");
        return res.redirect("/listings");
    }

    if (listing.owner && listing.owner.equals(req.user._id)) {
        req.flash("error", "You cannot book your own listing.");
        return res.redirect(`/listings/${id}`);
    }

    const checkIn = parseDateOnly(req.body.booking.checkIn);
    const checkOut = parseDateOnly(req.body.booking.checkOut);
    if (!checkIn || !checkOut) {
        req.flash("error", "Please enter valid check-in and check-out dates.");
        return res.redirect(`/listings/${id}`);
    }

    const today = getTodayUtcMidnight();
    if (checkIn < today) {
        req.flash("error", "Check-in date cannot be in the past.");
        return res.redirect(`/listings/${id}`);
    }

    const nights = Math.round((checkOut - checkIn) / MS_PER_DAY);
    if (nights < 1) {
        req.flash("error", "Check-out date must be at least 1 day after check-in date.");
        return res.redirect(`/listings/${id}`);
    }

    const guests = Number(req.body.booking.guests);
    const maxGuests = listing.maxGuests || 2;
    if (!Number.isInteger(guests) || guests < 1 || guests > maxGuests) {
        req.flash("error", `Guests must be between 1 and ${maxGuests} for this listing.`);
        return res.redirect(`/listings/${id}`);
    }

    const overlapping = await Booking.findOne({
        listing: listing._id,
        checkIn: { $lt: checkOut },
        checkOut: { $gt: checkIn },
        ...activeBookingFilter(),
    });
    if (overlapping) {
        req.flash(
            "error",
            `Sorry, those dates overlap with an existing booking or active checkout (${formatDateUtc(overlapping.checkIn)} – ${formatDateUtc(overlapping.checkOut)}). Please pick different dates.`
        );
        return res.redirect(`/listings/${id}`);
    }

    const pricePerNight = Number(listing.price);
    const subtotal = nights * pricePerNight;
    const taxAmount = Math.round(subtotal * GST_RATE);
    const totalPrice = subtotal + taxAmount;

    const booking = new Booking({
        listing: listing._id,
        user: req.user._id,
        checkIn,
        checkOut,
        guests,
        nights,
        pricePerNight,
        subtotal,
        taxAmount,
        totalPrice,
        status: "pending_payment",
        paymentStatus: "unpaid",
        expiresAt: new Date(Date.now() + HOLD_MINUTES * 60 * 1000),
    });

    await booking.save();
    req.flash("success", "Dates reserved for 15 minutes. Complete payment to confirm your booking.");
    res.redirect(`/bookings/${booking._id}/pay`);
};

module.exports.renderPaymentPage = async (req, res) => {
    const { bookingId } = req.params;
    if (!mongoose.isValidObjectId(bookingId)) {
        req.flash("error", "Invalid booking ID.");
        return res.redirect("/bookings");
    }

    const booking = await Booking.findById(bookingId).populate({
        path: "listing",
        populate: { path: "owner", select: "username" },
    });
    if (!booking) {
        req.flash("error", "Booking not found!");
        return res.redirect("/bookings");
    }
    if (!booking.user.equals(req.user._id)) {
        req.flash("error", "You can only pay for your own booking.");
        return res.redirect("/bookings");
    }
    if (booking.status === "confirmed" && booking.paymentStatus === "paid") {
        return res.redirect(`/bookings/${booking._id}/receipt`);
    }
    if (booking.status === "cancelled" || (await expireIfNeeded(booking))) {
        req.flash("error", "This booking has expired or was cancelled. Please book again.");
        return res.redirect(booking.listing ? `/listings/${booking.listing._id}` : "/bookings");
    }

    res.render("users/pay.ejs", {
        booking,
        formatDateUtc,
        razorpayEnabled: isRazorpayConfigured(),
        razorpayKeyId: process.env.RAZORPAY_KEY_ID || "",
        expiresAtIso: booking.expiresAt ? new Date(booking.expiresAt).toISOString() : "",
    });
};

module.exports.createRazorpayOrderHandler = async (req, res) => {
    if (!isRazorpayConfigured()) {
        return res.status(400).json({ error: "Razorpay test keys are not configured in .env." });
    }

    const { bookingId } = req.params;
    if (!mongoose.isValidObjectId(bookingId)) {
        return res.status(400).json({ error: "Invalid booking ID." });
    }

    const booking = await Booking.findById(bookingId).populate("listing", "title");
    if (!booking) {
        return res.status(404).json({ error: "Booking not found." });
    }
    if (!booking.user.equals(req.user._id)) {
        return res.status(403).json({ error: "Unauthorized." });
    }
    if (booking.status === "confirmed" && booking.paymentStatus === "paid") {
        return res.status(400).json({ error: "This booking is already paid." });
    }
    if (booking.status === "cancelled" || (await expireIfNeeded(booking))) {
        return res.status(400).json({ error: "This booking has expired or been cancelled." });
    }

    const order = await createRazorpayOrder({
        amountInRupees: booking.totalPrice,
        receipt: `wl_${booking._id.toString()}`,
        notes: {
            bookingId: booking._id.toString(),
            listing: booking.listing ? booking.listing.title : "",
        },
    });

    booking.orderId = order.id;
    booking.paymentMethod = "razorpay";
    await booking.save();

    res.json({
        keyId: process.env.RAZORPAY_KEY_ID,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        name: "Wonderlust",
        description: booking.listing ? `Stay at ${booking.listing.title}` : "Wonderlust Booking",
        prefill: {
            name: req.user.username,
            email: req.user.email,
        },
    });
};

module.exports.verifyRazorpayPaymentHandler = async (req, res) => {
    const { bookingId } = req.params;
    if (!mongoose.isValidObjectId(bookingId)) {
        return res.status(400).json({ error: "Invalid booking ID." });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
        return res.status(404).json({ error: "Booking not found." });
    }
    if (!booking.user.equals(req.user._id)) {
        return res.status(403).json({ error: "Unauthorized." });
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return res.status(400).json({ error: "Missing Razorpay payment fields." });
    }
    if (booking.orderId && booking.orderId !== razorpay_order_id) {
        return res.status(400).json({ error: "Order ID mismatch." });
    }

    const isValid = verifyRazorpaySignature({
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        signature: razorpay_signature,
    });

    if (!isValid) {
        booking.paymentStatus = "failed";
        await booking.save();
        return res.status(400).json({ error: "Payment signature verification failed." });
    }

    booking.orderId = razorpay_order_id;
    booking.paymentId = razorpay_payment_id;
    booking.paymentMethod = "razorpay";
    booking.paymentStatus = "paid";
    booking.paidAt = new Date();
    booking.status = "confirmed";
    booking.expiresAt = null;
    await booking.save();

    req.flash("success", `Razorpay payment verified! Payment ID: ${booking.paymentId}`);
    res.json({ ok: true, redirectUrl: `/bookings/${booking._id}/receipt` });
};

module.exports.renderReceipt = async (req, res) => {
    const { bookingId } = req.params;
    if (!mongoose.isValidObjectId(bookingId)) {
        req.flash("error", "Invalid booking ID.");
        return res.redirect("/bookings");
    }

    const booking = await Booking.findById(bookingId)
        .populate({
            path: "listing",
            populate: { path: "owner", select: "username email" },
        })
        .populate("user", "username email");

    if (!booking) {
        req.flash("error", "Booking not found!");
        return res.redirect("/bookings");
    }

    const isGuest = booking.user && booking.user._id.equals(req.user._id);
    const isHost = booking.listing && booking.listing.owner && booking.listing.owner._id.equals(req.user._id);
    if (!isGuest && !isHost) {
        req.flash("error", "You don't have permission to view this receipt.");
        return res.redirect("/bookings");
    }

    res.render("users/receipt.ejs", { booking, formatDateUtc, isGuest, isHost });
};

module.exports.listBookings = async (req, res) => {
    const activeTab = req.query.tab === "host" ? "host" : "trips";
    const statusFilter = ["pending_payment", "confirmed", "cancelled"].includes(req.query.status)
        ? req.query.status
        : "all";

    // Lazily cancel any expired pending bookings for this user
    await Booking.updateMany(
        { user: req.user._id, status: "pending_payment", expiresAt: { $lte: new Date() } },
        { $set: { status: "cancelled", expiresAt: null } }
    );

    const tripQuery = { user: req.user._id };
    if (statusFilter !== "all") tripQuery.status = statusFilter;

    const myTrips = await Booking.find(tripQuery)
        .populate({
            path: "listing",
            populate: { path: "owner", select: "username" },
        })
        .sort({ createdAt: -1 });

    const myListings = await Listing.find({ owner: req.user._id }).select("_id");
    const myListingIds = myListings.map((l) => l._id);

    const hostQuery = { listing: { $in: myListingIds } };
    if (statusFilter !== "all") hostQuery.status = statusFilter;

    const hostBookings = myListingIds.length > 0
        ? await Booking.find(hostQuery)
            .populate("listing", "title location country image images price")
            .populate("user", "username email")
            .sort({ createdAt: -1 })
        : [];

    const allConfirmedHost = myListingIds.length > 0
        ? await Booking.find({
            listing: { $in: myListingIds },
            status: "confirmed",
            paymentStatus: "paid",
        }).select("subtotal totalPrice")
        : [];

    const hostEarnings = allConfirmedHost.reduce((sum, b) => sum + (b.subtotal ?? b.totalPrice ?? 0), 0);
    const totalTripsCount = await Booking.countDocuments({ user: req.user._id });
    const totalHostCount = myListingIds.length > 0
        ? await Booking.countDocuments({ listing: { $in: myListingIds } })
        : 0;

    res.render("users/bookings.ejs", {
        myTrips,
        hostBookings,
        hostEarnings,
        totalTripsCount,
        totalHostCount,
        confirmedHostCount: allConfirmedHost.length,
        activeTab,
        statusFilter,
        todayMs: getTodayUtcMidnight().getTime(),
        formatDateUtc,
    });
};

module.exports.cancelBooking = async (req, res) => {
    const { bookingId } = req.params;
    if (!mongoose.isValidObjectId(bookingId)) {
        req.flash("error", "Invalid booking ID.");
        return res.redirect("/bookings");
    }

    const booking = await Booking.findById(bookingId).populate("listing", "owner");
    if (!booking) {
        req.flash("error", "Booking not found!");
        return res.redirect("/bookings");
    }
    if (booking.status === "cancelled") {
        req.flash("error", "This booking is already cancelled.");
        return res.redirect("/bookings");
    }

    const wasPaid = booking.paymentStatus === "paid";
    booking.status = "cancelled";
    booking.expiresAt = null;
    if (wasPaid) {
        booking.paymentStatus = "refunded";
        booking.refundedAt = new Date();
    }
    await booking.save();

    const isHost = booking.listing && booking.listing.owner && booking.listing.owner.equals(req.user._id);
    const redirectTab = req.query.tab === "host" || (isHost && !booking.user.equals(req.user._id))
        ? "/bookings?tab=host"
        : "/bookings";

    req.flash(
        "success",
        wasPaid
            ? "Booking cancelled. Payment has been marked as refunded."
            : "Booking cancelled successfully."
    );
    res.redirect(redirectTab);
};
