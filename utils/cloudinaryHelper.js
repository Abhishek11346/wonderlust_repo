const { cloudinary } = require("../cloudConfig.js");

module.exports.destroyImage = async (filename) => {
    if (!filename || filename === "listingimage") return;
    if (!process.env.CLOUD_NAME || !process.env.CLOUD_API_KEY || !process.env.CLOUD_API_SECRET) return;
    try {
        await cloudinary.uploader.destroy(filename);
    } catch (err) {
        console.error(`Failed to delete Cloudinary image (${filename}):`, err.message);
    }
};
