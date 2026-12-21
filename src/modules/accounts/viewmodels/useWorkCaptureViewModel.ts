import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError, useOutboxStore } from '@/core/api';
import { navigateTo, SCREEN, useAppNavigation } from '@/core/navigation';
import { hapticSuccess, pickPhoto, useLiveCamera } from '@/core/services/camera';
import { persistFile } from '@/core/services/files';
import { getCurrentPosition, isInsidePolygon } from '@/core/services/location';
import { toast } from '@/core/ui/toastStore';
import { uuid } from '@/core/utils/id';
import { istDate, nowISO } from '@/core/utils/date';
import { useAppConfigQuery, useAssignments, useEndWork, useStartWork } from '@/data/queries';
import { Photo } from '@/domain/models';
import { overlayPending } from './workState';

export type CaptureMode = 'START' | 'END';
export interface CaptureParams { assignmentId: string; mode: CaptureMode }

/** START / END proof-photo flow: live camera -> preview -> submit (queued when offline). */
export function useWorkCaptureViewModel({ assignmentId, mode }: CaptureParams) {
  const { t } = useTranslation();
  const nav = useAppNavigation();
  const cam = useLiveCamera();
  const outbox = useOutboxStore(s => s.items);
  const config = useAppConfigQuery();
  const list = useAssignments(istDate());
  const start = useStartWork();
  const end = useEndWork();

  const assignment = useMemo(() => overlayPending(list.data ?? [], outbox).find(a => a.id === assignmentId), [list.data, outbox, assignmentId]);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [locationOk, setLocationOk] = useState<boolean | null>(null);
  const [outsideSite, setOutsideSite] = useState(false);
  const [remark, setRemark] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!cam.hasPermission && cam.canAsk) {
      cam.requestPermission();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Stores the photo (copy to documents), stamps time + GPS, checks the site boundary. */
  const accept = useCallback(async (uri: string) => {
    setBusy(true);
    try {
      const saved = await persistFile(uri.startsWith('file://') ? uri : `file://${uri}`, 'worklog');
      const capturedAt = nowISO();
      const pos = await getCurrentPosition();
      setLocationOk(!!pos);
      setOutsideSite(!!pos && !!assignment?.site?.boundary && !isInsidePolygon(pos, assignment.site.boundary));
      setPhoto({ uri: saved, capturedAt, lat: pos?.lat, lng: pos?.lng });
    } finally {
      setBusy(false);
    }
  }, [assignment]);

  const capture = useCallback(async () => accept(await cam.takePhoto()), [cam, accept]);
  /** Only when AppConfig.worklog.allowGallery is true (default false: proof must be live). */
  const gallery = useCallback(async () => {
    const p = await pickPhoto();
    if (p) {
      await accept(p.uri);
    }
  }, [accept]);
  const retake = useCallback(() => setPhoto(null), []);

  const submit = useCallback(async () => {
    if (!photo || !assignment) {
      return;
    }
    setBusy(true);
    try {
      const res = mode === 'START'
        ? await start.mutateAsync({ logId: uuid(), assignmentId, photo, outsideSite })
        : await end.mutateAsync({ assignmentId, logId: assignment.log?.id ?? '', photo, remark: remark.trim() || undefined, outsideSite });
      hapticSuccess();
      toast.success(res.queued ? t('worklog.savedOffline') : t(mode === 'START' ? 'worklog.startedToast' : 'worklog.endedToast'));
      nav.goBack();
      if (mode === 'END' && !res.queued) {
        navigateTo(SCREEN.workSummary, { id: assignmentId });
      }
    } catch (e) {
      toast.error(t(e instanceof ApiError ? e.messageKey : 'error.unknown'));
    } finally {
      setBusy(false);
    }
  }, [photo, assignment, mode, start, end, assignmentId, outsideSite, remark, t, nav]);

  return {
    cam, assignment, mode, photo, locationOk, outsideSite, remark, setRemark, busy,
    allowGallery: config.data?.worklog.allowGallery === true,
    capture, gallery, retake, submit, close: nav.goBack,
  };
}
