import type { AppFeatures } from '@/types';

export function isMultiRoleWorkflowEnabled(): boolean {
  const raw = (process.env.MULTI_ROLE_WORKFLOW || 'false').trim().toLowerCase();
  return raw === 'true' || raw === '1' || raw === 'yes' || raw === 'on';
}

export function getAppFeatures(): AppFeatures {
  const multiRoleWorkflow = isMultiRoleWorkflowEnabled();
  return {
    multiRoleWorkflow,
    readerEngagementEnabled: !multiRoleWorkflow,
    workflowMode: multiRoleWorkflow ? 'multi-role-4' : 'solo-admin-reader-2',
  };
}
