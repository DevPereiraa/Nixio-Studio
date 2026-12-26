import type { Department } from '@/types';
import { l } from './text';

export const departments: Department[] = [
  { id: 'design', name: l('Product & Design', 'Produto e Design', 'Producto y Diseño'), leadId: 'e02',
    description: l('Research, interface design and product direction.', 'Pesquisa, design de interface e direção de produto.', 'Investigación, diseño de interfaz y dirección de producto.') },
  { id: 'engineering', name: l('Engineering', 'Engenharia', 'Ingeniería'), leadId: 'e03',
    description: l('Web, mobile and platform development.', 'Desenvolvimento web, mobile e de plataforma.', 'Desarrollo web, móvil y de plataforma.') },
  { id: 'operations', name: l('Client Operations', 'Operações de Clientes', 'Operaciones de Clientes'), leadId: 'e04',
    description: l('Delivery, support and client relationships, seven days a week.', 'Entrega, suporte e relacionamento com clientes, sete dias por semana.', 'Entrega, soporte y relación con clientes, siete días a la semana.') },
  { id: 'people', name: l('People & Finance', 'Pessoas e Finanças', 'Personas y Finanzas'), leadId: 'e05',
    description: l('Hiring, payroll, budgeting and workplace.', 'Contratação, folha de pagamento, orçamento e escritório.', 'Contratación, nómina, presupuesto y oficina.') },
  { id: 'marketing', name: l('Marketing', 'Marketing', 'Marketing'), leadId: 'e06',
    description: l('Brand, content and demand generation.', 'Marca, conteúdo e geração de demanda.', 'Marca, contenido y generación de demanda.') },
];
