import React from 'react';
import { Pressable, ScrollView, StatusBar, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { AppText, Badge, Button, Icon, IconName } from '@/components/atoms';
import { ENV } from '@/config/env';
import { i18n, LANGUAGES } from '@/core/i18n';
import { navigateTo, SCREEN, useBadges, useNavConfig } from '@/core/navigation';
import { usePermission } from '@/core/permissions/usePermission';
import { logout } from '@/core/session';
import { makeStyles, useTheme } from '@/core/theme';
import { ColorTokens } from '@/core/theme/tokens';
import { confirmDialog } from '@/core/ui/dialogStore';

type Tone = { fg: keyof ColorTokens; bg: keyof ColorTokens };
/** Each menu section gets its own icon colour so the list is easy to scan. */
const TONES: Tone[] = [
  { fg: 'info', bg: 'infoBg' }, { fg: 'success', bg: 'successBg' }, { fg: 'warning', bg: 'warningBg' }, { fg: 'danger', bg: 'dangerBg' },
];

const useStyles = makeStyles(t => ({
  root: { flex: 1, backgroundColor: t.colors.background },
  body: { paddingHorizontal: t.spacing.lg, paddingBottom: t.spacing.xxl, gap: t.spacing.sm },
  section: { marginTop: t.spacing.sm, marginLeft: t.spacing.xs },
  card: { backgroundColor: t.colors.surface, borderRadius: t.radius.lg + 4, paddingHorizontal: t.spacing.md, ...t.elevation.card },
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', paddingVertical: t.spacing.sm },
  tile: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: t.spacing.md },
  mid: { flex: 1 },
  sep: { height: 1, backgroundColor: t.colors.surfaceAlt, marginLeft: 54 },
  badgeBox: { marginRight: t.spacing.xs, alignSelf: 'center' },
  value: { marginRight: t.spacing.xs },
  logout: { marginTop: t.spacing.lg, alignItems: 'center' },
}));

function MenuRow({ title, icon, tone, onPress, badge, value, last }: {
  title: string; icon: IconName; tone: Tone; onPress: () => void; badge?: number; value?: string; last?: boolean;
}) {
  const s = useStyles();
  const c = useTheme().colors;
  return (
    <>
      <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.row, pressed && { opacity: 0.6 }]}>
        <View style={[s.tile, { backgroundColor: c[tone.bg] }]}><Icon name={icon} size={22} color={tone.fg} /></View>
        <View style={s.mid}><AppText variant="h3" numberOfLines={1}>{title}</AppText></View>
        {value ? <AppText variant="bodySmall" color="textSecondary" style={s.value}>{value}</AppText> : null}
        {badge && badge > 0 ? <View style={s.badgeBox}><Badge label={badge > 99 ? '99+' : badge} tone="danger" /></View> : null}
        <Icon name="chevron-right" color="textMuted" />
      </Pressable>
      {last ? null : <View style={s.sep} />}
    </>
  );
}

/** "More" tab: profile header, coloured menu sections from the navigation config, then Account (language, logout). */
export function MoreScreen() {
  const s = useStyles();
  const { mode } = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { menu } = useNavConfig();
  const badges = useBadges();
  const devAllowed = usePermission('dev.menu') && ENV.APP_ENV !== 'production';
  const langLabel = LANGUAGES.find(l => l.code === i18n.language)?.label ?? '';
  const confirmLogout = async () => {
    if (await confirmDialog({ title: t('profile.logout'), message: t('more.logoutConfirm'), confirmLabel: t('profile.logout'), cancelLabel: t('common.cancel'), destructive: true, icon: 'logout' })) {
      logout();
    }
  };
  const account: Tone = TONES[0];
  return (
    <View style={s.root}>
      <StatusBar barStyle={mode === 'dark' ? 'light-content' : 'dark-content'} />
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={[s.body, { paddingTop: insets.top + 16 }]}>
          {menu.map((sec, si) => {
            const tone = TONES[si % TONES.length];
            return (
              <React.Fragment key={sec.sectionKey}>
                <AppText variant="bodySmall" bold color="textSecondary" style={s.section}>{t(sec.sectionKey).toUpperCase()}</AppText>
                <View style={s.card}>
                  {sec.items.map((i, ii) => {
                    const n = i.badgeSource ? badges[i.badgeSource as keyof typeof badges] : 0;
                    return <MenuRow key={i.id} title={t(i.labelKey)} icon={i.icon as IconName} tone={tone} badge={n} last={ii === sec.items.length - 1} onPress={() => navigateTo(i.screenId)} />;
                  })}
                </View>
              </React.Fragment>
            );
          })}

          <AppText variant="bodySmall" bold color="textSecondary" style={s.section}>{t('more.account').toUpperCase()}</AppText>
          <View style={s.card}>
            <MenuRow title={t('nav.notifications')} icon="bell-outline" tone={account} badge={badges.unreadNotifications} onPress={() => navigateTo(SCREEN.notifications)} />
            <MenuRow title={t('profile.title')} icon="account-circle-outline" tone={account} onPress={() => navigateTo(SCREEN.profile)} />
            <MenuRow title={t('lang.title')} icon="translate" tone={account} value={langLabel} last={!devAllowed} onPress={() => navigateTo(SCREEN.language)} />
            {devAllowed ? <MenuRow title={t('dev.title')} icon="wrench" tone={account} last onPress={() => navigateTo(SCREEN.devMenu)} /> : null}
          </View>

          <View style={s.logout}>
            <Button title={t('profile.logout')} variant="danger" size="md" leftIcon="logout" onPress={confirmLogout} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
