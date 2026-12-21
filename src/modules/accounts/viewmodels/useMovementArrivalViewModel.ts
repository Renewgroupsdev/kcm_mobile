import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError } from '@/core/api';
import { useAppNavigation } from '@/core/navigation';
import { hapticSuccess, useLiveCamera } from '@/core/services/camera';
import { persistFile } from '@/core/services/files';
import { getCurrentPosition, isInsidePolygon } from '@/core/services/location';
import { toast } from '@/core/ui/toastStore';
import { nowISO } from '@/core/utils/date';
import { useConfirmArrival, useMovement } from '@/data/queries';
import { Photo } from '@/domain/models';

/** Arrival proof: live photo + GPS. Outside the destination boundary a reason is required. */
export function useMovementArrivalViewModel(id: string) {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const cam = useLiveCamera();
  const mv = useMovement(id);
  const confirm = useConfirmArrival();
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [outside, setOutside] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!cam.hasPermission && cam.canAsk) {
      cam.requestPermission();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const capture = useCallback(async () => {
    setBusy(true);
    try {
      const path = await cam.takePhoto();
      const saved = await persistFile(path.startsWith('file://') ? path : `file://${path}`, 'movement');
      const pos = await getCurrentPosition();
      const boundary = mv.data?.destBoundary;
      setOutside(!!boundary && (!pos || !isInsidePolygon(pos, boundary)));
      setPhoto({ uri: saved, capturedAt: nowISO(), lat: pos?.lat, lng: pos?.lng });
    } finally {
      setBusy(false);
    }
  }, [cam, mv.data]);

  const submit = useCallback(async () => {
    if (!photo) {
      return;
    }
    if (outside && !reason.trim()) {
      setError(t('movement.reasonRequired'));
      return;
    }
    setError(undefined);
    try {
      await confirm.mutateAsync({ id, photo, reason: outside ? reason.trim() : undefined });
      hapticSuccess();
      toast.success(t('movement.arrivalSaved'));
      nav.goBack();
    } catch (e) {
      toast.error(t(e instanceof ApiError ? e.messageKey : 'error.unknown'));
    }
  }, [photo, outside, reason, confirm, id, t, nav]);

  return { cam, movement: mv.data, photo, outside, reason, setReason, error, busy: busy || confirm.isPending, capture, retake: () => setPhoto(null), submit, close: nav.goBack };
}
