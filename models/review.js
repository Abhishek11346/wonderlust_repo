const mongoose= require('mongoose');
const Schema = mongoose.Schema;

const reviewSchema = new Schema({
   rating :{
     type : Number,
     min :1,
     max:5
   },
   comment : String,
   author : {
    type : Schema.Types.ObjectId,
    ref :  "User",
   },
});

const Review = mongoose.model('Review', reviewSchema);

// Review.insertMany([
//     {rating :3,comment : "good place"},
//     {rating :1,comment : "poor place"},
//     {rating :2,comment : "fine place"},
//     {rating :5,comment : "excellent place"},
//     {rating :3,comment : "avg place"},
// ])

module.exports = Review;