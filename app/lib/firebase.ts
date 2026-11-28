import crypto from "crypto";

const projectId = process.env.FIREBASE_PROJECT_ID || "";
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL || "";
const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY || "";
const privateKey = rawPrivateKey.replace(/\\n/g, "\n");
const storageBucket =
  process.env.FIREBASE_STORAGE_BUCKET ||
  (projectId ? `${projectId}.firebasestorage.app` : "");

export function isFirebaseConfigured(): boolean {
  return (
    projectId.trim().length > 0 &&
    !projectId.includes("your-project") &&
    clientEmail.trim().length > 0 &&
    !clientEmail.includes("your-client-email") &&
    privateKey.includes("BEGIN PRIVATE KEY")
  );
}

export function getFirebaseConfigSummary() {
  return {
    configured: isFirebaseConfigured(),
    projectId: projectId || null,
    storageBucket: storageBucket || null,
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

export async function getFirebaseAccessToken(): Promise<string> {
  if (!isFirebaseConfigured()) {
    throw new Error("Firebase is not configured");
  }
  const now = Math.floor(Date.now() / 1000);
  if (cachedToken && cachedToken.expiresAt - 60 > now) {
    return cachedToken.token;
  }

  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claimSet = base64Url(
    JSON.stringify({
      iss: clientEmail,
      scope:
        "https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/devstorage.read_write",
      aud: "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now,
    })
  );

  const signInput = `${header}.${claimSet}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(signInput);
  const signature = base64Url(signer.sign(privateKey));
  const assertion = `${signInput}.${signature}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Firebase OAuth error: ${res.status} ${text}`);
  }

  const data = (await res.json()) as { access_token: string; expires_in: number };
  cachedToken = {
    token: data.access_token,
    expiresAt: now + (data.expires_in || 3600),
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
  if (typeof val === "string") return { stringValue: val };
  if (typeof val === "boolean") return { booleanValue: val };
  if (typeof val === "number") {
    if (Number.isInteger(val)) return { integerValue: String(val) };
    return { doubleValue: val };
  }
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
  if ("booleanValue" in val) return val.booleanValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return val.doubleValue;
  if ("nullValue" in val) return null;
  if ("arrayValue" in val) {
    return (val.arrayValue.values || []).map((v) => fromFirestoreValue(v));
  }
  if ("mapValue" in val) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val.mapValue.fields || {})) {
      out[k] = fromFirestoreValue(v);
    }
    return out;
  }
  return null;
}

function firestoreDocToObject<T>(doc: { name: string; fields?: Record<string, FirestoreValue> }): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(doc.fields || {})) {
    out[k] = fromFirestoreValue(v);
  }
  if (!out.id && doc.name) {
    out.id = doc.name.split("/").pop();
  }
  return out as T;
}

function baseUrl(collection: string, docId?: string) {
  const root = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${collection}`;
  return docId ? `${root}/${encodeURIComponent(docId)}` : root;
}

export async function fsList<T>(collection: string): Promise<T[]> {
  const token = await getFirebaseAccessToken();
  const res = await fetch(`${baseUrl(collection)}?pageSize=500`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Firestore list ${collection} failed: ${res.status} ${err}`);
  }
  const json = (await res.json()) as {
    documents?: { name: string; fields?: Record<string, FirestoreValue> }[];
  };
  return (json.documents || []).map((doc) => firestoreDocToObject<T>(doc));
}

export async function fsSet(collection: string, docId: string, data: Record<string, unknown>): Promise<void> {
  const token = await getFirebaseAccessToken();
  const fields: Record<string, FirestoreValue> = {};
  for (const [k, v] of Object.entries(data)) {
    if (v !== undefined) fields[k] = toFirestoreValue(v);
  }
  const res = await fetch(baseUrl(collection, docId), {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Firestore set ${collection}/${docId} failed: ${res.status} ${err}`);
  }
}

export async function fsDelete(collection: string, docId: string): Promise<void> {
  const token = await getFirebaseAccessToken();
  const res = await fetch(baseUrl(collection, docId), {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok && res.status !== 404) {
    const err = await res.text();
    throw new Error(`Firestore delete ${collection}/${docId} failed: ${res.status} ${err}`);
  }
}

export async function fsUploadFile(
  fileName: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  const token = await getFirebaseAccessToken();
  if (!storageBucket) {
    throw new Error("FIREBASE_STORAGE_BUCKET is not configured");
  }
  const objectName = `products/${Date.now()}-${fileName.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  const downloadToken = crypto.randomUUID();
  const url = `https://storage.googleapis.com/upload/storage/v1/b/${encodeURIComponent(
    storageBucket
  )}/o?uploadType=media&name=${encodeURIComponent(objectName)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": contentType,
    },
    body: new Uint8Array(buffer),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Firebase Storage upload failed: ${res.status} ${err}`);
  }

  // Patch metadata with firebaseStorageDownloadTokens for public URL access
  await fetch(
    `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(
      storageBucket
    )}/o/${encodeURIComponent(objectName)}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        metadata: { firebaseStorageDownloadTokens: downloadToken },
      }),
    }
  );

  return `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(
    storageBucket
  )}/o/${encodeURIComponent(objectName)}?alt=media&token=${downloadToken}`;
}

// ============================================================================
// Shared CMS Types
// ============================================================================
export type DbOrder = {
  id: string;
  placed_at: string;
  customer_name: string;
  phone: string;
  email: string;
  address: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
  delivery_slot: string;
  payment_method: string;
  tracking_step: number;
  tracking_status: string;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  coupon_code?: string;
  items: { productId: string; productName?: string; packSize: string; quantity: number; price?: number }[];
  notifications: { sms: boolean; email: boolean; whatsapp: boolean };
  created_at?: string;
  updated_at?: string;
};

export type DbProduct = {
  id: string;
  name: string;
  short_name?: string;
  slug?: string;
  category: string;
  tagline?: string;
  description: string;
  price: number;
  pack_sizes: { label: string; grams?: number; price: number }[];
  in_stock: boolean;
  image: string;
  secondary_image?: string;
  origin?: string;
  ingredients?: string;
  amma_tip?: string;
  pairs_with?: string[];
  rating?: number;
  reviews_count?: number;
  badge?: string;
  created_at?: string;
  updated_at?: string;
};

export type DbLead = {
  id: string;
  name: string;
  phone: string;
  email: string;
  source: string;
  message: string;
  status: "New" | "Contacted" | "Converted" | "Archived";
  notes?: string;
  created_at: string;
};

export type DbTestimonial = {
  id: string;
  author_name: string;
  rating: number;
  note: string;
  photo_name?: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
};

export type DbCoupon = {
  id: string;
  code: string;
  type: "percent" | "flat";
  value: number;
  min_order: number;
  active: boolean;
  usage_count: number;
  description?: string;
  created_at: string;
};

export type DbAuditLog = {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details: Record<string, unknown>;
  created_at: string;
};

export type DbUser = {
  id: string;
  name: string;
  phone: string;
  email: string;
  city?: string;
  state?: string;
  pincode?: string;
  orders_count: number;
  created_at: string;
};
