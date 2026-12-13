import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const uid = process.argv[2] || process.env.ADMIN_UID;
const action = process.argv[3] || "grant";
const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

if (!uid || !["grant", "revoke"].includes(action)) {
  console.error("Usage: ADMIN_UID=<firebase uid> npm run admin:claim -- [uid] [grant|revoke]");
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
const user = await auth.getUser(uid);
const claims = { ...(user.customClaims || {}) };
if (action === "grant") claims.admin = true;
else delete claims.admin;
await auth.setCustomUserClaims(uid, claims);
await auth.revokeRefreshTokens(uid);
console.log(`${action === "grant" ? "Granted" : "Revoked"} admin access for ${user.email || uid}. The user must sign in again.`);
