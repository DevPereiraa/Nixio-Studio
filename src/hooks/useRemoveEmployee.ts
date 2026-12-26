import type { Employee } from '@/types';
import { useFeedback } from '@/contexts/FeedbackContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';

/** Confirms and removes a person. Resolves to whether it happened. */
export function useRemoveEmployee() {
  const { t } = usePreferences();
  const { actions } = useWorkspace();
  const { confirm, toast } = useFeedback();
  return async (employee: Employee): Promise<boolean> => {
    const ok = await confirm({ title: t('team.removeTitle', { name: employee.name }), body: t('team.removeBody'), confirmLabel: t('common.remove') });
    if (!ok) return false;
    actions.removeEmployee(employee.id);
    toast(t('team.removed', { name: employee.name }), undefined, 'info');
    return true;
  };
}
