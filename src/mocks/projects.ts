import type { LText, Project, ProjectStatus } from '@/types';
import { shiftKey } from '@/utils/date';
import { l } from './text';

type Row = [id: string, code: string, name: LText, description: LText, lead: string, members: string[], startOffset: number, dueOffset: number, status: ProjectStatus, planned: number, carried: number];

const rows: Row[] = [
  ['p01', 'ATL', l('Atlas Banking App', 'App Bancário Atlas', 'App Bancaria Atlas'), l('New mobile banking experience for a regional credit union.', 'Nova experiência de banco móvel para uma cooperativa de crédito regional.', 'Nueva experiencia de banca móvil para una cooperativa de crédito regional.'), 'e03', ['e03', 'e07', 'e10', 'e13', 'e14'], -150, 48, 'active', 4000, 900],
  ['p02', 'MRD', l('Meridian Design System', 'Design System Meridian', 'Sistema de Diseño Meridian'), l('Shared component library and guidelines across four client products.', 'Biblioteca de componentes e diretrizes para quatro produtos do cliente.', 'Biblioteca de componentes y pautas para cuatro productos del cliente.'), 'e02', ['e02', 'e09', 'e12'], -110, 26, 'active', 2100, 260],
  ['p03', 'HRB', l('Harbor Logistics Portal', 'Portal Logístico Harbor', 'Portal Logístico Harbor'), l('Tracking portal for port operators, carriers and customs agents.', 'Portal de rastreio para operadores portuários, transportadoras e despachantes.', 'Portal de seguimiento para operadores portuarios, transportistas y agentes de aduana.'), 'e10', ['e08', 'e11', 'e15', 'e16'], -95, 12, 'active', 2700, 480],
  ['p04', 'SUP', l('Client Support Desk', 'Central de Suporte ao Cliente', 'Mesa de Soporte al Cliente'), l('Ongoing support coverage for retained clients, seven days a week.', 'Cobertura contínua de suporte para clientes recorrentes, sete dias por semana.', 'Cobertura continua de soporte para clientes recurrentes, siete días a la semana.'), 'e04', ['e04', 'e17', 'e18', 'e19', 'e20'], -210, 120, 'active', 5200, 1700],
  ['p05', 'BRD', l('Studio Brand Refresh', 'Renovação da Marca', 'Renovación de Marca'), l('Updated positioning, website and launch campaign for Nixio Studio.', 'Novo posicionamento, site e campanha de lançamento do Nixio Studio.', 'Nuevo posicionamiento, sitio web y campaña de lanzamiento de Nixio Studio.'), 'e06', ['e06', 'e23', 'e24'], -70, 34, 'active', 2100, 60],
  ['p06', 'PAY', l('Payroll Integration', 'Integração da Folha', 'Integración de Nómina'), l('Connects approved timesheets to the external payroll provider.', 'Conecta as folhas de ponto aprovadas ao provedor externo de pagamento.', 'Conecta las hojas de tiempo aprobadas con el proveedor externo de nómina.'), 'e05', ['e05', 'e21', 'e22'], -84, 61, 'onHold', 1400, 40],
  ['p07', 'VRD', l('Verde Retail Discovery', 'Discovery Varejo Verde', 'Discovery Retail Verde'), l('Field research and service blueprint for a grocery chain.', 'Pesquisa de campo e blueprint de serviço para uma rede de supermercados.', 'Investigación de campo y blueprint de servicio para una cadena de supermercados.'), 'e08', ['e02', 'e08', 'e16'], 9, 82, 'planning', 640, 0],
  ['p08', 'LUM', l('Lumen Annual Report', 'Relatório Anual Lumen', 'Informe Anual Lumen'), l('Interactive annual report for an energy distributor.', 'Relatório anual interativo para uma distribuidora de energia.', 'Informe anual interactivo para una distribuidora de energía.'), 'e07', ['e07', 'e09', 'e12', 'e23'], -230, -96, 'completed', 820, 796],
];

export const buildProjects = (today: string): Project[] =>
  rows.map(([id, code, name, description, leadId, memberIds, start, due, status, plannedHours, carriedHours]) => ({
    id, code, name, description, leadId, memberIds, status, plannedHours, carriedHours,
    startDate: shiftKey(today, start), dueDate: shiftKey(today, due),
  }));
