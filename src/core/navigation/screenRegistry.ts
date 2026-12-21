import React from 'react';
import { z } from 'zod';
import { hasPermission, PermissionMode } from '@/core/permissions/usePermission';
import { User } from '@/domain/models';

export type ScreenModule = 'common' | 'accounts' | 'inventory' | 'tracking' | 'auth';

/** One screen, registered once. Navigation (tabs, menu, deep links) refers to it by `id` only. */
export interface ScreenDef {
  /** 'accounts.worklog.list' */
  id: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: React.ComponentType<any>;
  titleKey: string;
  icon?: string;
  permissions?: string[];
  permissionMode?: PermissionMode;
  presentation?: 'card' | 'modal' | 'fullScreenModal';
  headerShown?: boolean;
  /** Optional params schema, used to validate deep-link params. */
  params?: z.ZodType;
  module: ScreenModule;
}

class ScreenRegistry {
  private screens = new Map<string, ScreenDef>();

  /** Registers (or replaces) a screen. Module prompts replace placeholders by re-registering the same id. */
  register(def: ScreenDef): void {
    this.screens.set(def.id, def);
  }

  registerMany(defs: ScreenDef[]): void {
    defs.forEach(d => this.register(d));
  }

  get(id: string): ScreenDef | undefined {
    return this.screens.get(id);
  }

  has(id: string): boolean {
    return this.screens.has(id);
  }

  all(): ScreenDef[] {
    return Array.from(this.screens.values());
  }

  /** True when `user` may open the screen. */
  isAllowed(id: string, user: Pick<User, 'permissions'> | null): boolean {
    const def = this.screens.get(id);
    return !!def && hasPermission(user, def.permissions, def.permissionMode ?? 'any');
  }

  /** Screens the given permission list may open. */
  listAllowed(permissions: string[]): ScreenDef[] {
    return this.all().filter(d => hasPermission({ permissions }, d.permissions, d.permissionMode ?? 'any'));
  }

  clear(): void {
    this.screens.clear();
  }
}

export const registry = new ScreenRegistry();
