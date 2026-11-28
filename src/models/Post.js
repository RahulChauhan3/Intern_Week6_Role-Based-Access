const mongoose = require("mongoose");

const postSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 4, maxlength: 140 },
  excerpt: { type: String, required: true, trim: true, maxlength: 280 },
  content: { type: String, required: true, minlength: 20, maxlength: 20000 },
  category: { type: String, required: true, trim: true, maxlength: 40, default: "General" },
  tags: [{ type: String, trim: true, maxlength: 24 }],
  image: {
    url: { type: String, default: "" },
    publicId: { type: String, default: "" }
  },
  author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true }
}, { timestamps: true });

postSchema.index({ title: "text", excerpt: "text", content: "text", tags: "text" });
postSchema.index({ createdAt: -1 });
module.exports = mongoose.model("Post", postSchema);
