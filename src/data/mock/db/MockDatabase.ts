import { getItem, removeItem, setItem } from '@/core/storage/storage';
import { formatDocNumber } from '@/core/utils/id';
import { logger } from '@/core/utils/logger';
import { Collection } from './Collection';
import { CollectionMap, CollectionName, COLLECTION_NAMES, IMMUTABLE } from './collections';

/** Bump when seed data or collection shapes change. A new version re-seeds. */
export const SCHEMA_VERSION = 24; // 4: A5 expense status + config
const NS = 'kcm.mockdb.v1.';
const META_KEY = `${NS}__meta`;
const WRITE_DEBOUNCE_MS = 500;

interface Meta { schemaVersion: number; sequences: Record<string, number>; seededOn?: string }
export type SeedFn = (db: MockDatabase) => void | Promise<void>;
export type MigrationFn = (db: MockDatabase, from: number, to: number) => void | Promise<void>;

/**
 * Local "server database": in-memory Maps persisted to AsyncStorage per collection
 * (debounced 500 ms), versioned, seedable and resettable.
 */
export class MockDatabase {
  private cols = new Map<CollectionName, Collection<{ id: string }>>();
  private dirty = new Set<CollectionName>();
  private timer: ReturnType<typeof setTimeout> | null = null;
  private meta: Meta = { schemaVersion: SCHEMA_VERSION, sequences: {} };
  private ready = false;
  private seedFn?: SeedFn;
  private migrateFn?: MigrationFn;

  constructor() {
    COLLECTION_NAMES.forEach(n => this.cols.set(n, new Collection(n, IMMUTABLE.includes(n), () => this.markDirty(n))));
  }

  /** Typed collection accessor. */
  collection<K extends CollectionName>(name: K): Collection<CollectionMap[K]> {
    return this.cols.get(name) as unknown as Collection<CollectionMap[K]>;
  }

  get isReady(): boolean {
    return this.ready;
  }

  /**
   * Loads persisted data. Seeds on first launch or schema-version change
   * (after running the migration hook for the old version, if any).
   */
  async init(seed: SeedFn, migrate?: MigrationFn): Promise<void> {
    this.seedFn = seed;
    this.migrateFn = migrate;
    const meta = await getItem<Meta>(META_KEY);
    if (meta && meta.schemaVersion === SCHEMA_VERSION) {
      this.meta = meta;
      await Promise.all(
        COLLECTION_NAMES.map(async n => {
          const items = await getItem<{ id: string }[]>(NS + n);
          this.cols.get(n)?.load(items ?? []);
        }),
      );
      this.ready = true;
      return;
    }
    if (meta && migrate) {
      logger.info('mockdb migrate', meta.schemaVersion, '->', SCHEMA_VERSION);
      await migrate(this, meta.schemaVersion, SCHEMA_VERSION);
    }
    await this.reseed();
  }

  /** Wipes all collections and runs the seed. */
  async reseed(): Promise<void> {
    this.cols.forEach(c => c.clear());
    this.meta = { schemaVersion: SCHEMA_VERSION, sequences: {}, seededOn: new Date().toISOString() };
    await this.seedFn?.(this);
    this.ready = true;
    await this.flush(true);
  }

  /** Dev menu: delete everything persisted and re-seed. */
  async resetDatabase(): Promise<void> {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    await Promise.all([...COLLECTION_NAMES.map(n => removeItem(NS + n)), removeItem(META_KEY)]);
    await this.reseed();
  }

  /** Whole database as JSON (dev menu "Export"). */
  exportDatabase(): string {
    const out: Record<string, unknown> = { __meta: this.meta };
    COLLECTION_NAMES.forEach(n => {
      out[n] = this.cols.get(n)?.all();
    });
    return JSON.stringify(out, null, 2);
  }

  /** Next document number for a prefix+year, e.g. nextNumber('FR', 2026) -> "FR/2026/0043". */
  nextNumber(prefix: string, year: number): string {
    const key = `${prefix}/${year}`;
    const seq = (this.meta.sequences[key] ?? 0) + 1;
    this.meta.sequences[key] = seq;
    this.markDirty(null);
    return formatDocNumber(prefix, year, seq);
  }

  /** Seed helper: set the last used number so the next one continues from it. */
  setSequence(prefix: string, year: number, last: number): void {
    this.meta.sequences[`${prefix}/${year}`] = last;
  }

  /** Writes pending changes now (all collections when `all`). */
  async flush(all = false): Promise<void> {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    const names = all ? COLLECTION_NAMES : Array.from(this.dirty);
    this.dirty.clear();
    await Promise.all([...names.map(n => setItem(NS + n, this.cols.get(n)?.all() ?? [])), setItem(META_KEY, this.meta)]);
  }

  /** Re-run seed on version change handled in init(); exposed for tests. */
  get migration(): MigrationFn | undefined {
    return this.migrateFn;
  }

  private markDirty(name: CollectionName | null): void {
    if (name) {
      this.dirty.add(name);
    }
    if (this.timer) {
      return;
    }
    this.timer = setTimeout(() => {
      this.timer = null;
      this.flush().catch(e => logger.error('mockdb flush failed', e));
    }, WRITE_DEBOUNCE_MS);
  }
}

/** App-wide singleton. */
export const mockDb = new MockDatabase();
