import type { Activity, ApprovalRequest, AppNotification, TimeRecord, WorkspaceData } from '@/types';
import { fromKey, rangeKeys, shiftKey, toKey, weekStartOf } from '@/utils/date';
import { hash } from '@/utils/misc';
import { departments } from './departments';
import { employees } from './employees';
import { buildProjects } from './projects';
import { generateDay } from './records';
import { l } from './text';

export const DATA_VERSION = 1;
const HISTORY_DAYS = 84;

const ago = (now: Date, hours: number): string => new Date(now.getTime() - hours * 3_600_000).toISOString();

/** Builds the full Nixio Studio workspace relative to the moment of first use. */
export function buildSeed(now: Date): WorkspaceData {
  const today = toKey(now);
  const thisWeek = weekStartOf(today);
  const lastWeek = shiftKey(thisWeek, -7);

  // The signed-in person always starts on a working day, whatever day the demo is opened.
  const weekday = now.getDay();
  const team = employees.map((e) => ({ ...e, workDays: [...e.workDays] }));
  if (weekday === 6) team[0].workDays = [2, 3, 4, 5, 6];
  if (weekday === 0) team[0].workDays = [0, 1, 2, 3, 4];

  const data: WorkspaceData = {
    version: DATA_VERSION,
    generatedThrough: today,
    currentUserId: 'e01',
    organization: {
      name: 'Nixio Studio', legalName: 'Nixio Studio Ltda.',
      industry: l('Digital product studio', 'Estúdio de produtos digitais', 'Estudio de productos digitales'),
      website: 'nixiostudio.example', address: 'Rua das Oficinas, 240 — São Paulo', logo: null,
      start: 540, end: 1080, workDays: [1, 2, 3, 4, 5],
      rules: { breakMinutes: 60, toleranceMinutes: 10, maxDailyHours: 10, minRestHours: 11, overtimeApproval: true },
    },
    departments, employees: team, records: [],
    leaves: [
      { id: 'l1', employeeId: 'e09', from: shiftKey(today, -4), to: shiftKey(today, 9), kind: 'vacation' },
      { id: 'l2', employeeId: 'e20', from: shiftKey(today, -2), to: shiftKey(today, 5), kind: 'vacation' },
      { id: 'l3', employeeId: 'e17', from: shiftKey(today, -23), to: shiftKey(today, -21), kind: 'sick' },
      { id: 'l4', employeeId: 'e12', from: shiftKey(today, -48), to: shiftKey(today, -39), kind: 'vacation' },
      { id: 'l5', employeeId: 'e22', from: shiftKey(today, 12), to: shiftKey(today, 21), kind: 'vacation' },
    ],
    shiftOverrides: {}, requests: [], timesheets: {},
    projects: buildProjects(today), projectEntries: [], activities: [], notifications: [],
  };

  data.records = rangeKeys(shiftKey(today, -HISTORY_DAYS), today)
    .flatMap((date) => generateDay(data, date, date === today ? [data.currentUserId] : []));

  // Upcoming changes to the regular pattern, including a few that break the rules on purpose.
  const plan = data.shiftOverrides;
  plan[`e18|${shiftKey(today, 1)}`] = [{ id: 's1', start: 420, end: 960 }, { id: 's2', start: 900, end: 1200, note: l('Covers the evening queue', 'Cobre a fila da noite', 'Cubre la cola de la noche') }];
  plan[`e15|${shiftKey(today, 2)}`] = [{ id: 's3', start: 420, end: 960, note: l('Release window', 'Janela de publicação', 'Ventana de publicación') }];
  plan[`e15|${shiftKey(today, 1)}`] = [{ id: 's7', start: 780, end: 1320 }];
  plan[`e20|${shiftKey(today, 3)}`] = [{ id: 's4', start: 540, end: 1080, note: l('Quarterly client review', 'Revisão trimestral do cliente', 'Revisión trimestral del cliente') }];
  plan[`e10|${shiftKey(today, 2)}`] = [{ id: 's5', start: 420, end: 1140, note: l('Infrastructure migration', 'Migração de infraestrutura', 'Migración de infraestructura') }];
  plan[`e24|${shiftKey(today, 1)}`] = [];
  plan[`e07|${shiftKey(today, 3)}`] = [{ id: 's6', start: 600, end: 1140, note: l('Client workshop', 'Workshop com cliente', 'Taller con cliente') }];

  data.requests = buildRequests(data, now);
  data.projectEntries = [
    { id: 'pe1', projectId: 'p07', employeeId: 'e08', date: shiftKey(today, -3), minutes: 150, note: l('Research plan draft', 'Rascunho do plano de pesquisa', 'Borrador del plan de investigación') },
    { id: 'pe2', projectId: 'p07', employeeId: 'e02', date: shiftKey(today, -2), minutes: 90, note: l('Scope review with the client', 'Revisão de escopo com o cliente', 'Revisión de alcance con el cliente') },
    { id: 'pe3', projectId: 'p06', employeeId: 'e21', date: shiftKey(today, -9), minutes: 240, note: l('Field mapping with the provider', 'Mapeamento de campos com o provedor', 'Mapeo de campos con el proveedor') },
    { id: 'pe4', projectId: 'p06', employeeId: 'e05', date: shiftKey(today, -11), minutes: 120, note: l('Compliance checklist', 'Checklist de conformidade', 'Lista de cumplimiento') },
    { id: 'pe5', projectId: 'p01', employeeId: 'e01', date: shiftKey(today, -1), minutes: 60, note: l('Steering meeting', 'Reunião de acompanhamento', 'Reunión de seguimiento') },
  ];

  for (let week = 1; week <= 12; week++) {
    const start = shiftKey(thisWeek, -7 * week);
    for (const employee of team) {
      const pick = hash(employee.id + start) % 10;
      if (week === 1 && pick < 6) continue;
      if (week === 1 && employee.id === 'e24') continue;
      data.timesheets[`${employee.id}|${start}`] = { status: 'approved', decidedAt: ago(now, week * 168 - 60) };
    }
  }
  data.timesheets[`e19|${lastWeek}`] = {
    status: 'rejected', decidedAt: ago(now, 26),
    note: l('Thursday is missing the break. Please correct it and resubmit.', 'Falta o intervalo de quinta-feira. Corrija e reenvie.', 'Falta la pausa del jueves. Corrígela y vuelve a enviarla.'),
  };

  data.activities = buildActivities(now);
  data.notifications = buildNotifications(now, data);
  return data;
}

function buildRequests(data: WorkspaceData, now: Date): ApprovalRequest[] {
  const today = toKey(now);
  const recent = data.records.filter((r) => r.date < today && r.date >= shiftKey(today, -21)).sort((a, b) => b.date.localeCompare(a.date));
  const broken = recent.filter((r) => r.in === null || r.out === null);
  const seen = new Set<string>(broken.map((r) => r.employeeId));
  const regular = recent.filter((r) => r.in !== null && r.out !== null && r.employeeId !== data.currentUserId && !seen.has(r.employeeId) && !!seen.add(r.employeeId));
  const picks: TimeRecord[] = [...broken.slice(0, 3), ...regular].slice(0, 5);

  const reasons = [
    l('Forgot to register the punch when leaving for a client visit.', 'Esqueci de registrar o ponto ao sair para uma visita ao cliente.', 'Olvidé registrar el fichaje al salir a una visita con el cliente.'),
    l('The device was offline when I finished the day.', 'O dispositivo estava sem conexão quando encerrei o dia.', 'El dispositivo estaba sin conexión cuando terminé el día.'),
    l('Started earlier for a call with the Madrid team.', 'Comecei mais cedo por uma chamada com a equipe de Madri.', 'Empecé antes por una llamada con el equipo de Madrid.'),
    l('Stayed later to finish the handover notes.', 'Fiquei até mais tarde para concluir as notas de passagem.', 'Me quedé más tarde para terminar las notas de traspaso.'),
    l('Registered the entry after the morning meeting.', 'Registrei a entrada só depois da reunião da manhã.', 'Registré la entrada después de la reunión de la mañana.'),
  ];
  const shiftOf = (id: string) => data.employees.find((e) => e.id === id)!;
  const adjustments = picks.map((record, i): ApprovalRequest => ({
    id: `q${i + 1}`, kind: 'adjustment', employeeId: record.employeeId, status: 'pending',
    createdAt: new Date(Math.min(now.getTime() - (i + 1) * 5_400_000, fromKey(shiftKey(record.date, 1)).getTime() + 9.5 * 3_600_000 + i * 1_260_000)).toISOString(),
    date: record.date,
    in: record.in ?? shiftOf(record.employeeId).start,
    out: record.out === null ? shiftOf(record.employeeId).end + 6 : record.in === null ? record.out : record.out + 25,
    reason: reasons[i],
  }));

  return [
    ...adjustments,
    { id: 'q6', kind: 'overtime', employeeId: 'e10', status: 'pending', createdAt: ago(now, 7), date: shiftKey(today, 2), minutes: 120, reason: l('Infrastructure migration outside business hours.', 'Migração de infraestrutura fora do horário comercial.', 'Migración de infraestructura fuera del horario laboral.') },
    { id: 'q7', kind: 'overtime', employeeId: 'e16', status: 'pending', createdAt: ago(now, 21), date: shiftKey(today, 4), minutes: 90, reason: l('Harbor release preparation.', 'Preparação da entrega do Harbor.', 'Preparación de la entrega de Harbor.') },
    { id: 'q8', kind: 'leave', employeeId: 'e13', status: 'pending', createdAt: ago(now, 29), from: shiftKey(today, 24), to: shiftKey(today, 33), leaveKind: 'vacation', reason: l('Family trip planned since March.', 'Viagem em família planejada desde março.', 'Viaje familiar planeado desde marzo.') },
    { id: 'q9', kind: 'leave', employeeId: 'e23', status: 'pending', createdAt: ago(now, 33), from: shiftKey(today, 6), to: shiftKey(today, 6), leaveKind: 'personal', reason: l('Moving to a new apartment.', 'Mudança de apartamento.', 'Mudanza de apartamento.') },
    { id: 'q10', kind: 'leave', employeeId: 'e19', status: 'pending', createdAt: ago(now, 50), from: shiftKey(today, 15), to: shiftKey(today, 19), leaveKind: 'vacation', reason: l('Remaining vacation days for this year.', 'Dias de férias restantes deste ano.', 'Días de vacaciones restantes de este año.') },
    { id: 'q11', kind: 'leave', employeeId: 'e20', status: 'approved', createdAt: ago(now, 340), decidedAt: ago(now, 310), from: shiftKey(today, -2), to: shiftKey(today, 5), leaveKind: 'vacation', reason: l('Annual vacation.', 'Férias anuais.', 'Vacaciones anuales.') },
    { id: 'q12', kind: 'overtime', employeeId: 'e24', status: 'rejected', createdAt: ago(now, 120), decidedAt: ago(now, 98), date: shiftKey(today, -4), minutes: 180, decisionNote: l('Campaign moved to next week.', 'Campanha adiada para a próxima semana.', 'La campaña pasó a la próxima semana.'), reason: l('Campaign launch support.', 'Suporte ao lançamento da campanha.', 'Apoyo al lanzamiento de la campaña.') },
  ];
}

function buildActivities(now: Date): Activity[] {
  const rows: [Activity['type'], number, string, Activity['target']?][] = [
    ['overtimeRequested', 7, 'e10'],
    ['scheduleUpdated', 11, 'e04', 'Yasmin Haddad'],
    ['timesheetApproved', 14, 'e01', 'Rafael Quintana'],
    ['overtimeRequested', 21, 'e16'],
    ['timesheetRejected', 26, 'e01', 'Bruno Salgado'],
    ['leaveRequested', 29, 'e13'],
    ['leaveRequested', 33, 'e23'],
    ['projectCreated', 46, 'e08', l('Verde Retail Discovery', 'Discovery Varejo Verde', 'Discovery Retail Verde')],
    ['leaveRequested', 50, 'e19'],
    ['projectUpdated', 72, 'e05', l('Payroll Integration', 'Integração da Folha', 'Integración de Nómina')],
    ['requestRejected', 98, 'e01', 'Igor Castellani'],
    ['requestApproved', 310, 'e01', 'Elena Marchetti'],
  ];
  return rows.map(([type, hours, employeeId, target], i) => ({ id: `a${i + 1}`, type, at: ago(now, hours), employeeId, target }));
}

function buildNotifications(now: Date, data: WorkspaceData): AppNotification[] {
  const name = (id: string) => data.employees.find((e) => e.id === id)!.name;
  const adjust = data.requests[0];
  const rows: Omit<AppNotification, 'id'>[] = [
    { type: 'approvals', message: 'requestReceived', target: name(adjust.employeeId), at: adjust.createdAt, read: false, link: '/timesheets?tab=requests' },
    { type: 'schedule', message: 'conflict', target: name('e18'), at: ago(now, 11), read: false, link: '/schedule' },
    { type: 'projects', message: 'deadline', target: data.projects[2].name, at: ago(now, 16), read: false, link: '/projects/p03' },
    { type: 'timesheets', message: 'timesheetsReady', target: '', at: ago(now, 30), read: true, link: '/timesheets' },
    { type: 'approvals', message: 'requestReceived', target: name('e13'), at: ago(now, 29), read: true, link: '/timesheets?tab=requests' },
  ];
  return rows.sort((a, b) => b.at.localeCompare(a.at)).map((row, i) => ({ id: `n${i + 1}`, ...row }));
}
