import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AmountText, AppText, Button, Icon, IconName, Skeleton } from '@/components/atoms';
import { Card, ListItem } from '@/components/molecules';
import { ChartCard } from '@/components/organisms';
import { navigateTo, SCREEN } from '@/core/navigation';
import { makeStyles } from '@/core/theme';
import { DashboardWidget } from '@/domain/models';
import { OverviewWidget } from './OverviewWidget';
import { VehicleWorkCard } from './VehicleWorkCard';
import { ReportWidget } from './ReportWidget';
import { KpiItem, WidgetData } from '../viewmodels/widgetData';
import { useWidgetViewModel, WidgetVM } from '../viewmodels/useWidgetViewModel';

const useStyles = makeStyles(t => ({
  title: { marginBottom: t.spacing.sm },
  kpiRow: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.md },
  kpi: { minWidth: 96, flexGrow: 1, backgroundColor: t.colors.surfaceAlt, borderRadius: 18, padding: t.spacing.md },
  strip: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md },
  stripBody: { flex: 1 },
  shortcuts: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm },
}));

function Kpi({ item, masked }: { item: KpiItem; masked: boolean }) {
  const s = useStyles();
  const { t } = useTranslation();
  const color = item.tone === 'bad' ? 'danger' : item.tone === 'good' ? 'success' : 'textPrimary';
  return (
    <View style={s.kpi}>
      <AppText variant="caption" color="textSecondary">{t(item.labelKey)}</AppText>
      {item.format === 'money' ? (
        <AmountText paise={item.value} variant="h2" compact color={color} hidden={masked} bold />
      ) : (
        <AppText variant="h2" color={color} tabular>{masked ? '••••' : item.value}</AppText>
      )}
    </View>
  );
}

function WidgetBody({ w, vm, data }: { w: DashboardWidget; vm: WidgetVM; data: WidgetData }) {
  const s = useStyles();
  const { t } = useTranslation();
  switch (data.kind) {
    case 'kpi':
      return <View style={s.kpiRow}>{data.items.map(i => <Kpi key={i.key} item={i} masked={vm.masked} />)}</View>;
    case 'report':
      return <ReportWidget data={data} />;
    case 'vehicleWork':
      return <VehicleWorkCard data={data.summary} />;
    case 'overview':
      return <OverviewWidget data={data} />;
    case 'list':
      return data.rows.length === 0 ? (
        <AppText color="textSecondary">{t(data.emptyKey ?? 'state.emptyMessage')}</AppText>
      ) : (
        <View>
          {data.rows.map(row => (
            <ListItem
              key={row.id}
              title={row.titleKey ? t(row.titleKey, row.params2 ?? {}) : row.title}
              subtitle={row.subtitle}
              chevron={!!row.screenId}
              right={row.amount != null ? <AmountText paise={row.amount} sensitive hidden={vm.masked} bold /> : undefined}
              onPress={row.screenId ? () => navigateTo(row.screenId as string, row.params) : undefined}
            />
          ))}
        </View>
      );
    case 'chart':
      return <ChartCard title={t(w.titleKey)} data={data.data.map(d => ({ ...d, label: t(d.label) }))} />;
    case 'strip':
      return (
        <View style={s.strip}>
          <Icon name={data.count > 0 ? 'bell-alert' : 'bell-check-outline'} color={data.count > 0 ? 'danger' : 'success'} size={28} />
          <AppText style={s.stripBody} bold={data.count > 0}>{t('dash.openAlertsCount', { count: data.count })}</AppText>
          <Button title={t('action.open')} variant="ghost" size="md" onPress={() => navigateTo(data.screenId)} />
        </View>
      );
    case 'work': {
      const a = data.assignments[0];
      return a ? (
        <View>
          <AppText variant="h3">{a.vehicle?.name}</AppText>
          <AppText color="textSecondary">{a.site?.name}</AppText>
          <Button title={a.status === 'STARTED' ? t('dash.endWork') : t('dash.startWork')} size="xl" fullWidth leftIcon="play-circle" onPress={() => navigateTo(SCREEN.worklog, { id: a.id })} />
        </View>
      ) : (
        <AppText color="textSecondary">{t('dash.noWorkToday')}</AppText>
      );
    }
    default:
      return null;
  }
}

/** Static shortcut buttons from widget.config.items. */
function Shortcuts({ w }: { w: DashboardWidget }) {
  const s = useStyles();
  const { t } = useTranslation();
  const items = (w.config?.items ?? []) as { screenId: string; icon: IconName; labelKey: string }[];
  return (
    <View style={s.shortcuts}>
      {items.map(i => <Button key={i.screenId + i.labelKey} title={t(i.labelKey)} leftIcon={i.icon} variant="secondary" size="md" onPress={() => navigateTo(i.screenId)} />)}
    </View>
  );
}

/** Renders one widget: card + title + data (skeleton while loading, retry on error). */
export function WidgetCard({ widget }: { widget: DashboardWidget }) {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useWidgetViewModel(widget);
  const showTitle = widget.type !== 'CHART' && widget.type !== 'REPORT' && widget.type !== 'OVERVIEW' && widget.type !== 'VEHICLE_WORK';
  if ((widget.type === 'CHART' || widget.type === 'OVERVIEW' || widget.type === 'VEHICLE_WORK') && vm.data) {
    return <WidgetBody w={widget} vm={vm} data={vm.data} />;
  }
  return (
    <Card>
      {showTitle ? <AppText variant="h3" style={s.title}>{t(widget.titleKey)}</AppText> : null}
      {widget.type === 'SHORTCUTS' ? <Shortcuts w={widget} /> : vm.error ? (
        <Button title={t('action.retry')} variant="ghost" size="md" onPress={vm.refetch} />
      ) : vm.loading || !vm.data ? (
        <Skeleton height={40} />
      ) : (
        <WidgetBody w={widget} vm={vm} data={vm.data} />
      )}
    </Card>
  );
}
