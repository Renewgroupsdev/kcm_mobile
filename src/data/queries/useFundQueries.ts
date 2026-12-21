import { useQuery } from '@tanstack/react-query';
import { Photo } from '@/domain/models';
import { ApprovalKind, ApprovalSegment } from '@/domain/models/views';
import { GadarInput, repositories as r } from '@/data/repositories';
import { qk } from './queryKeys';
import { useApiMutation } from './useApiMutation';

export const useFundInbox = () => useQuery({ queryKey: qk.fundInbox, queryFn: () => r.fund.inbox() });
export const useApprovals = (segment: ApprovalSegment, type?: ApprovalKind) => useQuery({ queryKey: qk.approvals(segment, type), queryFn: () => r.fund.approvals(segment, type) });
export const useWorkflow = (id: string) => useQuery({ queryKey: qk.workflow(id), queryFn: () => r.fund.workflow(id), staleTime: 10 * 60_000 });
export const useFundRequest = (id: string) => useQuery({ queryKey: qk.fund(id), queryFn: () => r.fund.get(id), enabled: !!id });
export const useDecideFund = () =>
  useApiMutation((v: { id: string; action: 'APPROVE' | 'REJECT'; remark?: string }) => r.fund.decide(v.id, v.action, v.remark), [qk.fundInbox, ['fund'], ['approvals'], ['badges'], ['widget'], qk.notifications]);

export const useMovements = (process?: 'NORMAL' | 'SPECIAL') => useQuery({ queryKey: qk.movements(process), queryFn: () => r.movement.list(process) });
export const useMovement = (id: string) => useQuery({ queryKey: qk.movement(id), queryFn: () => r.movement.get(id), enabled: !!id });
export const useDecideMovement = () =>
  useApiMutation((v: { id: string; action: 'APPROVE' | 'REJECT'; remark?: string }) => r.movement.decide(v.id, v.action, v.remark), [['movements'], ['movement'], ['approvals'], ['badges']]);
export const useConfirmArrival = () => useApiMutation((v: { id: string; photo: Photo; reason?: string }) => r.movement.confirmArrival(v.id, v.photo, v.reason), [['movements'], ['movement']]);

export const useGadars = () => useQuery({ queryKey: qk.gadars, queryFn: () => r.gadar.gadars() });
export const useGadarSummary = () => useQuery({ queryKey: qk.gadarSummary, queryFn: () => r.gadar.summary() });
export const useErections = () => useQuery({ queryKey: qk.erections, queryFn: () => r.gadar.erections() });
export const useAddErection = () => useApiMutation((v: GadarInput) => r.gadar.addErection(v), [qk.erections, qk.gadarSummary]);
export const useUpdateErection = () => useApiMutation((v: { id: string; input: GadarInput }) => r.gadar.updateErection(v.id, v.input), [qk.erections]);
