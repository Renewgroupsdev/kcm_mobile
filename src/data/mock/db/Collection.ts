import { Paged } from '@/domain/models';
import { uuid } from '@/core/utils/id';

export class ImmutableCollectionError extends Error {
  constructor(name: string) {
    super(`Collection "${name}" is immutable: update/remove not allowed`);
    this.name = 'ImmutableCollectionError';
  }
}

export interface ListOptions<T> {
  filter?: (item: T) => boolean;
  sort?: (a: T, b: T) => number;
  page?: number;
  pageSize?: number;
}

/** In-memory collection with change notification (used for debounced persistence). */
export class Collection<T extends { id: string }> {
  private map = new Map<string, T>();

  constructor(
    readonly name: string,
    private readonly immutable: boolean,
    private readonly onChange: () => void,
  ) {}

  /** Replaces all items without triggering persistence (used when loading). */
  load(items: T[]): void {
    this.map = new Map(items.map(i => [i.id, i]));
  }

  /** All items, insertion order. */
  all(): T[] {
    return Array.from(this.map.values());
  }

  /** Filter + sort + optional paging. Without `page`, returns everything as page 1. */
  list(opts: ListOptions<T> = {}): Paged<T> {
    let items = this.all();
    if (opts.filter) {
      items = items.filter(opts.filter);
    }
    if (opts.sort) {
      items = [...items].sort(opts.sort);
    }
    const total = items.length;
    const page = opts.page ?? 1;
    const pageSize = opts.pageSize ?? (total || 1);
    return { items: items.slice((page - 1) * pageSize, page * pageSize), page, pageSize, total };
  }

  get(id: string): T | undefined {
    return this.map.get(id);
  }

  where(predicate: (item: T) => boolean): T[] {
    return this.all().filter(predicate);
  }

  count(predicate?: (item: T) => boolean): number {
    return predicate ? this.where(predicate).length : this.map.size;
  }

  /** Inserts an item. An id is generated when missing. */
  insert(item: Omit<T, 'id'> & { id?: string }): T {
    const full = { ...item, id: item.id ?? uuid() } as T;
    if (this.map.has(full.id)) {
      throw new Error(`Duplicate id "${full.id}" in ${this.name}`);
    }
    this.map.set(full.id, full);
    this.onChange();
    return full;
  }

  insertMany(items: (Omit<T, 'id'> & { id?: string })[]): void {
    items.forEach(i => {
      const full = { ...i, id: i.id ?? uuid() } as T;
      this.map.set(full.id, full);
    });
    this.onChange();
  }

  /** @throws ImmutableCollectionError on immutable collections. */
  update(id: string, patch: Partial<T>): T {
    if (this.immutable) {
      throw new ImmutableCollectionError(this.name);
    }
    const cur = this.map.get(id);
    if (!cur) {
      throw new Error(`Not found: ${this.name}/${id}`);
    }
    const next = { ...cur, ...patch, id } as T;
    this.map.set(id, next);
    this.onChange();
    return next;
  }

  /** @throws ImmutableCollectionError on immutable collections. */
  remove(id: string): boolean {
    if (this.immutable) {
      throw new ImmutableCollectionError(this.name);
    }
    const ok = this.map.delete(id);
    if (ok) {
      this.onChange();
    }
    return ok;
  }

  clear(): void {
    this.map.clear();
  }
}
