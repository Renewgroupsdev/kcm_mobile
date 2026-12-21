import React from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StatusBar, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { AppText, BrandLogo, Button, Checkbox, Chip, Icon } from '@/components/atoms';
import { TextField } from '@/components/inputs';
import { LanguageSwitch } from '@/components/molecules';
import { ENV } from '@/config/env';
import { i18n, LANGUAGES } from '@/core/i18n';
import { makeStyles, useTheme } from '@/core/theme';
import { demoLogins } from '@/data/mock';
import { useLoginViewModel } from '../viewmodels/useLoginViewModel';

const useStyles = makeStyles(t => ({
  root: { flex: 1, backgroundColor: t.colors.background },
  hero: { backgroundColor: t.colors.primary, paddingHorizontal: t.spacing.xl, paddingBottom: 72, borderBottomLeftRadius: 36, borderBottomRightRadius: 36, overflow: 'hidden' },
  blobA: { position: 'absolute', width: 220, height: 220, borderRadius: 110, backgroundColor: t.colors.primaryLight, opacity: 0.35, top: -70, right: -60 },
  blobB: { position: 'absolute', width: 140, height: 140, borderRadius: 70, backgroundColor: t.colors.accent, opacity: 0.25, bottom: -40, left: -30 },
  logo: { paddingHorizontal: 18, paddingVertical: 12, alignSelf: 'flex-start', borderRadius: 22, backgroundColor: t.colors.white, alignItems: 'center', justifyContent: 'center', marginTop: t.spacing.xl, ...t.elevation.card },
  title: { marginTop: t.spacing.lg },
  card: { marginTop: -48, marginHorizontal: t.spacing.lg, backgroundColor: t.colors.surface, borderRadius: t.radius.lg + 8, padding: t.spacing.xl, gap: t.spacing.md, ...t.elevation.sheet },
  eye: { padding: t.spacing.xs },
  options: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  errorBox: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, backgroundColor: t.colors.dangerBg, borderRadius: t.radius.md, padding: t.spacing.md },
  demoWrap: { marginTop: t.spacing.xl, marginHorizontal: t.spacing.lg, gap: t.spacing.sm },
  demo: { flexDirection: 'row', flexWrap: 'wrap', rowGap: t.spacing.sm },
  secure: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: t.spacing.xs, marginVertical: t.spacing.xl },
}));

/** Phone + password login: brand hero, floating form card, language pills. Demo chips show only in non-production mock builds. */
export function LoginScreen() {
  const s = useStyles();
  const c = useTheme().colors;
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const vm = useLoginViewModel();
  const demo = ENV.APP_ENV !== 'production' && ENV.USE_MOCK_API ? demoLogins() : [];
  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar barStyle="light-content" />
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}>
        <View style={[s.hero, { paddingTop: insets.top + 12 }]}>
          <View style={s.blobA} />
          <View style={s.blobB} />
          <LanguageSwitch options={LANGUAGES} value={i18n.language} onChange={i18n.changeLanguage} />
          <View style={s.logo}><BrandLogo height={72} /></View>
          <AppText variant="display" style={[s.title, { color: c.primaryContrast }]}>{t('auth.welcome')}</AppText>
          <AppText style={{ color: c.primaryContrast, opacity: 0.85 }}>{t('auth.subtitle')}</AppText>
        </View>

        <View style={s.card}>
          <TextField label={t('auth.phone')} leftIcon="phone-outline" prefix="+91" keyboardType="number-pad" maxLength={10} value={vm.phone} onChangeText={vm.onPhone} error={vm.errors.phone} autoComplete="tel" />
          <TextField
            label={t('auth.password')} leftIcon="lock-outline" secureTextEntry={!vm.showPassword} value={vm.password} onChangeText={vm.setPassword}
            error={vm.errors.password} onSubmitEditing={vm.submit}
            trailing={
              <Pressable style={s.eye} accessibilityRole="button" accessibilityLabel={t('auth.showPassword')} onPress={() => vm.setShowPassword(!vm.showPassword)}>
                <Icon name={vm.showPassword ? 'eye-off-outline' : 'eye-outline'} size={22} color="textSecondary" />
              </Pressable>
            }
          />
          <View style={s.options}>
            <Checkbox label={t('auth.remember')} checked={vm.remember} onChange={vm.setRemember} />
          </View>
          {vm.errors.form ? (
            <View style={s.errorBox} accessibilityRole="alert">
              <Icon name="alert-circle-outline" size={20} color="danger" />
              <AppText color="danger" style={{ flex: 1 }}>{vm.errors.form}</AppText>
            </View>
          ) : null}
          <Button title={t('auth.login')} size="xl" fullWidth leftIcon="login" loading={vm.loading} onPress={vm.submit} />
        </View>

        {demo.length > 0 ? (
          <View style={s.demoWrap}>
            <AppText variant="h3" color="textSecondary">{t('auth.demoUsers')}</AppText>
            <View style={s.demo}>
              {demo.map(d => <Chip key={d.id} label={`${d.name} · ${t(`role.${d.role}`)}`} onPress={() => vm.fillDemo(d.phone, d.password)} />)}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
