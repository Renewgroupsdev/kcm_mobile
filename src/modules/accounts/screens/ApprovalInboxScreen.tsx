import React from 'react';
import { FlatList } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText } from '@/components/atoms';
import { ApprovalCard } from '@/components/approval';
import { EmptyState, ErrorState, FilterBar, LoadingState, TabBarTop } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { makeStyles } from '@/core/theme';
import { formatDate } from '@/core/utils/date';
import { ApprovalKind } from '@/domain/models/views';
import { IconName } from '@/components/atoms/Icon';
import { useApprovalInboxViewModel } from '../viewmodels/useApprovalInboxViewModel';

const ICON: Record<ApprovalKind, IconName> = { FUND: 'cash-multiple', MACHINERY: 'excavator', PURCHASE: 'cart-outline', TRANSFER: 'swap-horizontal' };

const useStyles = makeStyles(t => ({ list: { padding: t.spacing.lg }, gap: { height: t.spacing.sm } }));

/** accounts.approvals - one inbox for every approval type (fund request, machinery, ...). */
export function ApprovalInboxScreen({ only, title }: { only?: ApprovalKind[]; title?: string } = {}) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useApprovalInboxViewModel(only);
  return (
    <ScreenContainer title={title ?? t('nav.approvals')} scroll={false}>
      {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : (
        <FlatList
          data={vm.items} keyExtractor={i => `${i.kind}-${i.id}`} contentContainerStyle={s.list} refreshing={vm.refreshing} onRefresh={vm.refetch}
          ListHeaderComponent={(
            <>
              <TabBarTop activeKey={vm.segment} onChange={k => vm.setSegment(k as typeof vm.segment)} tabs={vm.segments.map(k => ({ key: k, label: t(`approval.seg.${k}`) }))} />
              {vm.showTypeChips ? (
                <FilterBar value={vm.type ?? 'ALL'} onChange={v => vm.setType(v === 'ALL' ? undefined : (v as ApprovalKind))}
                  options={[{ value: 'ALL', label: t('approval.type.ALL') }, ...vm.types.map(k => ({ value: k, label: t(`approval.type.${k}`) }))]} />
              ) : null}
            </>
          )}
          ListEmptyComponent={<EmptyState icon="check-decagram" title={t('approval.empty')} />}
          renderItem={({ item: i }) => (
            <ApprovalCard
              icon={ICON[i.kind]} number={i.number} date={formatDate(i.date)} subtitle={[i.siteName, i.department].filter(Boolean).join(' · ')}
              urgentLabel={i.priority === 'URGENT' ? t('approval.urgent') : undefined} amount={<AmountText paise={i.total} variant="h3" sensitive bold />}
              stages={i.stages.map(x => x.state)} requestedBy={i.requestedByName} statusLabel={i.status === 'PENDING' ? undefined : t(`status.${i.status}`, { defaultValue: i.status })}
              waiting={i.canApprove ? t('approval.waiting', { n: i.waitingDays }) : undefined} waitingLate={i.waitingDays > 1} onPress={() => vm.open(i)} />
          )}
        />
      )}
    </ScreenContainer>
  );
}
