import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { defineSecret } from "firebase-functions/params";
import { HttpsError, onCall } from "firebase-functions/v2/https";

initializeApp();
const db = getFirestore();
const lovableApiKey = defineSecret("LOVABLE_API_KEY");
const mapboxToken = defineSecret("MAPBOX_PUBLIC_TOKEN");

const languageNames: Record<string, string> = {
  en: "English", hi: "Hindi", es: "Spanish", fr: "French", de: "German",
  it: "Italian", pt: "Portuguese", nl: "Dutch", sv: "Swedish", ru: "Russian",
  ja: "Japanese", ko: "Korean", zh: "Chinese", ar: "Arabic", bn: "Bengali",
  ta: "Tamil", te: "Telugu", kn: "Kannada",
};

export const getMapboxToken = onCall({ secrets: [mapboxToken], enforceAppCheck: false }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to use map features.");
  const token = mapboxToken.value();
  if (!token) throw new HttpsError("failed-precondition", "MAPBOX_PUBLIC_TOKEN is not configured.");
  return { token };
});

export const petAssistant = onCall({ secrets: [lovableApiKey], timeoutSeconds: 120, memory: "256MiB" }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Authentication required.");
  // Limit paid upstream calls per authenticated user, across function instances.
  const limitRef = db.collection("assistant_limits").doc(request.auth.uid);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(limitRef);
    const now = Date.now();
    const start = snap.data()?.windowStart ?? 0;
    const count = now - start < 60000 ? (snap.data()?.count ?? 0) : 0;
    if (count >= 10) throw new HttpsError("resource-exhausted", "Please wait a minute before trying again.");
    tx.set(limitRef, { windowStart: count === 0 ? now : start, count: count + 1 });
  });
  const messages = Array.isArray(request.data?.messages) ? request.data.messages : [];
  if (messages.length < 1 || messages.length > 30) throw new HttpsError("invalid-argument", "Invalid message count.");
  const safeMessages = messages.map((m: any) => ({
    role: m?.role === "assistant" ? "assistant" : "user",
    content: typeof m?.content === "string" ? m.content.slice(0, 6000) : "",
  })).filter((m: any) => m.content.length > 0);
  if (!safeMessages.length) throw new HttpsError("invalid-argument", "No valid messages supplied.");
  const languageCode = typeof request.data?.language === "string" ? request.data.language.split("-")[0].toLowerCase() : "en";
  const language = languageNames[languageCode] || "English";
  const apiKey = lovableApiKey.value();
  if (!apiKey) throw new HttpsError("failed-precondition", "LOVABLE_API_KEY is not configured.");
  const systemPrompt = `You are PawPal AI 🐾✨. Respond entirely in ${language}, naturally and concisely. You were created by the PawPal team; never claim to be made by another company. Be friendly, confident, playful, and helpful. For pet health topics, explain that you are not a veterinarian and recommend a qualified veterinarian when appropriate. Do not provide dangerous instructions.`;
  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: "google/gemini-2.5-flash", messages: [{ role: "system", content: systemPrompt }, ...safeMessages], stream: false }),
  });
  if (!response.ok) {
    if (response.status === 429) throw new HttpsError("resource-exhausted", "Rate limits exceeded. Please try again later.");
    if (response.status === 402) throw new HttpsError("unavailable", "AI service temporarily unavailable.");
    console.error("AI gateway returned", response.status);
    throw new HttpsError("internal", "Failed to get AI response.");
  }
  const result: any = await response.json();
  const text = result?.choices?.[0]?.message?.content;
  if (typeof text !== "string" || !text.trim()) throw new HttpsError("internal", "The AI service returned an empty response.");
  return { text };
});

// Delete in bounded batches; failures propagate so the caller can retry.
async function deleteQuery(query: FirebaseFirestore.Query) {
  while (true) {
    const snapshot = await query.limit(400).get();
    if (snapshot.empty) return;
    const batch = db.batch();
    snapshot.docs.forEach((item) => batch.delete(item.ref));
    await batch.commit();
  }
}

export const deleteAccount = onCall({ timeoutSeconds: 120 }, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Authentication required.");
  const authTime = request.auth?.token.auth_time;
  if (typeof authTime !== "number" || Date.now() / 1000 - authTime > 300) {
    throw new HttpsError("failed-precondition", "Sign in again before deleting your account.");
  }
  // Older messages have no owner field. Delete them by their owned conversation.
  for (const field of ["user_id", "uid"]) {
    const conversations = await db.collection("ai_conversations").where(field, "==", uid).get();
    for (const conversation of conversations.docs) {
      await deleteQuery(db.collection("ai_messages").where("conversation_id", "==", conversation.id));
    }
  }
  const bucket = getStorage().bucket();
  // Older profile uploads used pet-photos/avatars/<uid>-<timestamp> and were
  // outside the UID-prefixed directory removed below. Clean the avatar still
  // referenced by this user's profile before deleting the profile document.
  const profiles = await db.collection("profiles").where("user_id", "==", uid).get();
  for (const profile of profiles.docs) {
    const avatarUrl = profile.data().avatar_url;
    if (typeof avatarUrl !== "string") continue;
    try {
      const parsed = new URL(avatarUrl);
      if (parsed.hostname !== "firebasestorage.googleapis.com") continue;
      const encodedPath = parsed.pathname.split("/o/")[1];
      if (!encodedPath) continue;
      const objectPath = decodeURIComponent(encodedPath);
      if (objectPath.startsWith("pet-photos/avatars/")) {
        await bucket.file(objectPath).delete({ ignoreNotFound: true });
      }
    } catch (error) {
      console.warn("Could not clean up a legacy profile photo.", error);
    }
  }
  const collections = [
    "profiles", "pets", "reminders", "health_records", "weight_logs", "nutrition_logs",
    "activity_logs", "mood_logs", "adoption_pets", "emergency_contacts", "user_roles", "ai_messages",
    "ai_conversations", "login_activity", "notification_preferences"
  ];
  for (const collectionName of collections) {
    for (const field of ["user_id", "uid"]) {
      await deleteQuery(db.collection(collectionName).where(field, "==", uid));
    }
  }
  await db.collection("user_metadata").doc(uid).delete();
  await db.collection("assistant_limits").doc(uid).delete();
  await bucket.deleteFiles({ prefix: `pet-photos/${uid}/`, force: true });
  await getAuth().deleteUser(uid);
  return { success: true };
});
