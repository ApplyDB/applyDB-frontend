import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { applicationService, templateService, userService } from '@/services';
import { useToast } from '@/components/ui/toast';
import { errorMessage } from '@/lib/utils';

export const useApplications = () =>
  useQuery({ queryKey: ['applications'], queryFn: () => applicationService.getAll() });
export const useApplication = (id: string) =>
  useQuery({ queryKey: ['applications', id], queryFn: () => applicationService.getById(id) });
export const useTemplates = () =>
  useQuery({ queryKey: ['templates'], queryFn: () => templateService.getAll() });
export const useTemplate = (id: string, enabled = true) =>
  useQuery({ queryKey: ['templates', id], queryFn: () => templateService.getById(id), enabled });
export const useStats = () =>
  useQuery({ queryKey: ['stats'], queryFn: () => userService.getDashboardStats() });
export const useActivity = () =>
  useQuery({ queryKey: ['activity'], queryFn: () => userService.getActivity() });
export const useNotifications = () =>
  useQuery({ queryKey: ['notifications'], queryFn: () => userService.getNotifications() });

/** Mutation with success/error toasts; refreshes all cached data afterwards. */
export function useSave<V, R>(fn: (vars: V) => Promise<R>, success?: string) {
  const client = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      if (success) toast(success);
      // Deleted records must not be refetched by the page that is navigating away.
      client.removeQueries({ type: 'inactive' });
      void client.invalidateQueries({ predicate: (q) => q.state.data !== undefined, refetchType: 'active' });
    },
    onError: (e) => toast(errorMessage(e), 'error'),
  });
}
