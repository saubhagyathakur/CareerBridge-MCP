import fs from 'node:fs';
import path from 'node:path';
import { MongoClient, type Db } from 'mongodb';
import { SEED_INTERNSHIPS } from './catalog.ts';
import type {
  GuidanceMessage,
  InternshipListing,
  ResumeDocument,
  SkillAnalysisRecord,
  TrackedInternship,
  UserRecord,
} from './types.ts';

interface LocalDatabaseSnapshot {
  users: UserRecord[];
  resumes: ResumeDocument[];
  skillAnalyses: SkillAnalysisRecord[];
  internships: InternshipListing[];
  trackedInternships: TrackedInternship[];
  guidanceMessages: GuidanceMessage[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'careerbridge.json');

let mongoClient: MongoClient | null = null;
let mongoDb: Db | null = null;
let storageMode: 'mongodb' | 'embedded' = 'embedded';

const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Strips any MongoDB operator keys (`$...`) or prototype-polluting keys
 * from untrusted objects before querying or persisting.
 */
export function sanitizeInputObject<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeInputObject(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (key.startsWith('$') || BLOCKED_KEYS.has(key)) {
        continue;
      }
      clean[key] = sanitizeInputObject(val);
    }
    return clean as T;
  }
  return value;
}

function createEmptySnapshot(): LocalDatabaseSnapshot {
  return {
    users: [],
    resumes: [],
    skillAnalyses: [],
    internships: [...SEED_INTERNSHIPS],
    trackedInternships: [],
    guidanceMessages: [],
  };
}

function ensureLocalSnapshot(): LocalDatabaseSnapshot {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    const initial = createEmptySnapshot();
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalDatabaseSnapshot>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      resumes: Array.isArray(parsed.resumes) ? parsed.resumes : [],
      skillAnalyses: Array.isArray(parsed.skillAnalyses) ? parsed.skillAnalyses : [],
      internships:
        Array.isArray(parsed.internships) && parsed.internships.length > 0
          ? parsed.internships
          : [...SEED_INTERNSHIPS],
      trackedInternships: Array.isArray(parsed.trackedInternships) ? parsed.trackedInternships : [],
      guidanceMessages: Array.isArray(parsed.guidanceMessages) ? parsed.guidanceMessages : [],
    };
  } catch {
    const fallback = createEmptySnapshot();
    fs.writeFileSync(DATA_FILE, JSON.stringify(fallback, null, 2), 'utf8');
    return fallback;
  }
}

function writeLocalSnapshot(snapshot: LocalDatabaseSnapshot): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tempPath = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(snapshot, null, 2), 'utf8');
  fs.renameSync(tempPath, DATA_FILE);
}

export async function initDatabase(): Promise<'mongodb' | 'embedded'> {
  const uri = process.env.MONGODB_URI?.trim();
  if (uri) {
    try {
      const client = new MongoClient(uri, { serverSelectionTimeoutMS: 3500 });
      await client.connect();
      const db = client.db('careerbridge_mcp');
      await db.command({ ping: 1 });
      mongoClient = client;
      mongoDb = db;
      storageMode = 'mongodb';

      const count = await db.collection('internships').countDocuments();
      if (count === 0) {
        await db.collection<InternshipListing>('internships').insertMany(SEED_INTERNSHIPS);
      }
      return storageMode;
    } catch (err) {
      console.warn(
        '[db] MONGODB_URI configured but unavailable; using embedded document store:',
        err instanceof Error ? err.message : String(err),
      );
    }
  }

  ensureLocalSnapshot();
  storageMode = 'embedded';
  return storageMode;
}

export function getStorageMode(): 'mongodb' | 'embedded' {
  return storageMode;
}

type CollectionName = keyof LocalDatabaseSnapshot;

export async function findMany<K extends CollectionName>(
  collection: K,
  filter: Partial<LocalDatabaseSnapshot[K][number]> = {},
): Promise<LocalDatabaseSnapshot[K]> {
  const cleanFilter = sanitizeInputObject(filter) as Record<string, unknown>;

  if (mongoDb) {
    const docs = await mongoDb
      .collection(collection)
      .find(cleanFilter, { projection: { _id: 0 } })
      .toArray();
    return docs as unknown as LocalDatabaseSnapshot[K];
  }

  const snap = ensureLocalSnapshot();
  const rows = snap[collection] as unknown as Array<Record<string, unknown>>;
  const filtered = rows.filter((row) =>
    Object.entries(cleanFilter).every(([k, v]) => row[k] === v),
  );
  return filtered as unknown as LocalDatabaseSnapshot[K];
}

export async function findOne<K extends CollectionName>(
  collection: K,
  filter: Partial<LocalDatabaseSnapshot[K][number]>,
): Promise<LocalDatabaseSnapshot[K][number] | null> {
  const cleanFilter = sanitizeInputObject(filter) as Record<string, unknown>;

  if (mongoDb) {
    const doc = await mongoDb
      .collection(collection)
      .findOne(cleanFilter, { projection: { _id: 0 } });
    return (doc as unknown as LocalDatabaseSnapshot[K][number]) ?? null;
  }

  const snap = ensureLocalSnapshot();
  const rows = snap[collection] as unknown as Array<Record<string, unknown>>;
  const match = rows.find((row) =>
    Object.entries(cleanFilter).every(([k, v]) => row[k] === v),
  );
  return (match as unknown as LocalDatabaseSnapshot[K][number]) ?? null;
}

export async function insertOne<K extends CollectionName>(
  collection: K,
  doc: LocalDatabaseSnapshot[K][number],
): Promise<LocalDatabaseSnapshot[K][number]> {
  const cleanDoc = sanitizeInputObject(doc);

  if (mongoDb) {
    await mongoDb
      .collection(collection)
      .insertOne({ ...(cleanDoc as unknown as Record<string, unknown>) });
    return cleanDoc;
  }

  const snap = ensureLocalSnapshot();
  (snap[collection] as unknown as Array<unknown>).push(cleanDoc);
  writeLocalSnapshot(snap);
  return cleanDoc;
}

export async function upsertOne<K extends CollectionName>(
  collection: K,
  filter: Partial<LocalDatabaseSnapshot[K][number]>,
  doc: LocalDatabaseSnapshot[K][number],
): Promise<LocalDatabaseSnapshot[K][number]> {
  const cleanFilter = sanitizeInputObject(filter) as Record<string, unknown>;
  const cleanDoc = sanitizeInputObject(doc);

  if (mongoDb) {
    await mongoDb
      .collection(collection)
      .updateOne(
        cleanFilter,
        { $set: cleanDoc as unknown as Record<string, unknown> },
        { upsert: true },
      );
    return cleanDoc;
  }

  const snap = ensureLocalSnapshot();
  const rows = snap[collection] as unknown as Array<Record<string, unknown>>;
  const idx = rows.findIndex((row) =>
    Object.entries(cleanFilter).every(([k, v]) => row[k] === v),
  );
  if (idx >= 0) {
    rows[idx] = cleanDoc as unknown as Record<string, unknown>;
  } else {
    rows.push(cleanDoc as unknown as Record<string, unknown>);
  }
  writeLocalSnapshot(snap);
  return cleanDoc;
}

export async function deleteOne<K extends CollectionName>(
  collection: K,
  filter: Partial<LocalDatabaseSnapshot[K][number]>,
): Promise<boolean> {
  const cleanFilter = sanitizeInputObject(filter) as Record<string, unknown>;

  if (mongoDb) {
    const res = await mongoDb.collection(collection).deleteOne(cleanFilter);
    return res.deletedCount > 0;
  }

  const snap = ensureLocalSnapshot();
  const rows = snap[collection] as unknown as Array<Record<string, unknown>>;
  const idx = rows.findIndex((row) =>
    Object.entries(cleanFilter).every(([k, v]) => row[k] === v),
  );
  if (idx < 0) return false;
  rows.splice(idx, 1);
  writeLocalSnapshot(snap);
  return true;
}

export async function closeDatabase(): Promise<void> {
  if (mongoClient) {
    await mongoClient.close();
  }
}
