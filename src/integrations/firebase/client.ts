import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import {
  createUserWithEmailAndPassword, getAuth, onAuthStateChanged, sendPasswordResetEmail, verifyBeforeUpdateEmail,
  signInWithEmailAndPassword, signOut, updatePassword, updateProfile,
  type User as FirebaseUser
} from "firebase/auth";
import {
  addDoc, collection, deleteDoc, doc, documentId, getDocs, getDoc, getFirestore, limit as firestoreLimit,
  orderBy, query, setDoc, updateDoc, where, type QueryConstraint
} from "firebase/firestore";
import { getStorage, ref, uploadBytes, deleteObject, getDownloadURL } from "firebase/storage";
import { getFunctions, httpsCallable } from "firebase/functions";
import { getAnalytics, isSupported, type Analytics } from "firebase/analytics";

const requiredEnv = (name: keyof ImportMetaEnv) => {
  const value = import.meta.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
};

const optionalEnv = (name: keyof ImportMetaEnv) => import.meta.env[name] || undefined;

const config = {
  apiKey: requiredEnv("VITE_FIREBASE_API_KEY"),
  authDomain: requiredEnv("VITE_FIREBASE_AUTH_DOMAIN"),
  projectId: requiredEnv("VITE_FIREBASE_PROJECT_ID"),
  storageBucket: requiredEnv("VITE_FIREBASE_STORAGE_BUCKET"),
  messagingSenderId: requiredEnv("VITE_FIREBASE_MESSAGING_SENDER_ID"),
  appId: requiredEnv("VITE_FIREBASE_APP_ID"),
  measurementId: optionalEnv("VITE_FIREBASE_MEASUREMENT_ID"),
};
const app: FirebaseApp = getApps()[0] ?? initializeApp(config);
export const firebaseApp = app;
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const functions = getFunctions(app, import.meta.env.VITE_FIREBASE_FUNCTIONS_REGION || "us-central1");
export const analytics: Promise<Analytics | null> =
  typeof window === "undefined"
    ? Promise.resolve(null)
    : isSupported().then((supported) => supported ? getAnalytics(app) : null).catch(() => null);

type AppUser = FirebaseUser & { id: string; user_metadata?: Record<string, any> };
type AppSession = { access_token: string; user: AppUser } | null;
const asUser = (user: FirebaseUser | null): AppUser | null => user ? Object.assign(user, { id: user.uid, user_metadata: { full_name: user.displayName ?? "", avatar_url: user.photoURL ?? "" } }) : null;
const sessionFor = async (user: FirebaseUser | null): Promise<AppSession> => {
  if (!user) return null;
  const appUser = asUser(user)!;
  const metadata = await getDoc(doc(db, "user_metadata", user.uid));
  appUser.user_metadata = { ...appUser.user_metadata, ...(metadata.data() ?? {}) };
  return { access_token: await user.getIdToken(), user: appUser };
};
const errorResult = (error: unknown) => ({ error: error instanceof Error ? error : new Error(String(error)) });

class FirestoreQuery {
  private filters: QueryConstraint[] = [];
  private action: "select" | "insert" | "upsert" | "update" | "delete" = "select";
  private payload: any;
  private singleResult = false;
  private maybeSingleResult = false;
  private countOnly = false;
  private equalityFields = new Set<string>();
  constructor(private table: string) {}
  select(_columns = "*", options?: { count?: string; head?: boolean }) { this.countOnly = options?.count === "exact"; return this; }
  eq(field: string, value: unknown) {
    this.equalityFields.add(field);
    this.filters.push(where(field === "id" ? documentId() : field, "==", value));
    return this;
  }
  private async queryConstraints(): Promise<QueryConstraint[]> {
    const constraints = [...this.filters];
    const currentUser = auth.currentUser;
    const uid = currentUser?.uid;
    const claims = currentUser ? await currentUser.getIdTokenResult() : null;
    const isAdmin = claims?.claims.admin === true;
    const publicCollection = this.action === "select" && (this.table === "adoption_pets" || this.table === "vet_locations");
    // Admins see everything only on admin views; their own pet pages stay their own.
    const adminView = isAdmin && (this.countOnly || this.table === "profiles" || this.table === "adoption_pets");
    if (uid && !adminView && !publicCollection && this.table !== "vet_locations" && !this.equalityFields.has("user_id") && !this.equalityFields.has("uid")) {
      constraints.push(where("user_id", "==", uid));
    }
    return constraints;
  }
  private ownedPayload(value: Record<string, any>) {
    const uid = auth.currentUser?.uid;
    if (!uid || this.table === "vet_locations" || value.user_id || value.uid) return value;
    return { ...value, user_id: uid };
  }
  order(field: string, options?: { ascending?: boolean }) { this.filters.push(orderBy(field, options?.ascending === false ? "desc" : "asc")); return this; }
  limit(value: number) { this.filters.push(firestoreLimit(value)); return this; }
  gte(field: string, value: unknown) { this.filters.push(where(field, ">=", value)); return this; }
  insert(data: any) { this.action = "insert"; this.payload = data; return this; }
  upsert(data: any) { this.action = "upsert"; this.payload = data; return this; }
  update(data: any) { this.action = "update"; this.payload = data; return this; }
  delete() { this.action = "delete"; return this; }
  single() { this.singleResult = true; return this; }
  maybeSingle() { this.maybeSingleResult = true; return this; }
  then(resolve: (value: any) => any, reject?: (reason: any) => any) { return this.execute().then(resolve, reject); }
  private async execute(): Promise<any> {
    try {
      const col = collection(db, this.table);
      if (this.action === "insert" || this.action === "upsert") {
        const values = Array.isArray(this.payload) ? this.payload : [this.payload];
        const inserted: any[] = [];
        for (const original of values) {
          const value = this.ownedPayload(original);
          const documentData = { ...value, created_at: value.created_at ?? new Date().toISOString() };
          let documentId: string;
          if (this.action === "upsert" && value.id) {
            const refDoc = doc(col, String(value.id));
            await setDoc(refDoc, documentData, { merge: true });
            documentId = refDoc.id;
          } else {
            const refDoc = await addDoc(col, documentData);
            documentId = refDoc.id;
          }
          inserted.push({ id: documentId, ...value });
        }
        const data = Array.isArray(this.payload) ? inserted : inserted[0];
        return { data: this.singleResult && Array.isArray(data) ? data[0] ?? null : data, error: null, count: Array.isArray(data) ? data.length : 1 };
      }
      const snap = await getDocs(query(col, ...(await this.queryConstraints())));
      if (this.action === "delete" || this.action === "update") {
        for (const row of snap.docs) {
          if (this.action === "delete" && this.table === "ai_conversations") {
            const messages = await getDocs(query(collection(db, "ai_messages"), where("conversation_id", "==", row.id), where("user_id", "==", auth.currentUser?.uid)));
            await Promise.all(messages.docs.map(message => deleteDoc(message.ref)));
          }
          if (this.action === "delete") await deleteDoc(row.ref);
          else await updateDoc(row.ref, this.payload);
        }
        return { data: null, error: null, count: snap.size };
      }
      let rows: Array<Record<string, any>> = snap.docs.map(d => ({ ...d.data(), id: d.id }));
      // Recreate the small pet-name relations expected by screens that formerly
      // relied on SQL joins. Only attach pets owned by the signed-in user.
      if (["reminders", "health_records", "nutrition_logs", "activity_logs", "mood_logs"].includes(this.table)) {
        const petIds = [...new Set(rows.map(row => row.pet_id).filter((id): id is string => typeof id === "string"))];
        const petSnapshots = await Promise.all(petIds.map(id => getDoc(doc(db, "pets", id))));
        const petNames = new Map<string, string>();
        petSnapshots.forEach(snapshot => {
          const pet = snapshot.data();
          if (pet && pet.user_id === auth.currentUser?.uid && typeof pet.name === "string") {
            petNames.set(snapshot.id, pet.name);
          }
        });
        rows = rows.map(row => ({ ...row, pets: petNames.has(row.pet_id) ? { name: petNames.get(row.pet_id) } : null }));
      }
      if (this.countOnly) return { data: null, count: snap.size, error: null };
      const data = this.singleResult ? rows[0] ?? null : this.maybeSingleResult ? rows[0] ?? null : rows;
      return { data, error: null, count: rows.length };
    } catch (error) { return { data: null, error: error instanceof Error ? error : new Error(String(error)), count: null }; }
  }
}

const uploadedDownloadUrls = new Map<string, string>();

export const firebaseService = {
  auth: {
    onAuthStateChange(callback: (_event: string, session: any) => void) {
      const unsubscribe = onAuthStateChanged(auth, async user => {
        try { callback(user ? "SIGNED_IN" : "SIGNED_OUT", await sessionFor(user)); }
        catch { callback("SIGNED_OUT", null); }
      });
      return { data: { subscription: { unsubscribe } } };
    },
    async getSession() { try { return { data: { session: await sessionFor(auth.currentUser) }, error: null }; } catch (error) { return { data: { session: null }, ...errorResult(error) }; } },
    async getUser() { return { data: { user: asUser(auth.currentUser) }, error: null }; },
    async signUp({ email, password, options }: any) {
      try { const credential = await createUserWithEmailAndPassword(auth, email, password); if (options?.data?.full_name) await updateProfile(credential.user, { displayName: options.data.full_name }); return { data: { user: asUser(credential.user), session: await sessionFor(credential.user) }, error: null }; } catch (error) { return { data: null, ...errorResult(error) }; }
    },
    async signInWithPassword({ email, password }: any) { try { const c = await signInWithEmailAndPassword(auth, email, password); return { data: { user: asUser(c.user), session: await sessionFor(c.user) }, error: null }; } catch (error) { return { data: null, ...errorResult(error) }; } },
    async signOut(_options?: unknown) { try { await signOut(auth); return { error: null }; } catch (error) { return errorResult(error); } },
    async resetPasswordForEmail(email: string, _options?: { redirectTo?: string }) { try { await sendPasswordResetEmail(auth, email); return { error: null }; } catch (error) { return errorResult(error); } },
    async updateUser(input: any) {
      try {
        const user = auth.currentUser;
        if (!user) throw new Error("You must be signed in.");
        if (input.password) await updatePassword(user, input.password);
        if (input.email) await verifyBeforeUpdateEmail(user, input.email);
        if (input.data?.full_name) await updateProfile(user, { displayName: input.data.full_name });
        if (input.data) await setDoc(doc(db, "user_metadata", user.uid), input.data, { merge: true });
        const session = await sessionFor(user);
        return { data: { user: session?.user }, error: null };
      } catch (error) { return { data: null, ...errorResult(error) }; }
    },
  },
  from(table: string) { return new FirestoreQuery(table); },
  storage: {
    from(bucket: string) {
      return {
        async upload(path: string, file: Blob, options?: { upsert?: boolean }) {
          try { const objectRef = ref(storage, `${bucket}/${path}`); await uploadBytes(objectRef, file, options?.upsert ? { cacheControl: "3600" } : undefined); const downloadUrl = await getDownloadURL(objectRef); uploadedDownloadUrls.set(`${bucket}/${path}`, downloadUrl); return { data: { path, fullPath: `${bucket}/${path}` }, error: null }; } catch (error) { return { data: null, ...errorResult(error) }; }
        },
        async getPublicUrl(path: string) {
          try {
            const publicUrl = await getDownloadURL(ref(storage, `${bucket}/${path}`));
            uploadedDownloadUrls.set(`${bucket}/${path}`, publicUrl);
            return { data: { publicUrl }, error: null };
          } catch (error) {
            return { data: { publicUrl: "" }, ...errorResult(error) };
          }
        },
        async remove(paths: string[]) { try { await Promise.all(paths.map(path => deleteObject(ref(storage, `${bucket}/${path}`)))); return { data: paths, error: null }; } catch (error) { return { data: null, ...errorResult(error) }; } },
      };
    },
  },
  functions: {
    async invoke(name: string, options?: { body?: unknown; method?: string }) {
      try { const callableName = ({ "pet-assistant": "petAssistant", "get-mapbox-token": "getMapboxToken", "delete-account": "deleteAccount" } as Record<string, string>)[name] ?? name; const callable = httpsCallable<unknown, any>(functions, callableName); const result = await callable(options?.body ?? {}); return { data: result.data, error: null }; } catch (error) { return { data: null, error: error instanceof Error ? error : new Error(String(error)) }; }
    },
  },
};
