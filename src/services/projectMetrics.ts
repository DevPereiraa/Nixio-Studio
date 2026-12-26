import type { Project } from '@/types';
import { daysBetween, shiftKey, weekStartOf } from '@/utils/date';
import { clamp } from '@/utils/misc';
import type { WorkspaceView } from './workspaceView';

export interface ProjectMetrics { logged: number; planned: number; used: number; elapsed: number; daysLeft: number; pace: 'onTrack' | 'ahead' | 'behind' }
export function projectMetrics(view: WorkspaceView, project: Project): ProjectMetrics {
  const logged = view.projectLogged(project);
  const planned = project.plannedHours * 60;
  const used = planned ? logged / planned : 0;
  const span = Math.max(1, daysBetween(project.startDate, project.dueDate));
  const elapsed = clamp(daysBetween(project.startDate, view.today) / span, 0, 1);
  const gap = used - elapsed;
  return { logged, planned, used, elapsed, daysLeft: daysBetween(view.today, project.dueDate), pace: gap > 0.12 ? 'ahead' : gap < -0.12 ? 'behind' : 'onTrack' };
}
export function projectWeeks(view: WorkspaceView, projectId: string, count = 12) {
  const current = weekStartOf(view.today);
  return Array.from({ length: count }, (_, i) => {
    const start = shiftKey(current, (i - count + 1) * 7);
    return { start, end: shiftKey(start, 6), minutes: view.projectMinutes(projectId, start, shiftKey(start, 6)) };
  });
}
