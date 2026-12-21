import React from 'react';
import { ScrollView } from 'react-native';
import { Chip } from '@/components/atoms';
import { istDate } from '@/core/utils/date';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';

/** Horizontal day picker. Only today and the past days are offered (no future dates). */
export function DateStrip({ dates, selected, onSelect }: { dates: string[]; selected: string; onSelect: (d: string) => void }) {
  const { t } = useTranslation();
  const today = istDate();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist">
      {dates.map(d => (
        <Chip key={d} label={d === today ? t('worklog.today') : dayjs(d).format('ddd DD')} selected={d === selected} onPress={() => onSelect(d)} />
      ))}
    </ScrollView>
  );
}
