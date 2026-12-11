import type { ReactNode } from 'react';
import type { WorkspaceRole } from '@scalelink/shared';
import { usePermission } from '../hooks/permissions';
import { ErrorState } from './common';
export function RoleBoundary({ minimum, children }: { minimum: WorkspaceRole; children: ReactNode }) {
  const allowed = usePermission(minimum);
  return allowed ? (
    <>{children}</>
  ) : (
    <ErrorState error={new Error('Your workspace role does not grant access to this section.')} />
  );
}
