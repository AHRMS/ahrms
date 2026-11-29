// Forgot password by email OTP.
// Step 1: POST /auth/password-otp/send   { email }
// Step 2: POST /auth/password-otp/reset  { email, otp, newPassword }
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const prisma = require("../utils/prisma");
const { sendOtpEmail } = require("../utils/otpMailer");

const OTP_TTL_MS = 10 * 60 * 1000; // OTP valid for 10 minutes
const RESEND_WAIT_MS = 60 * 1000; // one OTP per minute per account
const MAX_WRONG_TRIES = 5; // after this, ask for a new OTP

// Kept in memory, so restarting the server clears pending OTPs.
const otps = new Map(); // email -> { hash, expiresAt, lastSentAt, wrongTries }

const hashOtp = (email, otp) =>
  crypto.createHash("sha256").update(`${email}:${otp}`).digest("hex");

const GENERIC_REPLY = "If this user name exists, an OTP has been sent to its email.";

exports.sendOtp = async (req, res, next) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    if (!email) return res.status(400).json({ message: "Enter your user name" });

    const rec = otps.get(email);
    const waitLeft = (rec?.lastSentAt || 0) + RESEND_WAIT_MS - Date.now();
    if (waitLeft > 0) {
      return res.status(429).json({
        message: `Please wait ${Math.ceil(waitLeft / 1000)} seconds before asking for a new OTP`,
      });
    }

    const user = await prisma.adminUser.findUnique({ where: { email } });

    // Unknown or inactive accounts get the same reply, so the page can't be used
    // to find out which user names exist.
    if (user && user.active) {
      const otp = String(crypto.randomInt(100000, 1000000));
      try {
        await sendOtpEmail(user.email, otp);
      } catch (err) {
        console.error("OTP email failed:", err.message);
        return res.status(500).json({
          message: "Could not send the OTP email. Check SMTP_USER and SMTP_PASS in server/.env.",
        });
      }
      otps.set(email, {
        hash: hashOtp(email, otp),
        expiresAt: Date.now() + OTP_TTL_MS,
        lastSentAt: Date.now(),
        wrongTries: 0,
      });
    }

    res.json({ ok: true, message: GENERIC_REPLY });
  } catch (e) {
    next(e);
  }
};

exports.resetWithOtp = async (req, res, next) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const otp = String(req.body.otp || "").trim();
    const newPassword = String(req.body.newPassword || "");

    if (!email || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ message: "Enter the 6-digit OTP" });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({ message: "New password must be at least 8 characters" });
    }

    const rec = otps.get(email);
    if (!rec || Date.now() > rec.expiresAt) {
      otps.delete(email);
      return res.status(400).json({ message: "The OTP has expired. Please ask for a new one." });
    }
    if (rec.wrongTries >= MAX_WRONG_TRIES) {
      otps.delete(email);
      return res.status(429).json({ message: "Too many wrong OTP attempts. Ask for a new OTP." });
    }
    if (rec.hash !== hashOtp(email, otp)) {
      rec.wrongTries += 1;
      return res.status(400).json({ message: "The OTP is wrong" });
    }

    const user = await prisma.adminUser.findUnique({ where: { email } });
    if (!user || !user.active) {
      return res.status(400).json({ message: "Invalid request. Please ask for a new OTP." });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.adminUser.update({ where: { id: user.id }, data: { passwordHash } });
    otps.delete(email);

    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
};
