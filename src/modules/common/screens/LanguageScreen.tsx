import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Button, Icon } from '@/components/atoms';
import { ScreenContainer } from '@/components/organisms';
import { i18n, LANGUAGES } from '@/core/i18n';
import { useAppNavigation } from '@/core/navigation';
import { makeStyles, useTheme } from '@/core/theme';

const useStyles = makeStyles(t => ({
  hint: { marginBottom: t.spacing.lg },
  list: { gap: t.spacing.sm },
  card: { flexDirection: 'row', alignItems: 'center', paddingVertical: t.spacing.sm, paddingHorizontal: t.spacing.md, borderRadius: t.radius.md + 2, borderWidth: 2, backgroundColor: t.colors.surface, ...t.elevation.card },
  badge: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginRight: t.spacing.md },
  mid: { flex: 1 },
}));

const SAMPLE: Record<string, string> = { en: 'Aa', ta: 'அ', hi: 'अ' };

/** Choose the app language; nothing changes until OK is pressed. */
export function LanguageScreen() {
  const s = useStyles();
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const [code, setCode] = useState<string>(i18n.language);
  const apply = async () => {
    await i18n.changeLanguage(code);
    nav.goBack();
  };
  return (
    <ScreenContainer
      title={t('lang.title')}
      onBack={nav.goBack}
      footer={<Button title={t('common.ok')} size="xl" fullWidth leftIcon="check" onPress={apply} />}>
      <AppText color="textSecondary" style={s.hint}>{t('lang.hint')}</AppText>
      <View style={s.list} accessibilityRole="radiogroup">
        {LANGUAGES.map(l => (
          <LanguageCard key={l.code} label={l.label} sample={SAMPLE[l.code] ?? l.code} selected={code === l.code} onPress={() => setCode(l.code)} />
        ))}
      </View>
    </ScreenContainer>
  );
}

function LanguageCard({ label, sample, selected, onPress }: { label: string; sample: string; selected: boolean; onPress: () => void }) {
  const s = useStyles();
  const c = useTheme().colors;
  return (
    <Pressable
      accessibilityRole="radio" accessibilityState={{ selected }} accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [s.card, { borderColor: selected ? c.accent : c.surface, opacity: pressed ? 0.85 : 1 }]}>
      <View style={[s.badge, { backgroundColor: selected ? c.primary : c.infoBg }]}>
        <AppText variant="h3" style={{ color: selected ? c.primaryContrast : c.primary }}>{sample}</AppText>
      </View>
      <View style={s.mid}><AppText variant="h3">{label}</AppText></View>
      <Icon name={selected ? 'check-circle' : 'circle-outline'} size={22} color={selected ? 'accent' : 'textMuted'} />
    </Pressable>
  );
}
