import React from 'react';
import { useTranslation } from 'react-i18next';
import { AppText, Spacer } from '@/components/atoms';
import { Card, ListItem } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { logout, useSessionStore } from '@/core/session';
import { Button } from '@/components/atoms';

/** Shown only when the user has more than one role. Role only changes dashboard order; permissions are the union. */
export function RolePickerScreen() {
  const { t } = useTranslation();
  const user = useSessionStore(s => s.user);
  const setActiveRole = useSessionStore(s => s.setActiveRole);
  return (
    <ScreenContainer title={t('auth.pickRole')}>
      <AppText color="textSecondary">{t('auth.pickRoleHint')}</AppText>
      <Spacer />
      <Card flush>
        {user?.roles.map(r => <ListItem key={r} title={t(`role.${r}`)} leftIcon="account-badge" chevron onPress={() => setActiveRole(r)} />)}
      </Card>
      <Spacer />
      <Button title={t('profile.logout')} variant="ghost" onPress={logout} />
    </ScreenContainer>
  );
}
