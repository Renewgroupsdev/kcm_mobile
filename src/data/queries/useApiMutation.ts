import { QueryKey, useMutation, useQueryClient } from '@tanstack/react-query';

/** Mutation that invalidates the given key prefixes on success (e.g. [['fundInbox'], ['fund', id]]). */
export function useApiMutation<TVars, TData>(fn: (vars: TVars) => Promise<TData>, invalidate: QueryKey[] | ((data: TData, vars: TVars) => QueryKey[]) = []) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (data, vars) => {
      const keys = typeof invalidate === 'function' ? invalidate(data, vars) : invalidate;
      return Promise.all(keys.map(queryKey => qc.invalidateQueries({ queryKey })));
    },
  });
}
