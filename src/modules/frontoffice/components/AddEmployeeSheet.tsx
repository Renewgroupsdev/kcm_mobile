import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Button, Chip } from '@/components/atoms';
import { TextField } from '@/components/inputs';
import { BottomSheet } from '@/components/molecules';
import { makeStyles } from '@/core/theme';
import { Role } from '@/domain/models';

const useStyles = makeStyles(t => ({
  gap: { gap: t.spacing.md, paddingBottom: t.spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', rowGap: t.spacing.sm },
}));

export interface AddEmployeeSheetProps {
  visible: boolean; onClose: () => void; roles: Role[]; saving: boolean; error: string | null; onSubmit: () => void;
  form: { name: string; setName: (v: string) => void; phone: string; setPhone: (v: string) => void; designation: string; setDesignation: (v: string) => void; role: Role | ''; setRole: (r: Role) => void };
}

/** New staff member: name, mobile, role (and optional designation). They appear in attendance and every staff list. */
export function AddEmployeeSheet({ visible, onClose, roles, saving, error, onSubmit, form }: AddEmployeeSheetProps) {
  const s = useStyles();
  const { t } = useTranslation();
  return (
    <BottomSheet visible={visible} onClose={onClose} title={t('employee.add')}>
      <View style={s.gap}>
        <TextField label={t('employee.name')} value={form.name} onChangeText={form.setName} />
        <TextField label={t('employee.phone')} value={form.phone} onChangeText={v => form.setPhone(v.replace(/\D/g, '').slice(0, 10))} keyboardType="phone-pad" />
        <AppText variant="bodySmall" bold>{t('employee.role')}</AppText>
        <View style={s.chips}>{roles.map(r => <Chip key={r} label={t(`role.${r}`)} selected={form.role === r} onPress={() => form.setRole(r)} />)}</View>
        <TextField label={t('employee.designation')} value={form.designation} onChangeText={form.setDesignation} />
        {error ? <AppText color="danger">{error}</AppText> : null}
        <Button title={t('employee.save')} leftIcon="account-plus" onPress={onSubmit} loading={saving} fullWidth />
      </View>
    </BottomSheet>
  );
}
