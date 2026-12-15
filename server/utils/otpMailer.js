// Sends the password-reset OTP through Brevo's HTTPS API.
// Render's free plan blocks SMTP ports, so mail cannot be sent with Gmail SMTP there.
// Needed in Render Environment (and optionally server/.env for local testing):
//   BREVO_API_KEY=<key from Brevo>
//   BREVO_SENDER_EMAIL=ashwijahrconsultancy@gmail.com
//   BREVO_SENDER_NAME=ASHWIJA PayNexa   (optional)

// On localhost with no key set, the OTP is printed in the server console instead.
// Never used in production.
async function sendOtpEmail(to, otp) {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Email is not configured on the server (BREVO_API_KEY).");
    }
    console.log(`[DEV] Email not configured. OTP for ${to}: ${otp}`);
    return;
  }

  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender: {
        name: process.env.BREVO_SENDER_NAME || "ASHWIJA PayNexa",
        email: process.env.BREVO_SENDER_EMAIL || "ashwijahrconsultancy@gmail.com",
      },
      to: [{ email: to }],
      subject: "Your ASHWIJA PayNexa password reset OTP",
      textContent: `Your password reset OTP is ${otp}. It is valid for 10 minutes. If you did not ask for this, ignore this email.`,
      htmlContent: `
  <div style="font-family:Arial,Helvetica,sans-serif;max-width:480px;margin:auto;color:#1e293b">
    <div style="background:#0b2545;border-radius:12px 12px 0 0;padding:20px;text-align:center;color:#fff;font-weight:bold;letter-spacing:1px">ASHWIJA PayNexa</div>
    <div style="border:1px solid #e2e8f0;border-top:none;border-radius:0 0 12px 12px;padding:28px">
      <p style="margin:0 0 12px;font-size:14px;color:#475569">Use this OTP to reset your password. It is valid for <b>10 minutes</b>.</p>
      <div style="font-size:28px;font-weight:bold;letter-spacing:8px;color:#0b2545;text-align:center;padding:14px;background:#f1f5f9;border-radius:8px">${otp}</div>
      <p style="margin:20px 0 0;font-size:12px;color:#94a3b8">If you did not ask for this, ignore this email. Your password will not change.</p>
    </div>
  </div>`,
    }),
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`Brevo error ${res.status}: ${detail}`);
  }
}

module.exports = { sendOtpEmail };