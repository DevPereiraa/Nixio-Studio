import type { DateKey, TimeRecord, WorkspaceData } from '@/types';
import { WorkspaceView } from '@/services/workspaceView';
import { fromKey } from '@/utils/date';
import { between, hash } from '@/utils/misc';

/**
 * Generates one working day for the whole company from the schedule in force.
 * Output depends only on the date and the roster, so it is repeatable.
 */
export function generateDay(data: WorkspaceData, date: DateKey, skip: string[] = []): TimeRecord[] {
  const view = new WorkspaceView(data, fromKey(date));
  const roster = data.employees
    .filter((e) => !skip.includes(e.id) && view.shiftsOn(e, date).length > 0 && !view.leaveOn(e.id, date))
    .sort((a, b) => hash(a.id + date) - hash(b.id + date));
  const absentRank = roster.length > 8 && hash(date) % 3 !== 0 ? 0 : -1;
  const activeProjects = data.projects.filter((p) => p.status === 'active');

  return roster.flatMap((employee, rank): TimeRecord[] => {
    if (rank === absentRank && employee.id !== data.currentUserId) return [];
    const seed = employee.id + date;
    const shifts = view.shiftsOn(employee, date);
    const start = Math.min(...shifts.map((s) => s.start));
    const end = Math.max(...shifts.map((s) => s.end));
    const late = rank === 1 || (rank === 2 && roster.length > 14);
    const entry = late ? start + between(`${seed}l`, 14, 46) : start + between(`${seed}i`, -9, 7);
    const long = hash(`${seed}o`) % 7 === 0;
    const exit = end + (long ? between(`${seed}x`, 40, 105) : between(`${seed}e`, -16, 14));
    const lunch = start + between(`${seed}b`, 185, 265);
    const pause = lunch + between(`${seed}d`, 50, 66);
    const breaks = [{ start: lunch, end: pause }];
    if (hash(`${seed}c`) % 3 === 0) {
      const coffee = pause + between(`${seed}f`, 80, 130);
      breaks.push({ start: coffee, end: coffee + between(`${seed}g`, 9, 16) });
    }
    const mine = activeProjects.filter((p) => p.memberIds.includes(employee.id));
    const anomaly = rank === 3 ? hash(`${date}a`) % 9 : -1;
    return [{
      id: `r_${employee.id}_${date}`, employeeId: employee.id, date,
      in: anomaly === 1 ? null : entry,
      out: anomaly === 0 || anomaly === 2 ? null : exit,
      breaks,
      projectId: mine.length ? mine[hash(`${seed}p`) % mine.length].id : null,
      simulated: true,
    }];
  });
}
