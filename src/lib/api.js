import { getIdToken } from "firebase/auth";

export async function apiPost(path, payload) {
  const auth = window._firebaseAuth;
  const currentUser = auth?.currentUser;
  if (!currentUser) throw new Error("Please sign in before continuing.");

  const token = await getIdToken(currentUser);
  const response = await fetch(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "The request could not be completed.");
  return data;
}
