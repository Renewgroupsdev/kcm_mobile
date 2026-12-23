import React, { useState } from 'react';
import { Pressable } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/components/atoms';
import { BottomSheet, ListItem } from '@/components/molecules';
import { makeStyles } from '@/core/theme';

const useStyles = makeStyles(t => ({
  fab: { position: 'absolute', right: t.spacing.lg, bottom: t.spacing.xl, width: 58, height: 58, borderRadius: 29, alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.accent, ...t.elevation.fab },
}));

export interface ExpenseFabsProps {
  addLabel: string; onAdd: () => void;
  /** Second choice in the sheet (Received money). */
  extraLabel?: string; onExtra?: () => void;
}

/** Same round "+" as the dashboard. One choice: it adds at once. Two choices: a small sheet asks which. */
export function ExpenseFabs({ addLabel, onAdd, extraLabel, onExtra }: ExpenseFabsProps) {
  const s = useStyles();
  const { t } = useTranslation();
  const [sheet, setSheet] = useState(false);
  const two = !!extraLabel && !!onExtra;
  return (
    <>
      <Pressable style={s.fab} accessibilityRole="button" accessibilityLabel={addLabel} onPress={two ? () => setSheet(true) : onAdd}>
        <Icon name="plus" size={30} color="white" />
      </Pressable>
      {two ? (
        <BottomSheet visible={sheet} onClose={() => setSheet(false)} title={t('nav.quickActions')}>
          <ListItem title={addLabel} leftIcon="receipt-text-plus" chevron onPress={() => { setSheet(false); onAdd(); }} />
          <ListItem title={extraLabel} leftIcon="cash-plus" chevron onPress={() => { setSheet(false); onExtra(); }} />
        </BottomSheet>
      ) : null}
    </>
  );
}
