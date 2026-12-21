import { logger } from '@/core/utils/logger';
import { NavigationItem, User } from '@/domain/models';
import { hasPermission } from '@/core/permissions/usePermission';
import { SCREEN } from './screenIds';
import { registry } from './screenRegistry';

export interface NavTab { id: string; screenId: string; labelKey: string; icon: string; badgeSource?: string }
export interface MenuItem { id: string; screenId: string; labelKey: string; icon: string; badgeSource?: string }
export interface MenuSection { sectionKey: string; items: MenuItem[] }
export interface NavConfig { tabs: NavTab[]; menu: MenuSection[]; quickActions: MenuItem[] }

/** Max tabs besides "More". */
export const MAX_TABS = 4;

/**
 * Builds tabs / More menu / quick actions from the server navigation items.
 * Drops items whose screen is not registered or not allowed for `user` (logged as a warning).
 * Pure: no React, easy to test.
 */
export function buildNavigation(items: NavigationItem[], user: Pick<User, 'permissions'> | null): NavConfig {
  const usable = (n: NavigationItem): boolean => {
    const def = registry.get(n.screenId);
    if (!def) {
      logger.warn('navigation: screen not registered', n.screenId);
      return false;
    }
    if (!hasPermission(user, def.permissions, def.permissionMode ?? 'any')) {
      logger.warn('navigation: screen not allowed', n.screenId);
      return false;
    }
    return true;
  };
  const sorted = [...items].sort((a, b) => a.order - b.order);
  const toItem = (n: NavigationItem): MenuItem => ({ id: n.id, screenId: n.screenId, labelKey: n.labelKey, icon: n.icon, badgeSource: n.badgeSource });

  const tabs = sorted
    .filter(n => n.placement === 'TAB' && usable(n))
    .slice(0, MAX_TABS)
    .map<NavTab>(n => ({ id: n.id, screenId: n.screenId, labelKey: n.labelKey, icon: n.icon, badgeSource: n.badgeSource }));
  if (!tabs.some(t => t.screenId === SCREEN.home)) {
    tabs.unshift({ id: 'tab-home', screenId: SCREEN.home, labelKey: 'nav.home', icon: 'view-dashboard' });
    tabs.splice(MAX_TABS);
  }
  const inTabs = new Set(tabs.map(t => t.screenId));

  const sections = new Map<string, MenuItem[]>();
  const seen = new Set<string>();
  sorted.filter(n => n.placement === 'MENU' && !inTabs.has(n.screenId) && usable(n)).forEach(n => {
    if (seen.has(n.screenId)) {
      return;
    }
    seen.add(n.screenId);
    const key = n.sectionKey ?? 'nav.section.more';
    sections.set(key, [...(sections.get(key) ?? []), toItem(n)]);
  });

  return {
    tabs,
    menu: Array.from(sections, ([sectionKey, list]) => ({ sectionKey, items: list })),
    quickActions: sorted.filter(n => n.placement === 'QUICK' && usable(n)).map(toItem),
  };
}
