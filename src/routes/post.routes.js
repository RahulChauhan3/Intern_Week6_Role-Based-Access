const router = require("express").Router();
const Post = require("../models/Post");
const asyncHandler = require("../utils/asyncHandler");
const { protect, authorize } = require("../middleware/auth.middleware");
const { uploadMiddleware } = require("../middleware/upload.middleware");
const { cloudinary } = require("../config/cloudinary");

const publicFields = "title excerpt content category tags image author createdAt updatedAt";
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

router.get("/", asyncHandler(async (req, res) => {
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(24, Math.max(1, Number.parseInt(req.query.limit, 10) || 6));
  const search = String(req.query.search || "").trim().slice(0, 100);
  const category = String(req.query.category || "").trim().slice(0, 40);
  const sort = ["newest", "oldest", "title"].includes(req.query.sort) ? req.query.sort : "newest";
  const filter = {};
  if (search) {
    const safe = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ title: safe }, { excerpt: safe }, { content: safe }, { tags: safe }];
  }
  if (category && category !== "All") filter.category = category;
  const sortMap = { newest: { createdAt: -1 }, oldest: { createdAt: 1 }, title: { title: 1 } };
  const [items, total] = await Promise.all([
    Post.find(filter).select(publicFields).populate("author", "name").sort(sortMap[sort]).skip((page - 1) * limit).limit(limit).lean(),
    Post.countDocuments(filter)
  ]);
  res.json({
    data: items,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit), hasNextPage: page * limit < total, hasPreviousPage: page > 1 },
    filters: { search, category, sort }
  });
}));

router.get("/:id", asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id).select(publicFields).populate("author", "name");
  if (!post) return res.status(404).json({ message: "Post not found." });
  res.json({ data: post });
}));

router.post("/", protect, asyncHandler(async (req, res) => {
  const { title, excerpt, content, category, tags } = req.body;
  const post = await Post.create({ title, excerpt, content, category, tags: Array.isArray(tags) ? tags : [], author: req.user._id });
  res.status(201).json({ data: await post.populate("author", "name") });
}));

router.post("/:id/image", protect, uploadMiddleware, asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "Choose an image to upload." });
  const post = await Post.findById(req.params.id);
  if (!post) {
    await cloudinary.uploader.destroy(req.file.filename);
    return res.status(404).json({ message: "Post not found." });
  }
  if (post.author.toString() !== req.user._id.toString() && req.user.role !== "admin") {
    await cloudinary.uploader.destroy(req.file.filename);
    return res.status(403).json({ message: "Only the author or an admin can change this image." });
  }
  if (post.image.publicId) await cloudinary.uploader.destroy(post.image.publicId).catch(() => {});
  post.image = { url: req.file.path, publicId: req.file.filename };
  await post.save();
  res.json({ message: "Image uploaded successfully.", data: post.image });
}));

router.patch("/:id", protect, asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: "Post not found." });
  if (post.author.toString() !== req.user._id.toString() && req.user.role !== "admin") return res.status(403).json({ message: "You cannot edit this post." });
  for (const key of ["title", "excerpt", "content", "category", "tags"]) if (req.body[key] !== undefined) post[key] = req.body[key];
  await post.save();
  res.json({ data: await post.populate("author", "name") });
}));

router.delete("/:id", protect, asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) return res.status(404).json({ message: "Post not found." });
  if (post.author.toString() !== req.user._id.toString() && req.user.role !== "admin") return res.status(403).json({ message: "You cannot delete this post." });
  if (post.image.publicId) await cloudinary.uploader.destroy(post.image.publicId).catch(() => {});
  await post.deleteOne();
  res.json({ message: "Post deleted." });
}));

router.get("/admin/overview", protect, authorize("admin"), asyncHandler(async (_req, res) => {
  const [posts, users] = await Promise.all([Post.countDocuments(), require("../models/User").countDocuments()]);
  res.json({ posts, users });
}));
module.exports = router;
