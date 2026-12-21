import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { makeStyles } from '@/core/theme';
import { Button, AppText, Spacer } from '@/components/atoms';
import {
  Card, ConfirmDialog, EmptyState, ErrorState, FilterBar, KeyValueRow, ListItem, LoadingState,
  OfflineBanner, SectionHeader, TabBarTop, Timeline, BottomSheet,
} from '@/components/molecules';
import { ApprovalStepper, ChartCard, KPIGrid, MapCard } from '@/components/organisms';
import { SearchBar, SelectField, MultiSelectField, AmountField, DateField, NumberField, TextField, PhotoField, BarcodeField } from '@/components/inputs';
import { PhotoValue } from '@/domain/models/common';
import { toast } from '@/core/ui/toastStore';
import { formatINR } from '@/core/utils/money';

const useStyles = makeStyles(t => ({
  row: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: t.spacing.sm },
  gap: { marginRight: t.spacing.sm, marginBottom: t.spacing.sm },
  pad: { paddingHorizontal: t.spacing.lg },
}));

const OPTS = ['Crane', 'Truck', 'Poclain', 'JCB', 'Trailer', 'Roller', 'Loader', 'Dozer'].map(v => ({ value: v, label: v }));

/** Gallery: inputs, molecules, organisms. */
export function GalleryOverlays() {
  const { t } = useTranslation();
  const s = useStyles();
  const [dlg, setDlg] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [tab, setTab] = useState('overview');
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string>();
  const [multi, setMulti] = useState<string[]>([]);
  const [amt, setAmt] = useState<number | undefined>(13088100);
  const [num, setNum] = useState<number | undefined>();
  const [date, setDate] = useState<string | undefined>();
  const [dt, setDt] = useState<string | undefined>();
  const [photo, setPhoto] = useState<PhotoValue | undefined>();
  const [code, setCode] = useState('');
  const [text, setText] = useState('');

  return (
    <View>
      <SectionHeader title={t('gallery.inputs')} />
      <TextField label="Text" helper="helper text" value={text} onChangeText={setText} required />
      <TextField label="Error" error={t('validation.required')} value="" onChangeText={() => undefined} />
      <TextField label="Read only" value="Locked" readOnly onChangeText={() => undefined} />
      <AmountField label="Amount" value={amt} onChange={setAmt} helper={amt != null ? formatINR(amt, { decimals: 2 }) : undefined} />
      <NumberField label="Number (0-100)" value={num} onChange={setNum} decimals={1} />
      <DateField label="Date" value={date} onChange={setDate} />
      <DateField label="Date & time" value={dt} onChange={setDt} mode="datetime" />
      <SelectField label="Select (searchable)" options={OPTS} value={sel} onChange={setSel} />
      <MultiSelectField label="Multi select" options={OPTS} value={multi} onChange={setMulti} />
      <SearchBar value={q} onChangeText={setQ} debounceMs={300} />
      <PhotoField label="Photo" required value={photo} onChange={setPhoto} />
      <BarcodeField label="Barcode" value={code} onChange={setCode} />

      <SectionHeader title={t('gallery.feedback')} />
      <OfflineBanner />
      <View style={s.row}>
        <View style={s.gap}><Button title={t('action.showToast')} size="md" onPress={() => toast.success(t('gallery.toastMsg'))} /></View>
        <View style={s.gap}><Button title="error toast" size="md" variant="danger" onPress={() => toast.error(t('state.errorTitle'))} /></View>
        <View style={s.gap}><Button title={t('action.showDialog')} size="md" variant="outline" onPress={() => setDlg(true)} /></View>
        <Button title={t('action.showSheet')} size="md" variant="outline" onPress={() => setSheet(true)} />
      </View>
      <Card><EmptyState actionLabel={t('action.retry')} onAction={() => toast.info('!')} /></Card>
      <Spacer />
      <Card><ErrorState onRetry={() => toast.info('retry')} /></Card>
      <Spacer />
      <Card><LoadingState /></Card>

      <SectionHeader title={t('gallery.cards')} />
      <FilterBar
        value={filter}
        onChange={setFilter}
        onSortPress={() => toast.info(t('filter.sort'))}
        options={[{ value: 'all', label: t('filter.all') }, { value: 'open', label: t('demo.status.open') }, { value: 'pending', label: t('demo.status.pending') }]}
      />
      <TabBarTop
        activeKey={tab}
        onChange={setTab}
        tabs={[{ key: 'overview', label: t('tabs.overview') }, { key: 'history', label: t('tabs.history') }, { key: 'documents', label: t('tabs.documents') }]}
      />
      <Spacer />
      <KPIGrid items={[
        { title: t('gallery.kpiVehicles'), value: '24', delta: '+3', icon: 'truck' },
        { title: t('gallery.kpiRevenue'), value: formatINR(305500000, { compact: true }), delta: '-4%', icon: 'cash' },
        { title: t('gallery.kpiOverdue'), value: formatINR(5438000, { compact: true }), icon: 'clock-alert' },
        { title: t('gallery.kpiAlerts'), value: '7', delta: '+2', deltaTone: 'bad', icon: 'bell-alert' },
      ]} />
      <Card flush>
        <ListItem title="TN 07 AB 1234" subtitle="Crane – Oragadam" leftIcon="crane" chevron onPress={() => toast.info('!')} />
        <View style={s.pad}>
          <KeyValueRow label="Engine hours" value="8.5 h" />
          <KeyValueRow label="Fuel used" value="70 L" />
        </View>
      </Card>

      <SectionHeader title={t('gallery.approval')} />
      <Card>
        <ApprovalStepper stages={[
          { label: t('demo.approval.stores'), state: 'approved' }, { label: t('demo.approval.purchase'), state: 'approved' },
          { label: t('demo.approval.chief'), state: 'current' }, { label: t('demo.approval.md'), state: 'pending' },
        ]} />
      </Card>

      <SectionHeader title={t('gallery.timeline')} />
      <Card>
        <Timeline entries={[
          { title: t('demo.timeline.created'), time: '17 Dec 2026, 09:10 AM', state: 'done' },
          { title: t('demo.timeline.stage1'), state: 'done' },
          { title: t('demo.timeline.waiting'), state: 'current' },
          { title: t('demo.approval.md'), state: 'pending' },
        ]} />
      </Card>

      <SectionHeader title={t('gallery.charts')} />
      <ChartCard title={t('gallery.chartTitle')} data={['M', 'T', 'W', 'T', 'F', 'S'].map((l, i) => ({ label: l, value: [8, 8.5, 7, 9, 8, 4][i] }))} />
      <Spacer />
      <ChartCard type="line" title={t('gallery.chartTitle')} data={['M', 'T', 'W', 'T', 'F', 'S'].map((l, i) => ({ label: l, value: [5, 7, 6, 9, 8, 10][i] }))} />
      <Spacer />
      <MapCard title={t('gallery.mapTitle')} hint={t('gallery.mapHint')} />

      <ConfirmDialog visible={dlg} destructive title={t('gallery.dialogTitle')} message={t('gallery.dialogMsg')}
        onCancel={() => setDlg(false)} onConfirm={() => { setDlg(false); toast.success(t('gallery.toastMsg')); }} />
      <BottomSheet visible={sheet} onClose={() => setSheet(false)} title={t('gallery.sheetTitle')}>
        <AppText>{t('gallery.subtitle')}</AppText>
      </BottomSheet>
    </View>
  );
}
