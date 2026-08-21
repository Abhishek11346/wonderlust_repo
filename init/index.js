const mongoose = require('mongoose');
const Schema = mongoose.Schema;
const Listing = require('../models/listing');
const initData= require("./data.js");

main()
    .then(() => console.log('Connected to MongoDB'))
    .catch(err => console.log(err));

async function main() {
    await mongoose.connect('mongodb://localhost:27017/wonderlust');     
} 

// console.log(initData.data);

const initDB = async () => {
    await Listing.deleteMany({}); // Clear existing listings
    initData.data = initData.data.map((obj)=> ({...obj, owner: "68a2b162f96b9a8b900ad214"}));
    await Listing.insertMany(initData.data); // Insert initial data
    console.log('Initial data inserted successfully');
};

initDB();
   

    