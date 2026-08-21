const User = require("../models/user.js");


module.exports.renderSignupForm = (req, res) => {
    res.render("users/signup.ejs");
};

module.exports.signUp = async(req, res) => {
   try{
    let { username , email , password} = req.body;
    const newUser = new User({username , email});
    const registeredUser= await User.register(newUser , password);
    console.log(registeredUser);
    req.login(registeredUser, (err)=> {
     if(err){
      return next(err);
     }
     req.flash("success","Welcome to wanderlust!");
     res.redirect("/listings");
   });
   } catch (e){
    req.flash("error", e.message);
    res.redirect("/signup");
   }
};

module.exports.renderLoginForm = (req, res) => {
    res.render("users/login.ejs");
}; 

module.exports.logIn = async(req, res) => {
     req.flash("success","Welcome to wanderlust!");
     res.redirect(res.locals.redirectUrl || "/listings");
};

module.exports.logOut = (req,res)=>{
   req.logout((err)=> {
     if(err){
      return next(err);
     }
     req.flash("success","Welcome to wanderlust!");
     res.redirect("/listings");
   })
};