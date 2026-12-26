import type { Project } from '@/types';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { daysBetween } from '@/utils/date';

/** Deadline in words: days left, overdue or delivered. */
export function useDeadline() {
  const { t } = usePreferences();
  const { view } = useWorkspace();
  return (project: Project): string => {
    if (project.status === 'completed') return t('projects.delivered');
    const days = daysBetween(view.today, project.dueDate);
    return days === 0 ? t('projects.dueToday') : t(days > 0 ? 'projects.dueIn' : 'projects.overdue', { n: Math.abs(days) });
  };
}
