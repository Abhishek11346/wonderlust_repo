const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const Review = require("./review.js");
const Booking = require("./booking.js");
const { CATEGORY_NAMES, AMENITIES } = require("../utils/constants.js");

const imageSchema = new Schema(
    {
        url: String,
        filename: String,
    },
    { _id: false }
);

const listingSchema = new Schema(
    {
        title: {
            type: String,
            required: true,
        },
        description: {
            type: String,
            required: true,
        },
        image: {
            url: String,
            filename: String,
        },
        images: {
            type: [imageSchema],
            default: [],
        },
        price: {
            type: Number,
            required: true,
            min: 0,
        },
        location: {
            type: String,
            required: true,
        },
        country: {
            type: String,
            required: true,
        },
        category: {
            type: String,
            enum: CATEGORY_NAMES,
            default: "Trending",
        },
        maxGuests: {
            type: Number,
            default: 2,
            min: 1,
        },
        bedrooms: {
            type: Number,
            default: 1,
            min: 0,
        },
        bathrooms: {
            type: Number,
            default: 1,
            min: 0,
        },
        amenities: {
            type: [String],
            enum: AMENITIES,
            default: [],
        },
        geometry: {
            type: {
                type: String,
                enum: ["Point"],
                default: "Point",
            },
            coordinates: {
                type: [Number],
                default: undefined,
            },
        },
        reviews: [
            {
                type: Schema.Types.ObjectId,
                ref: "Review",
            },
        ],
        owner: {
            type: Schema.Types.ObjectId,
            ref: "User",
        },
    },
    { timestamps: true }
);

listingSchema.post("findOneAndDelete", async (listing) => {
    if (listing) {
        await Review.deleteMany({ _id: { $in: listing.reviews } });
        await Booking.deleteMany({ listing: listing._id });
    }
});

const Listing = mongoose.model('Listing', listingSchema);

module.exports = Listing;
