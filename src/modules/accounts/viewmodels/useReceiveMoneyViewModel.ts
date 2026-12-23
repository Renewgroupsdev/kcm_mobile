import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/core/api';
import { usePermission } from '@/core/permissions';
import { P } from '@/core/permissions/permissions';
import { hapticSuccess } from '@/core/services/camera';
import { toast } from '@/core/ui/toastStore';
import { useAdvanceGivers, useReceiveMoney } from '@/data/queries';

/** "Received money" sheet on the expense screen: money handed over by management adds to the in-hand amount. */
export function useReceiveMoneyViewModel() {
  const { t } = useTranslation();
  const can = usePermission(P.ADVANCE_RECEIVE);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState<number | undefined>();
  const [givenBy, setGivenBy] = useState('');
  const [error, setError] = useState<string | null>(null);
  const givers = useAdvanceGivers(can && open);
  const save = useReceiveMoney();
  const options = useMemo(() => (givers.data ?? []).map(g => ({ value: g.id, label: g.designation ? `${g.name} - ${g.designation}` : g.name })), [givers.data]);

  const close = useCallback(() => { setOpen(false); setError(null); }, []);
  const submit = useCallback(async () => {
    setError(null);
    if (!amount || amount <= 0) {
      return setError(t('validation.required'));
    }
    if (!givenBy) {
      return setError(t('expense.pickGiver'));
    }
    try {
      await save.mutateAsync({ amount, givenBy });
      hapticSuccess();
      toast.success(t('expense.receiveSaved'));
      setAmount(undefined); setGivenBy(''); setOpen(false);
    } catch (e) {
      setError(e instanceof ApiError ? t(e.messageKey) : t('error.unknown'));
    }
  }, [amount, givenBy, save, t]);

  return { can, open, show: () => setOpen(true), close, amount, setAmount, givenBy, setGivenBy, options, error, saving: save.isPending, loading: givers.isLoading, submit };
}
