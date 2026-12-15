// Sends the password-reset OTP by email (Gmail through nodemailer).
// server/.env needs:
//   SMTP_USER=ashwijahrconsultancy@gmail.com
//   SMTP_PASS=<16-character Gmail app password, no spaces>
//   SMTP_FROM=ASHWIJA PayNexa <ashwijahrconsultancy@gmail.com>   (optional)
const nodemailer = require("nodemailer");

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!user || !pass) return null;
  transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false,
  requireTLS: true,
  auth: { user, pass },
  connectionTimeout: 15000,
});
  return transporter;
}

// Sends the OTP. On localhost with no SMTP settings, the OTP is printed in the
// server console instead, so a reset can still be tested. Never used in production.
async function sendOtpEmail(to, otp) {
  const t = getTransporter();
  if (!t) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Email is not configured on the server (SMTP_USER / SMTP_PASS).");
    }
    console.log(`[DEV] Email not configured. OTP for ${to}: ${otp}`);
    return;
  }

  await t.sendMail({
    from: process.env.SMTP_FROM || `ASHWIJA PayNexa <${process.env.SMTP_USER}>`,
    to,
    subject: "Your ASHWIJA PayNexa password reset OTP",
    text: `Your password reset OTP is ${otp}. It is valid for 10 minutes. If you did not ask for this, ignore this email.`,
    html: `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:auto;color:#1e293b">
    <div style="background:#0b2545;border-radius:12px 12px 0 0;padding:20px;text-align:center;color:#fff;font-weight:bold;letter-spacing:1px">ASHWIJA PayNexa</div>
    <div style="border:1px solid #e2e8f0;border-top:none;border-radius:0 0 12px 12px;padding:28px">
      <p style="margin:0 0 12px;font-size:14px;color:#475569">Use this OTP to reset your password. It is valid for <b>10 minutes</b>.</p>
      <div style="font-size:28px;font-weight:bold;letter-spacing:8px;color:#0b2545;text-align:center;padding:14px;background:#f1f5f9;border-radius:8px">${otp}</div>
      <p style="margin:20px 0 0;font-size:12px;color:#94a3b8">If you did not ask for this, ignore this email. Your password will not change.</p>
    </div>
  </div>`,
  });
}

module.exports = { sendOtpEmail };
