import { promises as fs } from "fs";
import path from "path";
import { cache } from "react";
import { BlobNotFoundError, BlobPreconditionFailedError, get, head, put } from "@vercel/blob";
import { createSeedStore } from "@/lib/cms-seed";
import type { CmsStore } from "@/lib/cms-types";
import { uniqueSlug } from "@/lib/slug";

const BLOB_KEY = "cms/store.json";
const BACKUP_PREFIX = "cms/backups/";
const BACKUP_DAYS = 35;
const LOCAL_PATH = path.join(process.cwd(), "data", "cms-store.json");
const TRASH_MS = 30 * 24 * 60 * 60 * 1000;
const ACTIVITY_LIMIT = 600;

/** The saved data exists but could not be read. Nothing may be written over it. */
export class StoreUnavailableError extends Error {
  constructor() {
    super("The saved data could not be read. Nothing was changed.");
    this.name = "StoreUnavailableError";
  }
}

function hasBlob() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

async function readLocal(): Promise<CmsStore | null> {
  let raw: string;
  try {
    raw = await fs.readFile(LOCAL_PATH, "utf8");
  } catch {
    return null;
  }
  return JSON.parse(raw) as CmsStore;
}

async function writeLocal(store: CmsStore) {
  await fs.mkdir(path.dirname(LOCAL_PATH), { recursive: true });
  await fs.writeFile(LOCAL_PATH, JSON.stringify(store, null, 2), "utf8");
}

async function readBlob(): Promise<CmsStore | null> {
  const result = await get(BLOB_KEY, { access: "private", useCache: false });
  if (!result) return null;
  if (result.statusCode !== 200) throw new Error(`Unexpected status ${result.statusCode}`);
  return JSON.parse(await new Response(result.stream).text()) as CmsStore;
}

async function blobVersion(): Promise<string | null> {
  try {
    return (await head(BLOB_KEY)).etag;
  } catch (error) {
    if (error instanceof BlobNotFoundError) return null;
    throw error;
  }
}

function normalizeStore(store: CmsStore): CmsStore {
  const usedSlugs = new Set<string>();
  return {
    ...store,
    team: Array.isArray(store.team) ? store.team : [],
    leads: Array.isArray(store.leads) ? store.leads : [],
    payouts: Array.isArray(store.payouts) ? store.payouts : [],
    investments: Array.isArray(store.investments) ? store.investments : [],
    outreach: Array.isArray(store.outreach) ? store.outreach : [],
    overhead: Array.isArray(store.overhead) ? store.overhead : [],
    projects: store.projects.map((project) => ({
      ...project,
      // Older entries could hold a title as the slug ("au sushi & wok"),
      // which never worked as a web address.
      slug: uniqueSlug(project.slug || project.title, usedSlugs),
      tasks: Array.isArray(project.tasks) ? project.tasks : [],
      phases: Array.isArray(project.phases) ? project.phases : [],
      receipts: Array.isArray(project.receipts) ? project.receipts : [],
      shares: Array.isArray(project.shares) ? project.shares : [],
      nextAction: project.nextAction ?? "",
      company: project.company ?? "",
      finalizedValue:
        project.finalizedValue === undefined && typeof project.dealValue === "number"
          ? project.dealValue
          : project.finalizedValue,
    })),
  };
}

/** One-time upgrade for seeded portfolio entries missing before/after proof. */
function enrichFromSeed(store: CmsStore): CmsStore {
  const bySlug = new Map(createSeedStore().projects.map((project) => [project.slug, project]));
  return {
    ...store,
    projects: store.projects.map((project) => {
      const seed = bySlug.get(project.slug);
      if (!seed?.before || project.before !== undefined) return project;
      return {
        ...project,
        before: seed.before,
        after: seed.after,
        metrics: seed.metrics,
        summary: seed.summary,
        challenge: seed.challenge,
        approach: seed.approach,
        outcome: seed.outcome,
      };
    }),
  };
}

/** Images that mark a project as not yet moved to framed screens. */
const OLD_COVERS: Record<string, string> = {
  bfrench: "/projects/bfrench-web.png",
  primexn: "/projects/primexn.png",
  prepcivic: "/projects/prepcivic1.png",
};

/**
 * One-time upgrade: entries from before device frames existed take the
 * rewritten case study and new screens. Anything saved since then is left alone.
 */
function refreshCaseStudies(store: CmsStore): CmsStore {
  const seeds = new Map(createSeedStore().projects.map((project) => [project.slug, project]));
  return {
    ...store,
    projects: store.projects.map((project) => {
      const seed = seeds.get(project.slug);
      const oldCover = OLD_COVERS[project.slug];
      if (!seed || !oldCover || project.imageInfo || !project.images.includes(oldCover)) {
        return project;
      }
      return {
        ...project,
        clientLine: seed.clientLine,
        year: seed.year,
        proofLine: seed.proofLine,
        summary: seed.summary,
        challenge: seed.challenge,
        approach: seed.approach,
        outcome: seed.outcome,
        before: "",
        after: "",
        role: seed.role,
        metrics: seed.metrics,
        tech: seed.tech,
        images: seed.images,
        imageInfo: seed.imageInfo,
        tint: seed.tint,
      };
    }),
  };
}

/** Fills in missing fields. Reading never writes; the next save stores the result. */
function prepare(raw: CmsStore | null): CmsStore {
  if (!raw) return createSeedStore();
  if (raw.version !== 1 || !Array.isArray(raw.projects)) throw new Error("Unknown data version");
  return refreshCaseStudies(enrichFromSeed(normalizeStore(raw)));
}

async function loadStore(): Promise<CmsStore> {
  try {
    return prepare(hasBlob() ? await readBlob() : await readLocal());
  } catch (error) {
    console.error("CMS store could not be read", error);
    throw new StoreUnavailableError();
  }
}

/** One read per page request, however many parts of the page ask for it. */
const loadOnce = cache(loadStore);

/**
 * Always the current data, so a change shows up on the very next page even
 * when another server handled the save. The copy is safe to change.
 */
export async function getCmsStore(): Promise<CmsStore> {
  return structuredClone(await loadOnce());
}

/** The public site can live with a short delay, and is read far more often. */
const PUBLIC_CACHE_MS = 15_000;

// On globalThis because pages and API routes are bundled separately and would
// otherwise each keep their own copy.
const shared = globalThis as typeof globalThis & {
  liminovaStore?: { at: number; store: CmsStore };
};

function remember(store: CmsStore) {
  shared.liminovaStore = { at: Date.now(), store: structuredClone(store) };
}

/** The public site stays up on the last good copy, or the built-in portfolio. */
export async function getStoreForSite(): Promise<CmsStore> {
  const known = shared.liminovaStore;
  if (known && Date.now() - known.at < PUBLIC_CACHE_MS) return structuredClone(known.store);
  const startedAt = Date.now();
  try {
    const store = await loadOnce();
    // A save that finished while this read was running is newer.
    if (!shared.liminovaStore || shared.liminovaStore.at <= startedAt) remember(store);
    return structuredClone(store);
  } catch {
    return known ? structuredClone(known.store) : createSeedStore();
  }
}

let lastBackupDay = "";

/** Keeps the first version of each day for about a month. Never blocks a save. */
async function backUpOncePerDay(store: CmsStore) {
  const day = new Date().toISOString().slice(0, 10);
  if (lastBackupDay === day) return;
  lastBackupDay = day;
  try {
    await put(`${BACKUP_PREFIX}${day}.json`, JSON.stringify(store), {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: false,
      ttlDays: BACKUP_DAYS,
    });
  } catch {
    // Already saved today by another server, or storage refused it.
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function applyChange<T>(current: CmsStore, change: (store: CmsStore) => T) {
  const store = structuredClone(current);
  const result = change(store);
  const cutoff = Date.now() - TRASH_MS;
  store.trash = (store.trash ?? []).filter((entry) => Date.parse(entry.deletedAt) > cutoff);
  store.activity = (store.activity ?? []).slice(0, ACTIVITY_LIMIT);
  store.updatedAt = new Date().toISOString();
  return { store, result };
}

let localQueue: Promise<unknown> = Promise.resolve();

async function mutateLocal<T>(change: (store: CmsStore) => T): Promise<T> {
  const job = localQueue.then(async () => {
    const { store, result } = applyChange(await loadStore(), change);
    if (result === null) return result;
    await writeLocal(store);
    remember(store);
    return result;
  });
  localQueue = job.catch(() => undefined);
  return job;
}

const ATTEMPTS = 6;

/**
 * The only way to change saved data. Reads the current version, applies the
 * change, and saves only if nobody saved in between; otherwise it starts over
 * on the newer version. `change` may run more than once, so it must only touch
 * the store it is given. Returning null means "not found, save nothing".
 */
export async function mutate<T>(change: (store: CmsStore) => T): Promise<T> {
  if (!hasBlob()) return mutateLocal(change);

  let skipVersionCheck = false;
  for (let attempt = 1; ; attempt += 1) {
    let version: string | null;
    let current: CmsStore;
    try {
      // Version first: if someone saves between these two reads, the write
      // below is refused and the loop starts over.
      version = await blobVersion();
      current = await loadStore();
    } catch (error) {
      if (attempt < 3) {
        await wait(150 * attempt);
        continue;
      }
      console.error("Save stopped: the current data could not be read", error);
      throw new StoreUnavailableError();
    }

    const { store, result } = applyChange(current, change);
    if (result === null) return result;
    await backUpOncePerDay(current);

    try {
      await put(BLOB_KEY, JSON.stringify(store), {
        access: "private",
        contentType: "application/json",
        addRandomSuffix: false,
        allowOverwrite: version !== null,
        ...(version && !skipVersionCheck ? { ifMatch: version } : {}),
      });
      remember(store);
      return result;
    } catch (error) {
      const conflict = error instanceof BlobPreconditionFailedError || version === null;
      if (!conflict || attempt >= ATTEMPTS) {
        console.error(`Save failed on attempt ${attempt}`, error);
        throw error;
      }
      // Refused although nobody saved in between: storage is not accepting its
      // own version label. Saving without the check beats losing the change.
      if (version && (await blobVersion().catch(() => null)) === version) {
        console.error("Storage refused an unchanged version; saving without the check");
        skipVersionCheck = true;
        continue;
      }
      await wait(60 * attempt + Math.random() * 120);
    }
  }
}
