import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Button, Checkbox, Chip, Icon, Spacer } from '@/components/atoms';
import { TextField } from '@/components/inputs';
import { ScreenContainer } from '@/components/organisms';
import { ENV } from '@/config/env';
import { i18n, LANGUAGES } from '@/core/i18n';
import { makeStyles } from '@/core/theme';
import { demoLogins } from '@/data/mock';
import { useLoginViewModel } from '../viewmodels/useLoginViewModel';

const useStyles = makeStyles(t => ({
  top: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: t.spacing.lg },
  brand: { alignItems: 'center', marginBottom: t.spacing.xl, gap: t.spacing.sm },
  form: { gap: t.spacing.md },
  demo: { flexDirection: 'row', flexWrap: 'wrap', rowGap: t.spacing.sm, marginTop: t.spacing.sm },
}));

/** Phone + password login. Demo-user chips appear in non-production mock builds. */
export function LoginScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const vm = useLoginViewModel();
  const demo = ENV.APP_ENV !== 'production' && ENV.USE_MOCK_API ? demoLogins() : [];
  return (
    <ScreenContainer title={t('app.name')}>
      <View style={s.top}>
        {LANGUAGES.map(l => <Chip key={l.code} label={l.label} selected={i18n.language === l.code} onPress={() => i18n.changeLanguage(l.code)} />)}
      </View>
      <View style={s.brand}>
        <Icon name="crane" size={56} color="primary" />
        <AppText variant="h1">{t('auth.welcome')}</AppText>
        <AppText color="textSecondary">{t('auth.subtitle')}</AppText>
      </View>
      <View style={s.form}>
        <TextField label={t('auth.phone')} prefix="+91" keyboardType="number-pad" maxLength={10} value={vm.phone} onChangeText={vm.onPhone} error={vm.errors.phone} autoComplete="tel" />
        <TextField label={t('auth.password')} secureTextEntry={!vm.showPassword} value={vm.password} onChangeText={vm.setPassword} error={vm.errors.password} onSubmitEditing={vm.submit} />
        <Checkbox label={t('auth.showPassword')} checked={vm.showPassword} onChange={vm.setShowPassword} />
        <Checkbox label={t('auth.remember')} checked={vm.remember} onChange={vm.setRemember} />
        {vm.errors.form ? <AppText color="danger" accessibilityRole="alert">{vm.errors.form}</AppText> : null}
        <Button title={t('auth.login')} size="xl" fullWidth loading={vm.loading} onPress={vm.submit} />
      </View>
      {demo.length > 0 ? (
        <>
          <Spacer /><AppText variant="h3">{t('auth.demoUsers')}</AppText>
          <View style={s.demo}>
            {demo.map(d => <Chip key={d.id} label={`${d.name} · ${t(`role.${d.role}`)}`} onPress={() => vm.fillDemo(d.phone, d.password)} />)}
          </View>
        </>
      ) : null}
    </ScreenContainer>
  );
}
