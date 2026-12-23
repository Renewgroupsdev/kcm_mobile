import React from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Avatar, Icon } from '@/components/atoms';
import { SearchBar } from '@/components/inputs';
import { EmptyState, ErrorState, LoadingState } from '@/components/molecules';
import { ScreenContainer } from '@/components/organisms';
import { Can, P } from '@/core/permissions';
import { makeStyles, useTheme } from '@/core/theme';
import { AddEmployeeSheet } from '../components/AddEmployeeSheet';
import { useStaffEmployeesViewModel } from '../viewmodels/useStaffEmployeesViewModel';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, borderRadius: t.radius.lg, padding: t.spacing.md, ...t.elevation.card },
  root: { flex: 1 },
  grow: { flex: 1, minWidth: 70 },
  fab: { position: 'absolute', right: t.spacing.lg, bottom: t.spacing.xl, width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.accent, ...t.elevation.fab },
  space: { height: 80 },
}));

/** frontoffice.employees - staff list (tap: attendance history) and adding a new person. */
export function StaffEmployeesScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const vm = useStaffEmployeesViewModel();
  return (
    <View style={s.root}>
    <ScreenContainer title={t('nav.employees')} subtitle={t('attendance.staffCount', { count: vm.rows.length })} refreshing={vm.refreshing} onRefresh={vm.refetch}>
      {vm.loading ? <LoadingState /> : vm.error ? <ErrorState onRetry={vm.refetch} /> : (
        <View style={s.gap}>
          <SearchBar value={vm.search} onChangeText={vm.setSearch} placeholder={t('attendance.search')} />
          {vm.rows.length === 0 ? <EmptyState icon="account-search-outline" title={t('attendance.empty')} /> : vm.rows.map(r => (
            <Pressable key={r.employeeId} accessibilityRole="button" accessibilityLabel={r.name} onPress={() => vm.open(r.employeeId)} style={[s.row, { backgroundColor: c.surface }]}>
              <Avatar name={r.name} size={44} />
              <View style={s.grow}>
                <AppText bold numberOfLines={1}>{r.name}</AppText>
                <AppText variant="caption" color="textSecondary" numberOfLines={1}>{t(`role.${r.role}`)} · {r.phone}{r.onLeave ? ` · ${t('attendance.onLeave')}` : ''}</AppText>
              </View>
              <Icon name="chevron-right" size={20} color="textSecondary" />
            </Pressable>
          ))}
          <View style={s.space} />
        </View>
      )}
      <AddEmployeeSheet visible={vm.sheet} onClose={vm.close} roles={vm.roles} saving={vm.saving} error={vm.formError} onSubmit={vm.submit} form={vm.form} />
    </ScreenContainer>
    <Can permission={P.EMPLOYEE_ADD}>
      <Pressable style={s.fab} accessibilityRole="button" accessibilityLabel={t('employee.add')} onPress={vm.openSheet}>
        <Icon name="account-plus" size={28} color="white" />
      </Pressable>
    </Can>
    </View>
  );
}
