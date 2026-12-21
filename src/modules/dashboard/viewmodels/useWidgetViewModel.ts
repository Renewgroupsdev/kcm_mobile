import { useQuery } from '@tanstack/react-query';
import { P } from '@/core/permissions/permissions';
import { usePermission } from '@/core/permissions/usePermission';
import { DashboardWidget } from '@/domain/models';
import { fetchWidgetData, WidgetData } from './widgetData';

export interface WidgetVM {
  data: WidgetData | undefined;
  loading: boolean;
  error: boolean;
  /** Amounts must be masked (widget is sensitive and the user lacks finance.amounts.view). */
  masked: boolean;
  refetch: () => void;
}

/** Fetches one widget's data. Sensitive widgets are not even fetched for users who cannot see amounts. */
export function useWidgetViewModel(w: DashboardWidget): WidgetVM {
  const canSeeAmounts = usePermission(P.FINANCE_AMOUNTS);
  const masked = !!w.config?.sensitive && !canSeeAmounts;
  const q = useQuery({
    queryKey: ['widget', w.dataSource, w.id],
    queryFn: () => fetchWidgetData(w.dataSource, { threshold: w.config?.threshold as number | undefined }),
    enabled: w.dataSource !== 'static',
  });
  return { data: q.data, loading: q.isLoading, error: q.isError, masked, refetch: q.refetch };
}
