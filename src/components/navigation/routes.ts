import { Building2, CalendarDays, ChartNoAxesColumn, ClipboardCheck, Clock3, FolderKanban, LayoutGrid, SlidersHorizontal, TableProperties, UsersRound, type LucideIcon } from 'lucide-react';
import type { MessageKey } from '@/i18n';

export interface RouteItem { path: string; label: MessageKey; icon: LucideIcon }
export const routeGroups: { label: MessageKey; items: RouteItem[] }[] = [
  { label: 'nav.workspace', items: [
    { path: '/', label: 'nav.overview', icon: LayoutGrid },
    { path: '/my-time', label: 'nav.myTime', icon: Clock3 },
    { path: '/team', label: 'nav.team', icon: UsersRound },
    { path: '/schedule', label: 'nav.schedule', icon: CalendarDays },
  ] },
  { label: 'nav.management', items: [
    { path: '/time-tracking', label: 'nav.timeTracking', icon: TableProperties },
    { path: '/timesheets', label: 'nav.timesheets', icon: ClipboardCheck },
    { path: '/projects', label: 'nav.projects', icon: FolderKanban },
    { path: '/reports', label: 'nav.reports', icon: ChartNoAxesColumn },
  ] },
  { label: 'nav.administration', items: [
    { path: '/organization', label: 'nav.organization', icon: Building2 },
    { path: '/settings', label: 'nav.settings', icon: SlidersHorizontal },
  ] },
];
export const routes = routeGroups.flatMap((g) => g.items);
