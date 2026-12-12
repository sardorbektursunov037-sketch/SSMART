// Faqat admin panel uchun: Firebase (jonli kuzatish, saqlash, kirish)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, doc, onSnapshot, setDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { FB_CFG, state, applyPayload, buildPayload } from "/common.js";

export const app = initializeApp(FB_CFG);
const db = getFirestore(app);
const REF = doc(db, "ssmart", "narx_v1");

/* Login → Firebase ichki emaili. Masalan "ssmart" → "ssmart@ssmart.uz".
   Firebase Console'da foydalanuvchi aynan shu email bilan yaratiladi. */
export const LOGIN_DOMAIN = "ssmart.uz";
export function loginToEmail(login) {
  login = String(login).trim().toLowerCase();
  return login.includes("@") ? login : login + "@" + LOGIN_DOMAIN;
}

export function watchPrices(onChange, onError) {
  return onSnapshot(REF, snap => {
    if (snap.exists()) applyPayload(snap.data());
    state.loaded = true;
    onChange(state);
  }, err => { console.warn("Firestore:", err && err.message); onError && onError(err); });
}

export async function savePrices() {
  const ts = Date.now();
  await setDoc(REF, { payload: buildPayload(), ts }, { merge: true });
  state.ts = ts;
}
