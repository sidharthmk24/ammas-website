import crypto from "crypto";

const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "";
const webApiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "";
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL || "";
const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY || "";
const privateKey = rawPrivateKey.replace(/\\n/g, "\n");
const storageBucket =
  process.env.FIREBASE_STORAGE_BUCKET ||
  process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
  (projectId ? `${projectId}.firebasestorage.app` : "");

export function hasServiceAccount(): boolean {
  return Boolean(projectId && clientEmail && privateKey.includes("BEGIN PRIVATE KEY"));
}

export function isFirebaseConfigured(): boolean {
  return hasServiceAccount() || Boolean(projectId && webApiKey);
}

export function getFirebaseConfigSummary() {
  return {
    configured: isFirebaseConfigured(),
    mode: hasServiceAccount() ? "service-account" : projectId && webApiKey ? "web-api-key" : "local",
    projectId: projectId || null,
    storageBucket: storageBucket || null,
    hasClientEmail: Boolean(clientEmail),
    hasPrivateKey: Boolean(privateKey.includes("BEGIN PRIVATE KEY")),
  };
}

let cachedToken: { token: string; expiresAt: number } | null = null;

function base64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

async function getAccessToken(): Promise<string | null> {
  if (!hasServiceAccount()) return null;
  if (cachedToken && Date.now() < cachedToken.expiresAt - 60_000) {
    return cachedToken.token;
  }

  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64Url(
    JSON.stringify({
      iss: clientEmail,
      scope: "https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/devstorage.read_write",
      aud: "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now,
    })
  );

  const signingInput = `${header}.${payload}`;
  const sign = crypto.createSign("RSA-SHA256");
  sign.update(signingInput);
  const signature = base64Url(sign.sign(privateKey));
  const assertion = `${signingInput}.${signature}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Firebase OAuth2 token error (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { access_token: string; expires_in: number };
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in || 3600) * 1000,
  };
  return cachedToken.token;
}

type FirestoreValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { nullValue: null }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

function toFirestoreValue(val: unknown): FirestoreValue {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === "boolean") return { booleanValue: val };
  if (typeof val === "number") {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === "string") return { stringValue: val };
  if (Array.isArray(val)) {
    return { arrayValue: { values: val.map((item) => toFirestoreValue(item)) } };
  }
  if (typeof val === "object") {
    const fields: Record<string, FirestoreValue> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) fields[k] = toFirestoreValue(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function fromFirestoreValue(val: FirestoreValue): unknown {
  if ("stringValue" in val) return val.stringValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return val.doubleValue;
  if ("booleanValue" in val) return val.booleanValue;
  if ("nullValue" in val) return null;
  if ("arrayValue" in val) return (val.arrayValue.values || []).map(fromFirestoreValue);
  if ("mapValue" in val) {
    const obj: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val.mapValue.fields || {})) {
      obj[k] = fromFirestoreValue(v);
    }
    return obj;
  }
  return null;
}

function docToObject<T>(doc: { name?: string; fields?: Record<string, FirestoreValue> }): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(doc.fields || {})) {
    out[k] = fromFirestoreValue(v);
  }
  if (!out.id && doc.name) {
    const segments = doc.name.split("/");
    out.id = segments[segments.length - 1];
  }
  return out as T;
}

function baseDocUrl(collection: string, docId?: string) {
  const base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${collection}`;
  return docId ? `${base}/${encodeURIComponent(docId)}` : base;
}

async function firestoreFetch(url: string, init: RequestInit = {}) {
  const token = await getAccessToken();
  const headers: Record<string, string> = {
    ...(init.headers as Record<string, string> | undefined),
  };
  let finalUrl = url;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  } else if (webApiKey) {
    finalUrl += (url.includes("?") ? "&" : "?") + `key=${encodeURIComponent(webApiKey)}`;
  }
  return fetch(finalUrl, { ...init, headers, cache: "no-store" });
}

export async function fsListCollection<T>(collection: string): Promise<T[]> {
  const res = await firestoreFetch(`${baseDocUrl(collection)}?pageSize=200`);
  if (res.status === 404) return [];
  if (!res.ok) {
    throw new Error(`Firestore list ${collection} failed (${res.status}): ${await res.text()}`);
  }
  const data = (await res.json()) as { documents?: Array<{ name: string; fields?: Record<string, FirestoreValue> }> };
  return (data.documents || []).map((doc) => docToObject<T>(doc));
}

export async function fsSetDoc<T extends { id: string }>(collection: string, doc: T): Promise<T> {
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(doc as Record<string, unknown>)) {
    if (v !== undefined) fields[k] = toFirestoreValue(v);
  }
  const res = await firestoreFetch(baseDocUrl(collection, doc.id), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    throw new Error(`Firestore set ${collection}/${doc.id} failed (${res.status}): ${await res.text()}`);
  }
  const saved = (await res.json()) as { name: string; fields?: Record<string, FirestoreValue> };
  return docToObject<T>(saved);
}

export async function fsDeleteDoc(collection: string, docId: string): Promise<void> {
  const res = await firestoreFetch(baseDocUrl(collection, docId), {
    method: "DELETE",
  });
  if (!res.ok && res.status !== 404) {
    throw new Error(`Firestore delete ${collection}/${docId} failed (${res.status}): ${await res.text()}`);
  }
}

export async function fsUploadFile(fileName: string, contentType: string, buffer: Buffer): Promise<string> {
  const token = await getAccessToken();
  const objectPath = `products/${Date.now()}-${fileName.replace(/[^a-zA-Z0-9._-]/g, "_")}`;

  if (token) {
    const uploadUrl = `https://storage.googleapis.com/upload/storage/v1/b/${encodeURIComponent(storageBucket)}/o?uploadType=media&name=${encodeURIComponent(objectPath)}`;
    const res = await fetch(uploadUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": contentType || "image/jpeg",
      },
      body: new Uint8Array(buffer),
    });
    if (!res.ok) {
      throw new Error(`Firebase Storage upload failed (${res.status}): ${await res.text()}`);
    }
    return `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(storageBucket)}/o/${encodeURIComponent(objectPath)}?alt=media`;
  }

  // Firebase Storage REST upload with Web API key
  const uploadUrl = `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(storageBucket)}/o?uploadType=media&name=${encodeURIComponent(objectPath)}&key=${encodeURIComponent(webApiKey)}`;
  const res = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      "Content-Type": contentType || "image/jpeg",
    },
    body: new Uint8Array(buffer),
  });
  if (!res.ok) {
    throw new Error(`Firebase Storage upload failed (${res.status}): ${await res.text()}`);
  }
  const data = (await res.json()) as { downloadTokens?: string };
  const tokenParam = data.downloadTokens ? `&token=${encodeURIComponent(data.downloadTokens)}` : "";
  return `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(storageBucket)}/o/${encodeURIComponent(objectPath)}?alt=media${tokenParam}`;
}
