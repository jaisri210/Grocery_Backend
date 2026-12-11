const Upload = require("../models/Upload");

const ALLOWED = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/svg+xml", "image/x-icon", "image/vnd.microsoft.icon"];
const MAX_BYTES = 3 * 1024 * 1024; // 3 MB

// POST /api/uploads  { dataUrl: "data:image/png;base64,....", filename }
exports.uploadImage = async (req, res) => {
  try {
    const { dataUrl, filename } = req.body || {};
    const match = /^data:([\w/+.-]+);base64,(.+)$/.exec(dataUrl || "");
    if (!match) return res.status(400).json({ message: "Invalid image data" });

    const [, contentType, base64] = match;
    if (!ALLOWED.includes(contentType))
      return res.status(400).json({ message: "Only PNG, JPG, WEBP, GIF, SVG or ICO images are allowed" });

    const data = Buffer.from(base64, "base64");
    if (data.length > MAX_BYTES)
      return res.status(400).json({ message: "Image is too large (max 3 MB)" });

    const upload = await Upload.create({ filename, contentType, data, size: data.length });
    res.status(201).json({ url: `/api/uploads/${upload._id}` });
  } catch (error) {
    res.status(500).json({ message: "Upload failed", error: error.message });
  }
};

// GET /api/uploads/:id  (public)
exports.getImage = async (req, res) => {
  try {
    const upload = await Upload.findById(req.params.id);
    if (!upload) return res.status(404).end();
    res.set("Content-Type", upload.contentType);
    res.set("Cache-Control", "public, max-age=31536000, immutable");
    // SVGs can carry scripts; stop them running when opened directly
    res.set("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'");
    res.send(upload.data);
  } catch {
    res.status(404).end();
  }
};
