import React from 'react';
import { useTranslation } from 'react-i18next';
import { useConnectivity } from '@/core/network';
import { OfflineBanner } from './OfflineBanner';

/** Shows the offline notice with the number of changes waiting to sync. Also drives outbox flushing. */
export function ConnectivityBanner() {
  const { online, pending } = useConnectivity();
  const { t } = useTranslation();
  return <OfflineBanner visible={!online || pending > 0} message={online ? t('dev.pending', { count: pending }) : pending ? `${t('state.offline')} (${t('dev.pending', { count: pending })})` : undefined} />;
}
