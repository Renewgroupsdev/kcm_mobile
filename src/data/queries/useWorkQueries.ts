import { useQuery, useQueryClient } from '@tanstack/react-query';
import { EndWorkInput, repositories as r, StartWorkInput, WriteResult } from '@/data/repositories';
import { WorkLog } from '@/domain/models';
import { AssignmentView } from '@/domain/models/views';
import { qk } from './queryKeys';
import { useApiMutation } from './useApiMutation';

export const useAssignments = (date?: string) => useQuery({ queryKey: qk.assignments(date), queryFn: () => r.work.myAssignments(date) });
export const useAssignment = (id: string) => useQuery({ queryKey: qk.assignment(id), queryFn: () => r.work.assignment(id), enabled: !!id });
export const useWorkLogs = (p: { vehicleId?: string; from?: string; to?: string }) => useQuery({ queryKey: qk.workLogs(p), queryFn: () => r.work.logs(p) });

const workKeys = () => [['assignments'], ['assignment'], ['workLogs'], ['widget'], ['badges']];

/** Patches the cached assignment lists so the card flips STARTED / COMPLETED at once (also when the write is only queued). */
function usePatchAssignment() {
  const qc = useQueryClient();
  return (assignmentId: string, patch: (a: AssignmentView) => AssignmentView) =>
    qc.setQueriesData<AssignmentView[]>({ queryKey: ['assignments'] }, old => old?.map(a => (a.id === assignmentId ? patch(a) : a)));
}

const fakeLog = (i: StartWorkInput, res: WriteResult<WorkLog>): WorkLog =>
  res.queued
    ? { id: i.logId, assignmentId: i.assignmentId, employeeId: '', vehicleId: '', siteId: '', startPhoto: i.photo, startTime: i.photo.capturedAt, outsideSite: i.outsideSite }
    : res.data;

export const useStartWork = () => {
  const patch = usePatchAssignment();
  const m = useApiMutation(async (i: StartWorkInput) => ({ i, res: await r.work.startWork(i) }), out => (out.res.queued ? [] : workKeys()));
  return {
    ...m,
    mutateAsync: async (i: StartWorkInput) => {
      const out = await m.mutateAsync(i);
      patch(i.assignmentId, a => ({ ...a, status: 'STARTED', log: fakeLog(i, out.res) }));
      return out.res;
    },
  };
};

export const useEndWork = () => {
  const patch = usePatchAssignment();
  const m = useApiMutation(async (i: EndWorkInput & { assignmentId: string }) => ({ i, res: await r.work.endWork(i) }), out => (out.res.queued ? [] : workKeys()));
  return {
    ...m,
    mutateAsync: async (i: EndWorkInput & { assignmentId: string }) => {
      const out = await m.mutateAsync(i);
      patch(i.assignmentId, a => ({
        ...a,
        status: 'COMPLETED',
        log: out.res.queued ? (a.log ? { ...a.log, endPhoto: i.photo, endTime: i.photo.capturedAt, remark: i.remark } : null) : out.res.data,
      }));
      return out.res;
    },
  };
};
