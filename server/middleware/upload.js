const fs = require("fs");
const path = require("path");
const multer = require("multer");

const ALLOWED = {
  "application/pdf": ".pdf",
  "image/jpeg": ".jpg",
  "image/png": ".png",
};

// Logos are images only.
const LOGO_TYPES = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
};

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/**
 * Files land in uploads/{folder}/{id}/{docKey}-{timestamp}.{ext}
 * The timestamp means two uploads can never overwrite each other.
 */
function makeUploader(
  folder,
  allowed = ALLOWED,
  message = "Only PDF, JPG and PNG files are accepted"
) {
  const storage = multer.diskStorage({
    destination(req, file, cb) {
      const dir = path.join(
        __dirname,
        "..",
        "uploads",
        folder,
        String(req.params.id)
      );
      cb(null, ensureDir(dir));
    },
    filename(req, file, cb) {
      const ext = allowed[file.mimetype] || path.extname(file.originalname);
      const key = req.params.docKey || "logo";
      cb(null, `${key}-${Date.now()}${ext}`);
    },
  });

  return multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter(req, file, cb) {
      if (allowed[file.mimetype]) return cb(null, true);
      cb(new Error(message));
    },
  });
}

const uploadDocument = makeUploader("companies");
const uploadEmployeeDocument = makeUploader("employees");
const uploadLogo = makeUploader(
  "companies",
  LOGO_TYPES,
  "Logo must be a JPG or PNG image"
);

module.exports = { uploadDocument, uploadEmployeeDocument, uploadLogo, makeUploader };