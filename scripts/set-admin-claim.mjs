import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

// Accepts either a Firebase UID or an email address as argv[2] or ADMIN_UID / ADMIN_EMAIL.
// Optional ADMIN_PASSWORD env var creates the user (if missing) or updates the password
// strictly server-side without ever committing credentials to source control.
const identifier = process.argv[2] || process.env.ADMIN_EMAIL || process.env.ADMIN_UID;
const action = process.argv[3] || "grant";
const password = process.env.ADMIN_PASSWORD || "";
const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

if (!identifier || !["grant", "revoke"].includes(action)) {
  console.error("Usage: ADMIN_EMAIL=you@example.com [ADMIN_PASSWORD=...] node scripts/set-admin-claim.mjs [email|uid] [grant|revoke]");
  process.exit(1);
}
if (!raw) {
  console.error("FIREBASE_SERVICE_ACCOUNT_JSON must be set in the local shell and must never be committed.");
  process.exit(1);
}

const serviceAccount = JSON.parse(raw);
const app = getApps()[0] || initializeApp({
  credential: cert({
    projectId: serviceAccount.projectId || serviceAccount.project_id,
    clientEmail: serviceAccount.clientEmail || serviceAccount.client_email,
    privateKey: (serviceAccount.privateKey || serviceAccount.private_key || "").replace(/\\n/g, "\n"),
  }),
});

const auth = getAuth(app);
const isEmail = identifier.includes("@");

let user;
try {
  user = isEmail ? await auth.getUserByEmail(identifier) : await auth.getUser(identifier);
} catch (err) {
  if (isEmail && action === "grant" && err.code === "auth/user-not-found" && password) {
    user = await auth.createUser({
      email: identifier,
      password,
      emailVerified: true,
      displayName: "EAMCET Pro Admin",
    });
    console.log(`Created Firebase user ${user.email} (${user.uid}).`);
  } else {
    throw err;
  }
}

if (password && action === "grant") {
  await auth.updateUser(user.uid, { password, emailVerified: true });
  console.log(`Updated password and verified email for ${user.email || user.uid}.`);
}

const claims = { ...(user.customClaims || {}) };
if (action === "grant") claims.admin = true;
else delete claims.admin;

await auth.setCustomUserClaims(user.uid, claims);
await auth.revokeRefreshTokens(user.uid);
console.log(`${action === "grant" ? "Granted" : "Revoked"} admin access for ${user.email || user.uid} (UID: ${user.uid}). Sign in at /admin to continue.`);

