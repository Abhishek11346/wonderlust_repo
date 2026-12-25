const Joi = require("joi");
const { CATEGORY_NAMES, AMENITIES } = require("./utils/constants.js");

module.exports.listingSchema = Joi.object({
    listing: Joi.object({
        title: Joi.string().trim().required(),
        description: Joi.string().trim().required(),
        price: Joi.number().required().min(0),
        location: Joi.string().trim().required(),
        country: Joi.string().trim().required(),
        category: Joi.string().valid(...CATEGORY_NAMES).optional(),
        maxGuests: Joi.number().integer().min(1).optional(),
        bedrooms: Joi.number().integer().min(0).optional(),
        bathrooms: Joi.number().integer().min(0).optional(),
        amenities: Joi.alternatives()
            .try(Joi.array().items(Joi.string().valid(...AMENITIES)), Joi.string().valid(...AMENITIES))
            .optional(),
        image: Joi.string().allow("", null).optional(),
    }).required(),
    removeImages: Joi.alternatives().try(Joi.array().items(Joi.string()), Joi.string()).optional(),
});

module.exports.reviewSchema = Joi.object({
    review: Joi.object({
        comment: Joi.string().trim().required(),
        rating: Joi.number().required().min(1).max(5),
    }).required(),
});

module.exports.bookingSchema = Joi.object({
    booking: Joi.object({
        checkIn: Joi.string()
            .pattern(/^\d{4}-\d{2}-\d{2}$/)
            .required()
            .messages({
                "string.empty": "Please select a check-in date.",
                "string.pattern.base": "Please provide a valid check-in date.",
                "any.required": "Please select a check-in date.",
            }),
        checkOut: Joi.string()
            .pattern(/^\d{4}-\d{2}-\d{2}$/)
            .required()
            .messages({
                "string.empty": "Please select a check-out date.",
                "string.pattern.base": "Please provide a valid check-out date.",
                "any.required": "Please select a check-out date.",
            }),
        guests: Joi.number().integer().min(1).required().messages({
            "number.base": "Please enter a valid number of guests.",
            "number.min": "At least 1 guest is required.",
            "any.required": "Please enter the number of guests.",
        }),
    })
        .required()
        .messages({
            "any.required": "Please fill in the booking details.",
        }),
});

module.exports.passwordChangeSchema = Joi.object({
    currentPassword: Joi.string().required(),
    newPassword: Joi.string().min(4).required(),
    confirmPassword: Joi.string().valid(Joi.ref("newPassword")).required().messages({
        "any.only": "New password and confirmation do not match",
    }),
});
