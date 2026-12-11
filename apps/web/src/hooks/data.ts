import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api } from '../services/api';
import { useApp } from '../stores/app';
import type { Me } from '../types';
export function useData<T>(path: string, enabled = true) {
  const workspaceId = useApp((s) => s.workspaceId);
  return useQuery({ queryKey: [workspaceId, path], queryFn: () => api.get<T>(path), enabled, retry: 1 });
}
export function useMe() {
  return useQuery({
    queryKey: ['me'],
    queryFn: () => api.get<Me>('/auth/me'),
    retry: false,
    staleTime: 60000,
  });
}
export function useAction<T = void>(action: (input: T) => Promise<unknown>, message = 'Saved') {
  const client = useQueryClient();
  return useMutation({
    mutationFn: action,
    onSuccess: () => {
      toast.success(message);
      void client.invalidateQueries();
    },
    onError: (e: Error) => toast.error(e.message),
  });
}
