const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const { cloudinary, isConfigured } = require("../config/cloudinary");

const maxBytes = (Number(process.env.MAX_UPLOAD_MB) || 5) * 1024 * 1024;
const allowed = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

const fileFilter = (_req, file, cb) => {
  if (!allowed.has(file.mimetype)) return cb(new Error("Unsupported image type. Use JPEG, PNG, WEBP, or GIF."));
  cb(null, true);
};

function uploadMiddleware(req, res, next) {
  if (!isConfigured()) return res.status(503).json({ message: "Image storage is not configured. Add Cloudinary credentials to .env." });
  const storage = new CloudinaryStorage({
    cloudinary,
    params: {
      folder: "postpilot/posts",
      allowed_formats: ["jpg", "jpeg", "png", "webp", "gif"],
      transformation: [{ width: 1600, height: 1200, crop: "limit", quality: "auto", fetch_format: "auto" }]
    }
  });
  multer({ storage, limits: { fileSize: maxBytes }, fileFilter }).single("image")(req, res, (error) => {
    if (error) return res.status(400).json({ message: error.message || "Upload failed." });
    next();
  });
}
module.exports = { uploadMiddleware };
