import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getStorage } from "firebase-admin/storage";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";

initializeApp();
const lovableApiKey = defineSecret("LOVABLE_API_KEY");
const languageNames: Record<string, string> = {
  en:"English",hi:"Hindi",es:"Spanish",fr:"French",de:"German",it:"Italian",pt:"Portuguese",nl:"Dutch",sv:"Swedish",ru:"Russian",ja:"Japanese",ko:"Korean",zh:"Chinese",ar:"Arabic",bn:"Bengali",ta:"Tamil",te:"Telugu",kn:"Kannada"
};

export const petAssistant = onCall({ secrets: [lovableApiKey], timeoutSeconds: 120 }, async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in to use PawPal AI.");
  const messages = Array.isArray(request.data?.messages) ? request.data.messages : [];
  if (messages.length < 1 || messages.length > 30) throw new HttpsError("invalid-argument", "Invalid message count.");
  const safeMessages = messages.map((m: {role?: string; content?: string}) => ({
    role: m?.role === "assistant" ? "assistant" : "user",
    content: typeof m?.content === "string" ? m.content.slice(0, 6000) : ""
  })).filter((m: {content: string}) => m.content.length > 0);
  if (!safeMessages.length) throw new HttpsError("invalid-argument", "No valid messages supplied.");
  const langCode = typeof request.data?.language === "string" ? request.data.language.split("-")[0].toLowerCase() : "en";
  const langName = languageNames[langCode] || "English";
  const key = lovableApiKey.value();
  if (!key) throw new HttpsError("failed-precondition", "AI service is not configured.");
  const systemPrompt = `You are PawPal AI 🐾✨. Respond entirely in ${langName}. Be friendly, confident and concise. Help with pet care, routines, learning and general topics. Avoid dangerous instructions. For pet health topics, clarify that you are not a veterinarian and recommend a qualified veterinarian when appropriate.`;
  const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method:"POST", headers:{Authorization:`Bearer ${key}`,"Content-Type":"application/json"},
    body:JSON.stringify({model:"google/gemini-2.5-flash",messages:[{role:"system",content:systemPrompt},...safeMessages]})
  });
  if (!response.ok) {
    if (response.status === 429) throw new HttpsError("resource-exhausted", "AI rate limit reached. Try again later.");
    throw new HttpsError("internal", "The AI service could not complete the request.");
  }
  const payload = await response.json() as {choices?: Array<{message?: {content?: string}} >};
  return {content:payload.choices?.[0]?.message?.content || ""};
});

export const deleteAccount = onCall(async (request) => {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in first.");
  const uid = request.auth.uid;
  try { await getStorage().bucket().deleteFiles({prefix:`users/${uid}/`}); }
  catch (error) {
    console.error("Storage cleanup failed", error);
    throw new HttpsError("internal", "Could not remove account files. Account was not deleted.");
  }
  await getAuth().deleteUser(uid);
  return {success:true};
});
