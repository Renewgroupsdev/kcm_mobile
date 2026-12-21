import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { makeStyles } from '@/core/theme';
import {
  AmountText, AppText, Avatar, Badge, Button, Checkbox, Chip, Divider, Icon, IconButton, ProgressBar,
  RadioGroup, Skeleton, StatusPill, Switch, Spacer,
} from '@/components/atoms';
import { SectionHeader } from '@/components/molecules';

const useStyles = makeStyles(t => ({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', marginBottom: t.spacing.sm },
  gap: { marginRight: t.spacing.sm, marginBottom: t.spacing.sm },
}));

/** Gallery: typography, buttons, badges, amounts, atoms. */
export function GalleryBasics() {
  const { t } = useTranslation();
  const s = useStyles();
  const [chip, setChip] = useState('a');
  const [check, setCheck] = useState(true);
  const [sw, setSw] = useState(false);
  const [radio, setRadio] = useState('x');

  return (
    <View>
      <SectionHeader title={t('gallery.typography')} />
      {(['display', 'h1', 'h2', 'h3', 'body', 'bodySmall', 'caption'] as const).map(v => (
        <AppText key={v} variant={v}>{v} – KCM Enterprises</AppText>
      ))}

      <SectionHeader title={t('gallery.buttons')} />
      <View style={s.row}>
        {(['primary', 'secondary', 'outline', 'ghost', 'danger'] as const).map(v => (
          <View key={v} style={s.gap}><Button title={v} variant={v} size="md" /></View>
        ))}
      </View>
      <View style={s.row}>
        <View style={s.gap}><Button title={t('gallery.loadingBtn')} loading size="md" /></View>
        <View style={s.gap}><Button title={t('gallery.disabledBtn')} disabled size="md" /></View>
        <View style={s.gap}><Button title="lg + icon" leftIcon="camera" size="lg" /></View>
      </View>
      <Button title="xl – field button" size="xl" leftIcon="play-circle" fullWidth />
      <Spacer />
      <View style={s.row}>
        <IconButton icon="phone" accessibilityLabel="call" />
        <IconButton icon="whatsapp" accessibilityLabel="whatsapp" color="success" />
        <IconButton icon="delete" accessibilityLabel="delete" color="danger" />
        <Icon name="crane" size={28} color="primary" />
      </View>

      <SectionHeader title={t('gallery.badges')} />
      <View style={s.row}>
        {['APPROVED', 'PENDING', 'REJECTED', 'OPEN', 'UNKNOWN'].map(st => (
          <View key={st} style={s.gap}><StatusPill status={st} /></View>
        ))}
      </View>
      <View style={s.row}>
        <View style={s.gap}><Badge label={3} /></View>
        <View style={s.gap}><Badge label="NEW" tone="success" /></View>
        <View style={s.gap}><Badge label="!" tone="danger" /></View>
        <View style={s.gap}><Avatar name="Thiru Kumar" /></View>
        <View style={s.gap}><Chip label="Chip A" selected={chip === 'a'} onPress={() => setChip('a')} /></View>
        <View style={s.gap}><Chip label="Chip B" selected={chip === 'b'} onPress={() => setChip('b')} icon="filter" /></View>
      </View>

      <SectionHeader title={t('gallery.amounts')} />
      <View style={s.row}>
        <AmountText paise={13088100} variant="h2" /><Spacer horizontal size="lg" />
        <AmountText paise={8050000} variant="h2" tone="auto" /><Spacer horizontal size="lg" />
        <AmountText paise={-8050000} variant="h2" tone="auto" />
      </View>
      <View style={s.row}>
        <AppText variant="caption" color="textMuted">{t('gallery.hiddenAmount')}: </AppText>
        <AmountText paise={13088100} hidden />
        <Spacer horizontal size="lg" />
        <AmountText paise={50000000000} compact variant="h3" />
      </View>

      <SectionHeader title={t('gallery.inputs')} />
      <ProgressBar value={0.65} />
      <Divider />
      <Checkbox label="Checkbox" checked={check} onChange={setCheck} />
      <View style={s.row}><Switch value={sw} onValueChange={setSw} accessibilityLabel="switch" /></View>
      <RadioGroup value={radio} onChange={setRadio} options={[{ value: 'x', label: 'Option X' }, { value: 'y', label: 'Option Y' }]} />
      <Skeleton height={20} />
    </View>
  );
}
