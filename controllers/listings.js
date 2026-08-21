const Listing = require("../models/listing.js");

module.exports.index = async (req, res) => {
    let allListings = await Listing.find({}); 
    // console.log(allListings);
    res.render('listings/index.ejs', { allListings });
    // res.send('Check console for listings data'); // For testing purposes
};

module.exports.renderNewForm = (req, res) => { 
      res.render('listings/new.ejs');
};

module.exports.showListing = async (req, res) => {
        // console.log(req.body);
    let {id} = req.params;
    const listing = await Listing.findById(id)
         .populate({
            path :"reviews",
             populate :{
              path :"author",  
             },
         })
         .populate("owner");
    if (!listing) { 
         req.flash("error", "Listing you requested for does not exit!");
        return res.redirect('/listings');
    }
    res.render('listings/show.ejs', { listing });
};

module.exports.createListing = async (req, res,next) => {
    // let { title, description, image, price, location, country } = req.body;   method 1
    //  let listing =req.body; // method 2


    //  let result= listingSchema.validate(req.body);
    //  console.log(result);
    //  console.log(result.error);
    //  if (result.error) { 
    //     throw new ExpressError(404, result.error);
    // }
            //    console.log(req.file);
    let url = req.file.path;
    let filename = req.file.filename;
    //  console.log(url, "..", filename);

    const newListing = new Listing(req.body.listing);
    newListing.owner = req.user._id;
    newListing.image= {url, filename};
    await newListing.save();
    req.flash("success", "New Listing Created");
    res.redirect('/listings');
};


module.exports.renderEditForm = async (req, res) => {
    let { id } = req.params; 
    let listing = await Listing.findById(id);
    if (!listing) { 
         req.flash("error", "Listing you requested for does not exit!");
        return res.redirect('/listings');
    }

    let originalImageUrl = listing.image.url;
    originalImageUrl.replace("/upload", "/upload/w_250");

    res.render('listings/edit.ejs', { listing ,originalImageUrl});
};

module.exports.updateListing = async (req, res) => {
     let { id } = req.params; 
    let listing = await Listing.findByIdAndUpdate(id, {...req.body.listing});
            // console.log(req.file);

    if( typeof req.file !== "undefined") {
      let url = req.file.path;
      let filename = req.file.filename;
        // console.log(url, "..", filename);
      listing.image= {url, filename};
    await listing.save(); 
    }  
     req.flash("success", " Listing Updated");
    res.redirect(`/listings/${id}`);
};

module.exports.destroyListing = async (req, res) => {
    let { id } = req.params;    
    let deletedListing = await Listing.findByIdAndDelete(id);
    // console.log(deletedListing);
     req.flash("success", "Listing Deleted");
    res.redirect('/listings');
};