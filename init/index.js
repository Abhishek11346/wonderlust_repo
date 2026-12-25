require("dotenv").config();
const mongoose = require('mongoose');
const Listing = require('../models/listing.js');
const User = require('../models/user.js');
const initData = require("./data.js");

const MONGO_URL = process.env.MONGO_URL || "mongodb://localhost:27017/wonderlust";

async function main() {
    await mongoose.connect(MONGO_URL);
    console.log('Connected to MongoDB');
}

const initDB = async () => {
    await main();
    const existingUser = await User.findOne({});
    const ownerId = existingUser ? existingUser._id : "68a2b162f96b9a8b900ad214";

    await Listing.deleteMany({});
    const seeded = initData.data.map((obj) => ({
        ...obj,
        images: obj.image ? [obj.image] : [],
        owner: ownerId,
    }));
    await Listing.insertMany(seeded);
    console.log(`Initial data inserted successfully (${seeded.length} listings, owner: ${ownerId})`);
    await mongoose.disconnect();
};

initDB().catch((err) => {
    console.error(err);
    process.exit(1);
});
