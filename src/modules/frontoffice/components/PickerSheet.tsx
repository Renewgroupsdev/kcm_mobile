import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText, Icon, IconName } from '@/components/atoms';
import { SearchBar } from '@/components/inputs';
import { BottomSheet, EmptyState } from '@/components/molecules';
import { makeStyles, useTheme } from '@/core/theme';

export interface PickItem { id: string; title: string; subtitle?: string; icon: IconName; /** Small note on the right, e.g. "Busy". */ note?: string; disabled?: boolean }

const useStyles = makeStyles(t => ({
  list: { maxHeight: 420 },
  gap: { gap: t.spacing.sm, paddingBottom: t.spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, borderRadius: t.radius.lg, padding: t.spacing.md, borderWidth: 1 },
  badge: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  grow: { flex: 1, minWidth: 60 },
  note: { borderRadius: 999, paddingVertical: 3, paddingHorizontal: 10 },
}));

/** Searchable list in a bottom sheet: used by every step of "Assign work". Disabled rows stay visible with a reason. */
export function PickerSheet({ visible, title, items, selectedId, onSelect, onClose, searchable = true }: {
  visible: boolean; title: string; items: PickItem[]; selectedId?: string; onSelect: (id: string) => void; onClose: () => void; searchable?: boolean;
}) {
  const s = useStyles();
  const { t } = useTranslation();
  const c = useTheme().colors;
  const [q, setQ] = useState('');
  const shown = items.filter(i => !q.trim() || `${i.title} ${i.subtitle ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <BottomSheet visible={visible} title={title} onClose={() => { setQ(''); onClose(); }}>
      {searchable && items.length > 5 ? <SearchBar value={q} onChangeText={setQ} placeholder={t('action.search')} /> : null}
      <ScrollView style={s.list} contentContainerStyle={s.gap} keyboardShouldPersistTaps="handled">
        {shown.length === 0 ? <EmptyState icon="magnify" title={t('state.emptyMessage')} /> : shown.map(i => {
          const on = i.id === selectedId;
          return (
            <Pressable
              key={i.id} accessibilityRole="button" accessibilityLabel={i.title} disabled={i.disabled} onPress={() => { setQ(''); onSelect(i.id); }}
              style={[s.row, { borderColor: on ? c.primary : c.border, backgroundColor: on ? c.infoBg : c.surface, opacity: i.disabled ? 0.5 : 1 }]}>
              <View style={[s.badge, { backgroundColor: c.surfaceAlt }]}><Icon name={i.icon} size={22} color={on ? 'primary' : 'textSecondary'} /></View>
              <View style={s.grow}>
                <AppText bold numberOfLines={1}>{i.title}</AppText>
                {i.subtitle ? <AppText variant="caption" color="textSecondary" numberOfLines={1}>{i.subtitle}</AppText> : null}
              </View>
              {i.note ? <View style={[s.note, { backgroundColor: c.warningBg }]}><AppText variant="caption" color="warning" bold>{i.note}</AppText></View> : null}
              {on ? <Icon name="check-circle" size={22} color="primary" /> : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </BottomSheet>
  );
}
