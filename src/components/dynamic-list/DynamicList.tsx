import React, { useMemo } from 'react';
import { View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useTranslation } from 'react-i18next';
import { makeStyles } from '@/core/theme';
import { formatDate } from '@/core/utils/date';
import { AmountText } from '../atoms/AmountText';
import { AppText } from '../atoms/AppText';
import { Icon, IconName } from '../atoms/Icon';
import { Skeleton } from '../atoms/Skeleton';
import { StatusPill } from '../atoms/StatusPill';
import { Card } from '../molecules/Card';
import { EmptyState } from '../molecules/EmptyState';
import { ErrorState } from '../molecules/ErrorState';
import { CellConfig, ListConfig, ListRow } from './types';

export interface DynamicListProps {
  config: ListConfig;
  data: ListRow[];
  loading?: boolean;
  error?: boolean;
  refreshing?: boolean;
  /** Permissions of the current user (from the ViewModel). */
  permissions?: string[];
  onRefresh?: () => void;
  onEndReached?: () => void;
  onPressItem?: (item: ListRow) => void;
  emptyTitle?: string;
  emptyMessage?: string;
}

type Entry = { kind: 'header'; id: string; title: string } | { kind: 'row'; id: string; row: ListRow };

const useStyles = makeStyles(t => ({
  list: { padding: t.spacing.lg },
  card: { marginBottom: t.spacing.md },
  top: { flexDirection: 'row', alignItems: 'center' },
  lead: { width: 44, height: 44, borderRadius: t.radius.md, backgroundColor: t.colors.infoBg, alignItems: 'center', justifyContent: 'center', marginRight: t.spacing.md },
  mid: { flex: 1 },
  right: { alignItems: 'flex-end', marginLeft: t.spacing.md },
  meta: { flexDirection: 'row', flexWrap: 'wrap', marginTop: t.spacing.md, paddingTop: t.spacing.md, borderTopWidth: 1, borderTopColor: t.colors.border },
  metaItem: { marginRight: t.spacing.xl, marginBottom: t.spacing.xs },
  header: { paddingTop: t.spacing.md, paddingBottom: t.spacing.sm },
  skel: { padding: t.spacing.lg },
  skelGap: { height: t.spacing.md },
}));

/** Config-driven list of cards (FlashList). Handles loading / empty / error / sections. */
export function DynamicList({
  config, data, loading, error, refreshing, permissions = [], onRefresh, onEndReached, onPressItem, emptyTitle, emptyMessage,
}: DynamicListProps) {
  const s = useStyles();
  const { t } = useTranslation();

  const entries = useMemo<Entry[]>(() => {
    if (!config.groupBy) {
      return data.map(row => ({ kind: 'row', id: row.id, row }));
    }
    const out: Entry[] = [];
    let last: string | undefined;
    for (const row of data) {
      const g = String(row[config.groupBy] ?? '');
      if (g !== last) {
        out.push({ kind: 'header', id: `h-${g}`, title: g });
        last = g;
      }
      out.push({ kind: 'row', id: row.id, row });
    }
    return out;
  }, [data, config.groupBy]);

  const allowed = (key: string) => {
    const p = config.permissionByField?.[key];
    return !p || permissions.includes(p);
  };

  const cell = (row: ListRow, c: CellConfig) => {
    const v = row[c.key];
    if (!allowed(c.key)) {
      return <AppText color="textMuted">••••</AppText>;
    }
    if (v == null || v === '') {
      return <AppText color="textMuted">—</AppText>;
    }
    switch (c.format) {
      case 'amount': return <AmountText paise={Number(v)} variant="h3" bold />;
      case 'date': return <AppText variant="bodySmall" color="textSecondary">{formatDate(String(v))}</AppText>;
      case 'status': return <StatusPill status={String(v)} label={String(v)} />;
      default: return <AppText variant="bodySmall" color="textSecondary">{String(v)}</AppText>;
    }
  };

  const icon = (row: ListRow): IconName | undefined => {
    const l = config.leadingIcon;
    if (!l) {
      return undefined;
    }
    return typeof l === 'string' ? l : l.map[String(row[l.field])];
  };

  if (loading && !data.length) {
    return (
      <View style={s.skel}>
        {[0, 1, 2, 3].map(i => (
          <View key={i}>
            <Skeleton height={88} radius={16} />
            <View style={s.skelGap} />
          </View>
        ))}
      </View>
    );
  }
  if (error && !data.length) {
    return <ErrorState onRetry={onRefresh} />;
  }

  return (
    <FlashList
      data={entries}
      keyExtractor={e => e.id}
      contentContainerStyle={s.list}
      refreshing={!!refreshing}
      onRefresh={onRefresh}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.4}
      getItemType={e => e.kind}
      ListEmptyComponent={<EmptyState title={emptyTitle} message={emptyMessage} />}
      renderItem={({ item: e }) => {
        if (e.kind === 'header') {
          return <View style={s.header}><AppText variant="h3" color="textSecondary">{e.title}</AppText></View>;
        }
        const row = e.row;
        const ic = icon(row);
        const title = allowed(config.titleField) ? String(row[config.titleField] ?? '') : '••••';
        return (
          <Card style={s.card} onPress={onPressItem ? () => onPressItem(row) : undefined} accessibilityLabel={title}>
            <View style={s.top}>
              {ic ? <View style={s.lead}><Icon name={ic} color="primary" /></View> : null}
              <View style={s.mid}>
                <AppText variant="h3" numberOfLines={1}>{title}</AppText>
                {config.subtitleField ? <AppText variant="bodySmall" color="textSecondary" numberOfLines={1}>{allowed(config.subtitleField) ? String(row[config.subtitleField] ?? '') : '••••'}</AppText> : null}
              </View>
              <View style={s.right}>
                {config.rightTopField ? cell(row, config.rightTopField) : null}
                {config.rightBottomField ? cell(row, config.rightBottomField) : null}
                {config.statusField && !config.rightTopField && !config.rightBottomField ? cell(row, { key: config.statusField, format: 'status' }) : null}
              </View>
            </View>
            {config.metaFields?.length ? (
              <View style={s.meta}>
                {config.metaFields.map(m => (
                  <View key={m.key} style={s.metaItem}>
                    <AppText variant="caption" color="textMuted">{t(m.labelKey)}</AppText>
                    {cell(row, m)}
                  </View>
                ))}
              </View>
            ) : null}
          </Card>
        );
      }}
    />
  );
}
