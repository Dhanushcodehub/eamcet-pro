import { getIdToken } from "firebase/auth";

export async function apiPost(path, payload) {
  const auth = window._firebaseAuth;
  const currentUser = auth?.currentUser;
  if (!currentUser) throw new Error("Please sign in before continuing.");

  // Refresh the token so email_verified and newly issued custom claims are
  // reflected immediately after the user completes verification.
  const token = await getIdToken(currentUser, true);
  const response = await fetch(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const raw = await response.text();
  let data = {};
  try { data = raw ? JSON.parse(raw) : {}; } catch (_) {}
  if (!response.ok) {
    const baseMsg = data.error || raw || "The request could not be completed.";
    throw new Error(data.code ? `${baseMsg} [${data.code}]` : baseMsg);
  }
  return data;
}
