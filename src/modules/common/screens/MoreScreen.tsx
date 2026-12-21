import React from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/atoms';
import { Card, ListItem, SectionHeader } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { ENV } from '@/config/env';
import { navigateTo, SCREEN, useBadges, useNavConfig } from '@/core/navigation';
import { usePermission } from '@/core/permissions/usePermission';

/** "More" tab: dynamic menu sections from the navigation config + fixed Profile / Notifications / Dev menu. */
export function MoreScreen() {
  const { t } = useTranslation();
  const { menu } = useNavConfig();
  const badges = useBadges();
  const devAllowed = usePermission('dev.menu') && ENV.APP_ENV !== 'production';
  return (
    <ScreenContainer title={t('nav.more')}>
      {menu.map(sec => (
        <React.Fragment key={sec.sectionKey}>
          <SectionHeader title={t(sec.sectionKey)} />
          <Card flush>
            {sec.items.map(i => {
              const n = i.badgeSource ? badges[i.badgeSource as keyof typeof badges] : 0;
              return <ListItem key={i.id} title={t(i.labelKey)} leftIcon={i.icon as never} chevron right={n > 0 ? <Badge label={n} tone="danger" /> : undefined} onPress={() => navigateTo(i.screenId)} />;
            })}
          </Card>
        </React.Fragment>
      ))}
      <SectionHeader title={t('nav.section.app')} />
      <Card flush>
        <ListItem title={t('nav.notifications')} leftIcon="bell-outline" chevron right={badges.unreadNotifications > 0 ? <Badge label={badges.unreadNotifications} tone="danger" /> : undefined} onPress={() => navigateTo(SCREEN.notifications)} />
        <ListItem title={t('profile.title')} leftIcon="account-circle-outline" chevron onPress={() => navigateTo(SCREEN.profile)} />
        {devAllowed ? <ListItem title={t('dev.title')} leftIcon="wrench" chevron onPress={() => navigateTo(SCREEN.devMenu)} /> : null}
      </Card>
    </ScreenContainer>
  );
}
