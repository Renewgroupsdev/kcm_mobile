import React from 'react';
import { useTranslation } from 'react-i18next';
import { Badge, Button } from '@/components/atoms';
import { Card, EmptyState, ErrorState, ListItem, LoadingState, SwipeToDelete } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { useAppNavigation } from '@/core/navigation';
import { formatDateTime } from '@/core/utils/date';
import { IconName } from '@/components/atoms/Icon';
import { useNotificationsViewModel } from '../viewmodels/useNotificationsViewModel';

export function NotificationsScreen() {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const vm = useNotificationsViewModel();
  return (
    <ScreenContainer
      title={t('nav.notifications')} onBack={nav.canGoBack() ? nav.goBack : undefined} refreshing={vm.refreshing} onRefresh={vm.refetch}
      headerRight={vm.unread > 0 ? <Button title={t('notif.markAllRead')} size="md" variant="ghost" onPress={vm.markAllRead} /> : undefined}>
      {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : vm.items.length === 0 ? <EmptyState icon="bell-outline" title={t('common.noNotifications')} /> : (
        <Card flush>
          {vm.items.map(n => (
            <SwipeToDelete key={n.id} onDelete={() => vm.remove(n.id)} label={t('notif.swipeHint')}>
              <ListItem title={t(n.titleKey, n.bodyParams)} subtitle={formatDateTime(n.createdAt)} leftIcon={(n.read ? n.icon : 'bell-ring') as IconName} chevron right={n.read ? undefined : <Badge label="•" tone="danger" />} onPress={() => vm.open(n)} />
            </SwipeToDelete>
          ))}
        </Card>
      )}
    </ScreenContainer>
  );
}
