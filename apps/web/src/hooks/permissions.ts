import { roleRank, type WorkspaceRole } from '@scalelink/shared';
import { useMe } from './data';
import { useApp } from '../stores/app';
export function usePermission(minimum: WorkspaceRole = 'EDITOR') {
  const me = useMe();
  const workspaceId = useApp((s) => s.workspaceId);
  const role = me.data?.data.memberships.find((m) => m.workspace.id === workspaceId)?.role ?? 'VIEWER';
  return roleRank[role] >= roleRank[minimum];
}
