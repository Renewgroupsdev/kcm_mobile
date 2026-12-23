import React from 'react';
import { ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Button, Chip, Icon } from '@/components/atoms';
import { ErrorState, LoadingState } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { AssignedJob } from '@/domain/models';
import { formatDate } from '@/core/utils/date';
import { makeStyles, useTheme } from '@/core/theme';
import { PickerSheet } from '../components/PickerSheet';
import { StepCard } from '../components/AssignSteps';
import { TIME_PRESETS, useAssignWorkViewModel } from '../viewmodels/useAssignWorkViewModel';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.md },
  chips: { paddingRight: t.spacing.lg },
  label: { marginTop: t.spacing.sm },
  summary: { borderRadius: 24, padding: t.spacing.lg, gap: t.spacing.sm },
  line: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm },
}));

const STEP_TITLE = { customer: 'assign.customer', site: 'assign.site', vehicle: 'assign.vehicle', person: 'assign.person' } as const;

/** frontoffice.assign - four questions (customer, site, vehicle, operator / driver), a day and a time, then one Assign button. */
export function WorkAssignScreen({ route }: { route?: { params?: { date?: string; job?: AssignedJob } } }) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const vm = useAssignWorkViewModel({ date: route?.params?.date, job: route?.params?.job });
  const soft = { color: 'rgba(255,255,255,0.8)' };
  return (
    <ScreenContainer
      title={t(vm.editing ? 'assign.edit' : 'assign.title')} subtitle={t('assign.subtitle')} onBack={vm.goBack}
      footer={<Button title={t(vm.editing ? 'assign.update' : 'assign.submit')} size="xl" leftIcon="check" disabled={!vm.ready} loading={vm.saving} onPress={vm.submit} fullWidth />}>
      {vm.loading ? <LoadingState /> : vm.isError ? <ErrorState onRetry={vm.retry} /> : (
        <View style={s.gap}>
          <StepCard n={1} icon="office-building" label={t('assign.customer')} value={vm.customer?.name} placeholder={t('assign.choose')} onPress={() => vm.setStep('customer')} />
          <StepCard n={2} icon="map-marker" label={t('assign.site')} value={vm.site?.name} sub={vm.site?.address} placeholder={vm.customer ? t('assign.choose') : t('assign.pickCustomerFirst')} disabled={!vm.customer} onPress={() => vm.setStep('site')} />
          <StepCard n={3} icon="truck" label={t('assign.vehicle')} value={vm.vehicle?.name} sub={vm.vehicle?.regNo} placeholder={t('assign.choose')} onPress={() => vm.setStep('vehicle')} />
          <StepCard n={4} icon="account-hard-hat" label={t('assign.person')} value={vm.person?.name} sub={vm.person ? t(`role.${vm.person.role}`) : undefined} placeholder={t('assign.choose')} onPress={() => vm.setStep('person')} />

          <AppText variant="h3" style={s.label}>{t('assign.when')}</AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
            {vm.days.map(d => <Chip key={d.date} label={d.label} selected={vm.date === d.date} onPress={() => vm.changeDate(d.date)} />)}
          </ScrollView>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
            {TIME_PRESETS.map(p => <Chip key={p.key} icon="clock-outline" label={`${t(`assign.time.${p.key}`)} ${p.start}–${p.end}`} selected={vm.preset === p.key} onPress={() => vm.setPreset(p.key)} />)}
          </ScrollView>

          {vm.ready ? (
            <View style={[s.summary, { backgroundColor: c.primary }]}>
              <AppText variant="caption" style={soft}>{t('assign.summary')}</AppText>
              <AppText variant="h2" bold color="primaryContrast">{vm.vehicle?.name} → {vm.site?.name}</AppText>
              <View style={s.line}><Icon name="office-building" size={16} color="white" /><AppText style={soft}>{vm.customer?.name}</AppText></View>
              <View style={s.line}><Icon name="account-hard-hat" size={16} color="white" /><AppText style={soft}>{vm.person?.name} · {vm.person ? t(`role.${vm.person.role}`) : ''}</AppText></View>
              <View style={s.line}><Icon name="calendar-clock" size={16} color="white" /><AppText style={soft}>{formatDate(vm.date)} · {vm.time.start}–{vm.time.end}</AppText></View>
            </View>
          ) : null}
          {vm.error ? <AppText color="danger">{vm.error}</AppText> : null}
        </View>
      )}
      {vm.step ? (
        <PickerSheet
          visible title={t(STEP_TITLE[vm.step])} items={vm.items[vm.step]} onClose={() => vm.setStep(null)} onSelect={vm.pick}
          selectedId={vm.step === 'customer' ? vm.customer?.id : vm.step === 'site' ? vm.site?.id : vm.step === 'vehicle' ? vm.vehicle?.id : vm.person?.employeeId} />
      ) : null}
    </ScreenContainer>
  );
}
