import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/core/api';
import { navigateTo, SCREEN, useAppNavigation } from '@/core/navigation';
import { hapticSuccess } from '@/core/services/camera';
import { toast } from '@/core/ui/toastStore';
import { nowISO } from '@/core/utils/date';
import { useDecideMovement, useMovement } from '@/data/queries';
import { ewayHoursLeft } from '@/domain/rules';
import { DecisionAction } from '@/components/approval';

export function useMovementDetailViewModel(id: string) {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const q = useMovement(id);
  const decide = useDecideMovement();
  const [sheet, setSheet] = useState(false);
  const [viewer, setViewer] = useState<string | undefined>();
  const m = q.data;
  const submit = useCallback(async (action: DecisionAction, remark: string) => {
    try {
      await decide.mutateAsync({ id, action, remark: remark || undefined });
      hapticSuccess();
      toast.success(t(action === 'APPROVE' ? 'approval.approved' : 'approval.rejected'));
      setSheet(false);
    } catch (e) {
      toast.error(t(e instanceof ApiError ? e.messageKey : 'error.unknown'));
    }
  }, [decide, id, t]);
  return {
    m, hoursLeft: m?.ewayValidUntil ? ewayHoursLeft(m.ewayValidUntil, nowISO()) : null, sheet, openSheet: () => setSheet(true), closeSheet: () => setSheet(false), submit, submitting: decide.isPending,
    viewer, openViewer: setViewer, closeViewer: () => setViewer(undefined),
    confirmArrival: () => navigateTo(SCREEN.movementArrival, { id }),
    loading: q.isLoading, error: q.isError, refetch: q.refetch, goBack: nav.goBack,
  };
}
