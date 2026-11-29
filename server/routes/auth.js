const express = require("express");
const c = require("../controllers/authController");
const otp = require("../controllers/passwordOtpController");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

router.post("/login", c.login);
router.get("/me", requireAuth, c.me);
router.post("/change-password", requireAuth, c.changePassword);

// Forgot password: OTP sent by email
router.post("/password-otp/send", otp.sendOtp);
router.post("/password-otp/reset", otp.resetWithOtp);

module.exports = router;