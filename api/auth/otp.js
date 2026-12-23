import crypto from "node:crypto";
import { getAdminServices, badRequest, onlyPost, requireUser, sendError } from "../_firebaseAdmin.js";

const OTP_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 45 * 1000;
const MAX_ATTEMPTS = 5;
const OTP_PEPPER = process.env.OTP_SECRET || "eamcetpro-signup-otp";

function hashCode(uid, code) {
  return crypto.createHash("sha256").update(`${uid}:${code}:${OTP_PEPPER}`).digest("hex");
}

function buildEmailHtml(code) {
  const digits = String(code).split("").join("</span><span style=\"display:inline-block;margin:0 3px;padding:10px 12px;border-radius:10px;background:#1b1b1b;border:1px solid #2a2a2a;color:#c8f751;font-size:26px;font-weight:800;\">");
  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#0b0b0b;font-family:'Plus Jakarta Sans',Segoe UI,Arial,sans-serif;">
    <div style="padding:36px 16px;">
      <div style="max-width:480px;margin:0 auto;background:#121212;border:1px solid #242424;border-radius:22px;padding:34px 30px;color:#f5f5f5;">
        <div style="font-size:20px;font-weight:800;letter-spacing:-0.4px;margin-bottom:22px;">EAMCET<span style="color:#c8f751;">Pro</span></div>
        <h1 style="margin:0 0 10px;font-size:22px;font-weight:800;letter-spacing:-0.3px;">Verify your email</h1>
        <p style="margin:0 0 24px;color:#a0a0a0;font-size:14px;line-height:1.6;">Enter this code to finish creating your EAMCET Pro account. The code expires in 10 minutes.</p>
        <div style="text-align:center;margin:0 0 24px;"><span style="display:inline-block;margin:0 3px;padding:10px 12px;border-radius:10px;background:#1b1b1b;border:1px solid #2a2a2a;color:#c8f751;font-size:26px;font-weight:800;">${digits}</span></div>
        <p style="margin:0;color:#808080;font-size:12px;line-height:1.6;">If you did not request this code, you can ignore this email. Nobody can sign in with your email without it.</p>
      </div>
    </div>
  </body>
</html>`;
}

async function sendOtpEmail(email, code) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    const error = new Error("Email verification is not set up yet");
    error.statusCode = 503;
    error.publicCode = "EMAIL_NOT_CONFIGURED";
    throw error;
  }
  const from = process.env.EMAIL_FROM || "EAMCET Pro <noreply@eamcetpro.tech>";
  let response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [email],
        subject: `${code} is your EAMCET Pro verification code`,
        html: buildEmailHtml(code),
        text: `Your EAMCET Pro verification code is ${code}. It expires in 10 minutes.`,
      }),
    });
  } catch (cause) {
    console.error("Email request failed:", cause);
    const error = new Error("Could not send the verification email");
    error.statusCode = 502;
    error.publicCode = "EMAIL_SEND_FAILED";
    throw error;
  }
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error("Email send failed:", response.status, detail);
    const error = new Error("Could not send the verification email");
    error.statusCode = 502;
    error.publicCode = "EMAIL_SEND_FAILED";
    throw error;
  }
}

export default async function handler(req, res) {
  if (!onlyPost(req, res)) return;
  try {
    const { action, code } = req.body || {};
    const decoded = await requireUser(req);
    const email = decoded.email;
    if (!email) throw badRequest("Your account has no email address");

    const { auth, db } = getAdminServices();
    const otpRef = db.collection("signupOtps").doc(decoded.uid);
    const now = Date.now();

    if (action === "send") {
      const existing = await otpRef.get();
      if (existing.exists) {
        const data = existing.data();
        if (now - Number(data.createdAt || 0) < RESEND_COOLDOWN_MS) {
          const error = new Error("Please wait a moment before requesting a new code");
          error.statusCode = 429;
          throw error;
        }
      }
      const otp = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
      await sendOtpEmail(email, otp);
      await otpRef.set({
        codeHash: hashCode(decoded.uid, otp),
        email,
        createdAt: now,
        expiresAt: now + OTP_TTL_MS,
        attempts: 0,
      });
      return res.status(200).json({ sent: true, expiresAt: now + OTP_TTL_MS });
    }

    if (action === "verify") {
      if (typeof code !== "string" || !/^\d{6}$/.test(code)) {
        throw badRequest("Enter the 6-digit code from your email");
      }
      // If the account was already verified (e.g. double-click or bridge retry), succeed cleanly
      // instead of returning a misleading "expired" error after the OTP doc was already consumed.
      const userRecord = await auth.getUser(decoded.uid);
      if (userRecord.emailVerified) {
        await otpRef.delete().catch(() => {});
        return res.status(200).json({ verified: true, alreadyVerified: true });
      }
      const snapshot = await otpRef.get();
      const data = snapshot.exists ? snapshot.data() : null;
      if (!data || Number(data.expiresAt || 0) <= now) {
        if (snapshot.exists) await otpRef.delete();
        throw badRequest("This code has expired. Please resend a new code.");
      }
      if (Number(data.attempts || 0) >= MAX_ATTEMPTS) {
        await otpRef.delete();
        const error = new Error("Too many wrong attempts. Please resend a new code");
        error.statusCode = 429;
        throw error;
      }
      const expected = Buffer.from(String(data.codeHash), "hex");
      const actual = Buffer.from(hashCode(decoded.uid, code), "hex");
      const matches = expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
      if (!matches) {
        await otpRef.update({ attempts: Number(data.attempts || 0) + 1 });
        throw badRequest("Incorrect code. Please check your email and try again");
      }
      await auth.updateUser(decoded.uid, { emailVerified: true });
      await otpRef.delete();
      return res.status(200).json({ verified: true });
    }

    throw badRequest("Invalid verification action");
  } catch (error) {
    sendError(res, error);
  }
}
