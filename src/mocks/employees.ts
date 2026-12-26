import type { Contract, Employee, LText } from '@/types';
import { l } from './text';

const WEEK = [1, 2, 3, 4, 5];
const TUE_SAT = [2, 3, 4, 5, 6];
const SUN_THU = [0, 1, 2, 3, 4];
const WED_SUN = [3, 4, 5, 6, 0];

type Row = [id: string, name: string, role: LText, dept: string, manager: string | null, location: string, birth: string, hired: string, startHour: number, days: number[], contract?: Contract];

const rows: Row[] = [
  ['e01', 'Helena Duarte', l('Operations Director', 'Diretora de Operações', 'Directora de Operaciones'), 'people', null, 'São Paulo', '1986-04-12', '2018-02-05', 9, WEEK],
  ['e02', 'Tomás Rivera', l('Head of Design', 'Head de Design', 'Head de Diseño'), 'design', 'e01', 'Madrid', '1988-09-30', '2018-06-11', 9, WEEK],
  ['e03', 'Nadia Farouk', l('Engineering Manager', 'Gerente de Engenharia', 'Gerente de Ingeniería'), 'engineering', 'e01', 'Lisbon', '1985-01-22', '2018-09-03', 9, WEEK],
  ['e04', 'Caio Menezes', l('Client Operations Manager', 'Gerente de Operações de Clientes', 'Gerente de Operaciones de Clientes'), 'operations', 'e01', 'São Paulo', '1987-11-08', '2019-01-14', 8, TUE_SAT],
  ['e05', 'Ingrid Solberg', l('People Manager', 'Gerente de Pessoas', 'Gerente de Personas'), 'people', 'e01', 'Lisbon', '1983-07-17', '2019-03-18', 8, WEEK],
  ['e06', 'Mateus Aragão', l('Marketing Manager', 'Gerente de Marketing', 'Gerente de Marketing'), 'marketing', 'e01', 'Recife', '1990-02-25', '2019-08-05', 9, WEEK],
  ['e07', 'Lucía Paredes', l('Senior Product Designer', 'Product Designer Sênior', 'Diseñadora de Producto Sénior'), 'design', 'e02', 'Madrid', '1991-05-19', '2020-01-20', 9, WEEK],
  ['e08', 'Owen Fletcher', l('UX Researcher', 'Pesquisador de UX', 'Investigador de UX'), 'design', 'e02', 'Porto', '1992-10-03', '2021-04-12', 10, TUE_SAT],
  ['e09', 'Bianca Teles', l('Interface Designer', 'Designer de Interface', 'Diseñadora de Interfaz'), 'design', 'e02', 'Curitiba', '1996-12-14', '2022-07-04', 10, WEEK],
  ['e10', 'Rafael Quintana', l('Staff Engineer', 'Engenheiro Staff', 'Ingeniero Staff'), 'engineering', 'e03', 'Valencia', '1984-03-29', '2019-05-06', 8, WEEK],
  ['e11', 'Amara Okafor', l('Backend Engineer', 'Engenheira Backend', 'Ingeniera Backend'), 'engineering', 'e03', 'Lisbon', '1993-08-11', '2021-02-01', 9, TUE_SAT],
  ['e12', 'Daniel Brandt', l('Frontend Engineer', 'Engenheiro Frontend', 'Ingeniero Frontend'), 'engineering', 'e03', 'Porto', '1994-06-27', '2021-09-13', 10, WEEK],
  ['e13', 'Júlia Sampaio', l('Mobile Engineer', 'Engenheira Mobile', 'Ingeniera Móvil'), 'engineering', 'e03', 'Belo Horizonte', '1995-01-09', '2022-03-07', 9, WEEK],
  ['e14', 'Petra Novak', l('Quality Analyst', 'Analista de Qualidade', 'Analista de Calidad'), 'engineering', 'e03', 'Madrid', '1990-11-21', '2020-10-19', 8, SUN_THU],
  ['e15', 'Hugo Vilar', l('DevOps Engineer', 'Engenheiro DevOps', 'Ingeniero DevOps'), 'engineering', 'e03', 'Florianópolis', '1989-04-02', '2020-06-15', 13, WED_SUN],
  ['e16', 'Camila Rocha', l('Project Coordinator', 'Coordenadora de Projetos', 'Coordinadora de Proyectos'), 'operations', 'e04', 'São Paulo', '1992-02-16', '2020-08-24', 9, TUE_SAT],
  ['e17', 'Samuel Ortega', l('Account Manager', 'Gerente de Contas', 'Gerente de Cuentas'), 'operations', 'e04', 'Madrid', '1988-07-05', '2021-01-11', 9, WEEK],
  ['e18', 'Yasmin Haddad', l('Support Specialist', 'Especialista de Suporte', 'Especialista de Soporte'), 'operations', 'e04', 'São Paulo', '1997-09-23', '2023-02-13', 7, WED_SUN],
  ['e19', 'Bruno Salgado', l('Support Specialist', 'Especialista de Suporte', 'Especialista de Soporte'), 'operations', 'e04', 'Porto', '1996-05-31', '2023-05-08', 13, SUN_THU],
  ['e20', 'Elena Marchetti', l('Client Success Analyst', 'Analista de Sucesso do Cliente', 'Analista de Éxito del Cliente'), 'operations', 'e04', 'Valencia', '1994-12-06', '2022-11-21', 13, TUE_SAT],
  ['e21', 'Otávio Prado', l('Financial Analyst', 'Analista Financeiro', 'Analista Financiero'), 'people', 'e05', 'São Paulo', '1991-03-13', '2021-06-28', 8, WEEK],
  ['e22', 'Clara Benítez', l('Talent Partner', 'Parceira de Talentos', 'Socia de Talento'), 'people', 'e05', 'Madrid', '1993-10-18', '2022-05-16', 9, WEEK],
  ['e23', 'Leonor Pacheco', l('Content Strategist', 'Estrategista de Conteúdo', 'Estratega de Contenido'), 'marketing', 'e06', 'Lisbon', '1995-08-28', '2022-09-05', 10, TUE_SAT],
  ['e24', 'Igor Castellani', l('Performance Analyst', 'Analista de Performance', 'Analista de Performance'), 'marketing', 'e06', 'Recife', '1998-06-10', '2023-08-14', 9, SUN_THU, 'contractor'],
];

const emailOf = (name: string) =>
  `${name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '.')}@nixiostudio.example`;

export const employees: Employee[] = rows.map(([id, name, role, departmentId, managerId, location, birthDate, hireDate, startHour, workDays, contract], index) => ({
  id, name, role, departmentId, managerId, location, birthDate, hireDate, workDays,
  contract: contract ?? 'fullTime',
  email: emailOf(name),
  phone: `+00 555 01${String(index + 10).padStart(2, '0')}`,
  start: startHour * 60,
  end: startHour * 60 + 540,
}));

employees[0].bio = l(
  'Leads daily operations at Nixio Studio, from staffing to delivery standards.',
  'Conduz a operação diária do Nixio Studio, da alocação aos padrões de entrega.',
  'Dirige la operación diaria de Nixio Studio, desde la asignación hasta los estándares de entrega.',
);
