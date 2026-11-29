const express = require("express");
const c = require("../controllers/companyController");
const { uploadDocument, uploadLogo } = require("../middleware/upload");
const { documentChecklist } = require("../utils/documentChecklist");

const router = express.Router();

// the checklist itself, so the frontend never drifts out of step
router.get("/document-checklist", (req, res) => res.json(documentChecklist));

router.get("/", c.list);
router.post("/", c.create);
router.get("/:id", c.getOne);
router.put("/:id", c.update);
router.delete("/:id", c.remove);

// logo: JPG or PNG only
router.post("/:id/logo", uploadLogo.single("file"), c.uploadLogo);
router.post(
  "/:id/documents/:docKey",
  uploadDocument.single("file"),
  c.uploadDocument
);
router.patch("/:id/documents/:docKey", c.updateDocument);

module.exports = router;