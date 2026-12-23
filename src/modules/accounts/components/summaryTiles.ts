import { TFunction } from 'i18next';
import { SummaryTile } from './AnalysisParts';

/** The small tiles under the total: entries, daily average, biggest day (day view: entries and biggest entry is not needed, just entries). */
export function summaryTiles(vm: { mode: string; count: number; average: number; best: { date: string; total: number } }, t: TFunction): SummaryTile[] {
  const tiles: SummaryTile[] = [{ label: t('spend.entries'), text: String(vm.count) }];
  if (vm.mode !== 'DAY') {
    tiles.push({ label: t('spend.dailyAvg'), paise: vm.average }, { label: t('spend.highest'), paise: vm.best.total });
  }
  return tiles;
}
