import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldPath } from "firebase-admin/firestore";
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

export const deleteAccount = onCall({ timeoutSeconds: 120 }, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Authentication required.");
  const collections = [
    "profiles", "pets", "reminders", "health_records", "weight_logs", "nutrition_logs",
    "activity_logs", "adoption_pets", "emergency_contacts", "ai_messages",
    "ai_conversations", "login_activity", "notification_preferences", "user_metadata",
  ];
  for (const collectionName of collections) {
    const field = collectionName === "user_metadata" ? FieldPath.documentId() : "user_id";
    const value = collectionName === "user_metadata" ? uid : uid;
    const snapshot = await db.collection(collectionName).where(field as any, "==", value).get().catch(() => null);
    if (snapshot) {
      const batch = db.batch();
      snapshot.docs.forEach((item) => batch.delete(item.ref));
      await batch.commit();
    }
  }
  const bucket = getStorage().bucket();
  await bucket.deleteFiles({ prefix: `pet-photos/${uid}/`, force: true }).catch(() => undefined);
  await getAuth().deleteUser(uid);
  return { success: true };
});
