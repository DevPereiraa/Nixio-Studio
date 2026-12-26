import { Coffee, LogIn, LogOut, Play, type LucideIcon } from 'lucide-react';
import { useFeedback } from '@/contexts/FeedbackContext';
import { usePreferences } from '@/contexts/PreferencesContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { minutesSince } from '@/utils/date';
import { breakTotal, workedTotal } from '@/services/workspaceView';
import { useFormat } from './useFormat';

export type ShiftPhase = 'idle' | 'working' | 'break' | 'done';
export interface ShiftAction { key: 'clockIn' | 'clockInAgain' | 'startBreak' | 'endBreak' | 'clockOut'; icon: LucideIcon; run: () => void }

/** State and actions of the signed-in person's day, evaluated at `now`. */
export function useMyShift(now: Date) {
  const { view, actions } = useWorkspace();
  const { t, prefs } = usePreferences();
  const { toast, confirm } = useFeedback();
  const f = useFormat();

  const me = view.me;
  const open = view.openRecord(me.id);
  const record = open ?? view.record(me.id, view.today);
  const date = record?.date ?? view.today;
  const day = view.day(me, date);
  const clock = Math.max(minutesSince(date, now), record?.in ?? 0);
  const onBreak = !!open?.breaks.some((b) => b.end === null);
  const phase: ShiftPhase = open ? (onBreak ? 'break' : 'working') : record && record.out !== null ? 'done' : 'idle';
  const worked = record ? workedTotal(record, open ? clock : null) : 0;
  const breakMinutes = record ? breakTotal(record, clock) : 0;

  const at = () => t('myTime.toastAt', { time: f.time(minutesSince(view.today, new Date())) });
  const clockIn: ShiftAction = {
    key: phase === 'done' ? 'clockInAgain' : 'clockIn', icon: LogIn,
    run: () => {
      const preset = view.project(prefs.tracking.defaultProjectId);
      actions.clockIn(preset?.id ?? null);
      toast(t('myTime.toastIn'), at());
    },
  };
  const startBreak: ShiftAction = { key: 'startBreak', icon: Coffee, run: () => { actions.startBreak(); toast(t('myTime.toastBreak'), at()); } };
  const endBreak: ShiftAction = { key: 'endBreak', icon: Play, run: () => { actions.endBreak(); toast(t('myTime.toastBack'), at()); } };
  const clockOut: ShiftAction = {
    key: 'clockOut', icon: LogOut,
    run: async () => {
      if (prefs.tracking.confirmClockOut) {
        const ok = await confirm({ title: t('myTime.confirmOutTitle'), body: t('myTime.confirmOutBody', { worked: f.duration(worked) }), confirmLabel: t('myTime.clockOut') });
        if (!ok) return;
      }
      actions.clockOut();
      toast(t('myTime.toastOut'), at());
    },
  };

  // The main button follows the natural order of the day; after the first break it offers the exit.
  const hadBreak = !!record?.breaks.length;
  const [primary, secondary]: [ShiftAction, ShiftAction | null] =
    phase === 'break' ? [endBreak, clockOut]
      : phase === 'working' ? (hadBreak ? [clockOut, startBreak] : [startBreak, clockOut])
        : [clockIn, null];

  const lastResume = record ? Math.max(record.in ?? 0, ...record.breaks.map((b) => b.end ?? b.start)) : 0;
  return { me, record, day, phase, worked, breakMinutes, expected: day.expected, primary, secondary, clock, stretch: phase === 'working' ? clock - lastResume : 0 };
}
