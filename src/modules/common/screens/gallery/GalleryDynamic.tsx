import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { makeStyles } from '@/core/theme';
import { DynamicForm, FormValues } from '@/components/dynamic-form';
import { DynamicList, ListRow } from '@/components/dynamic-list';
import { Button } from '@/components/atoms';
import { Card, SectionHeader } from '@/components/molecules';
import { toast } from '@/core/ui/toastStore';
import { AppText } from '@/components/atoms';
import { expenseSchema, fakeRows, listConfig } from './sampleData';

const useStyles = makeStyles(t => ({
  listBox: { height: 420, marginHorizontal: -t.spacing.lg },
  row: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: t.spacing.sm },
  gap: { marginRight: t.spacing.sm },
  json: { marginTop: t.spacing.md },
}));

type ListMode = 'data' | 'empty' | 'loading' | 'error';

/** Gallery: DynamicForm + DynamicList demos. */
export function GalleryDynamic() {
  const { t } = useTranslation();
  const s = useStyles();
  const [result, setResult] = useState<FormValues | null>(null);
  const [mode, setMode] = useState<ListMode>('data');
  const [allowed, setAllowed] = useState(true);

  const submit = async (v: FormValues) => {
    await new Promise<void>(r => setTimeout(r, 600));
    setResult(v);
    toast.success(t('gallery.formSubmitted'));
  };
  const rows: ListRow[] = mode === 'data' ? fakeRows : [];

  return (
    <View>
      <SectionHeader title={t('gallery.dynamicForm')} />
      <Card>
        <DynamicForm
          schema={expenseSchema}
          onSubmit={submit}
          context={{ permissions: ['finance.amounts.view'] }}
        />
        {result ? <AppText variant="caption" color="textSecondary" style={s.json}>{JSON.stringify(result, null, 1)}</AppText> : null}
      </Card>

      <SectionHeader title={t('gallery.dynamicList')} />
      <View style={s.row}>
        <View style={s.gap}><Button title={t('gallery.listData')} size="md" variant="secondary" onPress={() => setMode('data')} /></View>
        <View style={s.gap}><Button title={t('gallery.listEmpty')} size="md" variant="secondary" onPress={() => setMode('empty')} /></View>
        <View style={s.gap}><Button title={t('gallery.listLoading')} size="md" variant="secondary" onPress={() => setMode('loading')} /></View>
        <View style={s.gap}><Button title={t('gallery.listError')} size="md" variant="secondary" onPress={() => setMode('error')} /></View>
        <Button title={t('gallery.hiddenAmount')} size="md" variant="outline" onPress={() => setAllowed(a => !a)} />
      </View>
      <View style={s.listBox}>
        <DynamicList
          config={listConfig}
          data={rows}
          loading={mode === 'loading'}
          error={mode === 'error'}
          permissions={allowed ? ['finance.amounts.view'] : []}
          onRefresh={() => setMode('data')}
          onPressItem={() => toast.info(t('gallery.itemPressed'))}
        />
      </View>
    </View>
  );
}
