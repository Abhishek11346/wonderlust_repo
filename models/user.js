// const { required } = require('joi');
const mongoose= require('mongoose');
const Schema = mongoose.Schema;
const passportLocalMongoose =require("passport-local-mongoose");

const userSchema = new Schema({
    username: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
    },
    savedListings: [
        {
            type: Schema.Types.ObjectId,
            ref: "Listing",
        },
    ],
});

userSchema.plugin(passportLocalMongoose, {
    usernameField: "email",
    usernameLowerCase: true,
    errorMessages: {
        MissingUsernameError: "No email was given",
        IncorrectUsernameError: "Email or password is incorrect",
        IncorrectPasswordError: "Email or password is incorrect",
        UserExistsError: "A user with the given email is already registered",
    },
});
 
module.exports = mongoose.model("User", userSchema);
