# Nixio

Plataforma web de gestão de equipes: ponto, escalas, folhas de ponto, projetos e relatórios, em uma interface monocromática com temas claro e escuro.

O projeto é só frontend. Não há servidor, API nem login: os dados simulam uma empresa fictícia, a Nixio Studio, e tudo o que você altera fica salvo no navegador.

<p align="center">
  <img src="docs/screenshots/en/overview-dark-web.png" width="75%" alt="Visão geral no tema escuro, no desktop">
  <img src="docs/screenshots/en/overview-dark-mobile.png" width="21.5%" alt="Visão geral no tema escuro, no celular">
</p>

## Como rodar

É preciso ter o Node.js 20.19 ou superior na linha 20, ou 22.12 ou superior.

```bash
git clone https://github.com/DevPereiraa/Nixio-Studio.git
cd Nixio-Studio
npm install
npm run dev
```

O app abre em `http://localhost:5173`.

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Inicia o servidor de desenvolvimento |
| `npm run build` | Checa os tipos e gera a versão de produção em `dist` |
| `npm run preview` | Serve localmente a versão de produção |
| `npm run typecheck` | Só checa os tipos |

## Telas

Os prints mostram a plataforma em inglês, o idioma padrão.

| Tela | Em inglês | Rota |
| --- | --- | --- |
| [Visão geral](#visão-geral) | Overview | `/` |
| [Meu expediente](#meu-expediente) | My Time | `/my-time` |
| [Equipe](#equipe) | Team | `/team` |
| [Detalhes do colaborador](#detalhes-do-colaborador) | Employee details | `/team/:id` |
| [Escalas](#escalas) | Schedule | `/schedule` |
| [Controle de ponto](#controle-de-ponto) | Time Tracking | `/time-tracking` |
| [Folhas de ponto](#folhas-de-ponto) | Timesheets | `/timesheets` |
| [Projetos](#projetos) | Projects | `/projects` |
| [Detalhes do projeto](#detalhes-do-projeto) | Project details | `/projects/:id` |
| [Relatórios](#relatórios) | Reports | `/reports` |
| [Organização](#organização) | Organization | `/organization` |
| [Configurações](#configurações) | Settings | `/settings` |

### Visão geral

Painel inicial, com o estado da equipe no momento.

- Indicadores de pessoas trabalhando, taxa de presença, horas da semana, horas pendentes de aprovação, colaboradores ativos e projetos em andamento.
- Gráfico dos últimos 14 dias, com horas registradas e previstas.
- Atividade da equipe separada em trabalhando, em pausa e ausentes, e a distribuição de presença do dia.
- Solicitações pendentes, que podem ser aprovadas ou rejeitadas ali mesmo, e as atividades recentes.
- Registro de ponto no topo da página e atalhos para as áreas mais usadas.

<p align="center">
  <img src="docs/screenshots/en/overview-web.png" width="75%" alt="Visão geral no desktop">
  <img src="docs/screenshots/en/overview-mobile.png" width="21.5%" alt="Visão geral no celular">
</p>

### Meu expediente

Onde cada pessoa registra a própria jornada.

- Relógio em tempo real, com os botões de entrada, início e fim de intervalo e saída.
- Tempo trabalhado, intervalo, saldo diário e previsão de saída.
- Linha do tempo do dia e resumo da semana, com horas trabalhadas, previstas, extras e em débito.
- Histórico de 30 dias. Cada dia abre os detalhes e permite solicitar um ajuste.
- Pedidos de ajuste de ponto, hora extra e ausência.

<p align="center">
  <img src="docs/screenshots/en/my-time-web.png" width="75%" alt="Meu expediente no desktop">
  <img src="docs/screenshots/en/my-time-mobile.png" width="21.5%" alt="Meu expediente no celular">
</p>

### Equipe

Cadastro dos colaboradores, em tabela ou em cards.

- Busca por nome, filtros por departamento e status, e ordenação por coluna.
- Status atual, horário, gestor e horas da semana de cada pessoa.
- Cadastro e edição com validação, e remoção com confirmação.

<p align="center">
  <img src="docs/screenshots/en/team-web.png" width="75%" alt="Equipe no desktop">
  <img src="docs/screenshots/en/team-mobile.png" width="21.5%" alt="Equipe no celular">
</p>

### Detalhes do colaborador

Página individual, aberta a partir da lista da equipe.

- Presença, pontualidade, média diária e saldo dos últimos 30 dias.
- Gráfico de horas trabalhadas e registros recentes.
- Informações pessoais, gestor e projetos associados.

<p align="center">
  <img src="docs/screenshots/en/employee-web.png" width="75%" alt="Detalhes do colaborador no desktop">
  <img src="docs/screenshots/en/employee-mobile.png" width="21.5%" alt="Detalhes do colaborador no celular">
</p>

### Escalas

Calendário de turnos por dia, semana ou mês.

- Criação e edição de turnos, folgas e repetições.
- Filtros por departamento e colaborador.
- Alerta de conflitos: turnos sobrepostos, turno durante licença, jornada acima do limite e descanso insuficiente.

<p align="center">
  <img src="docs/screenshots/en/schedule-web.png" width="75%" alt="Escalas no desktop">
  <img src="docs/screenshots/en/schedule-mobile.png" width="21.5%" alt="Escalas no celular">
</p>

### Controle de ponto

Todas as marcações da organização, para acompanhamento do gestor.

- Filtros por período, colaborador, departamento e status.
- Destaque para registros sem entrada ou sem saída, com um atalho para ver só os incompletos.
- Detalhe de cada registro, com as inconsistências encontradas, edição e marcação para revisão.
- Exportação em CSV.

<p align="center">
  <img src="docs/screenshots/en/time-tracking-web.png" width="75%" alt="Controle de ponto no desktop">
  <img src="docs/screenshots/en/time-tracking-mobile.png" width="21.5%" alt="Controle de ponto no celular">
</p>

### Folhas de ponto

Consolidação semanal das horas e fluxo de aprovação.

- Horas regulares, extras, em débito, de ausência, previstas e total por pessoa.
- Aprovação individual ou em lote. A rejeição exige uma justificativa.
- Folhas com marcações faltando não entram na aprovação em lote.
- Aba de solicitações, com ajustes, horas extras e ausências.

<p align="center">
  <img src="docs/screenshots/en/timesheets-web.png" width="75%" alt="Folhas de ponto no desktop">
  <img src="docs/screenshots/en/timesheets-mobile.png" width="21.5%" alt="Folhas de ponto no celular">
</p>

### Projetos

Projetos da empresa, em cards ou em lista.

- Abas por status: planejamento, ativo, em espera e concluído.
- Equipe, prazo e horas consumidas em relação às planejadas.
- Criação e edição de projetos.

<p align="center">
  <img src="docs/screenshots/en/projects-web.png" width="75%" alt="Projetos no desktop">
  <img src="docs/screenshots/en/projects-mobile.png" width="21.5%" alt="Projetos no celular">
</p>

### Detalhes do projeto

Acompanhamento de um projeto.

- Comparação entre horas consumidas e prazo decorrido, com um aviso quando os dois se afastam.
- Horas por semana e por pessoa.
- Lançamento manual de horas.

<p align="center">
  <img src="docs/screenshots/en/project-web.png" width="75%" alt="Detalhes do projeto no desktop">
  <img src="docs/screenshots/en/project-mobile.png" width="21.5%" alt="Detalhes do projeto no celular">
</p>

### Relatórios

Seis relatórios: horas trabalhadas, presença, horas extras, produtividade, horas por projeto e saldo de horas.

- Filtros de período e departamento, que atualizam gráficos e totais.
- Gráfico adequado a cada relatório, com o detalhamento ao lado.
- Exportação em CSV.

<p align="center">
  <img src="docs/screenshots/en/reports-web.png" width="75%" alt="Relatórios no desktop">
  <img src="docs/screenshots/en/reports-mobile.png" width="21.5%" alt="Relatórios no celular">
</p>

### Organização

Dados da empresa e regras de jornada.

- Informações da empresa e envio de logotipo.
- Criação, edição e remoção de departamentos. Ao remover, as pessoas são movidas para outro.
- Horário padrão, intervalo, tolerância de atraso, limite diário e descanso entre turnos. Essas regras alimentam saldos, atrasos e conflitos de escala.

<p align="center">
  <img src="docs/screenshots/en/organization-web.png" width="75%" alt="Organização no desktop">
  <img src="docs/screenshots/en/organization-mobile.png" width="21.5%" alt="Organização no celular">
</p>

### Configurações

Seis seções: perfil, conta, notificações, horário de trabalho, registro de ponto e preferências.

- Tema, idioma, formato de hora, densidade e página inicial.
- Comportamento do relógio, lembrete de intervalo e projeto padrão.
- Restauração dos dados de exemplo.

<p align="center">
  <img src="docs/screenshots/en/settings-web.png" width="75%" alt="Configurações no desktop">
  <img src="docs/screenshots/en/settings-mobile.png" width="21.5%" alt="Configurações no celular">
</p>

## Recursos gerais

- **Temas claro e escuro:** na primeira visita, o app segue a preferência do sistema. A escolha manual tem prioridade e fica salva.
- **Três idiomas:** inglês (padrão), português e espanhol. A troca é imediata e também muda datas, horas e números.
- **Busca rápida:** `Ctrl K` encontra páginas, pessoas e projetos.
- **Dados conectados:** registrar o ponto em Meu expediente muda o status da pessoa em Equipe e os indicadores da Visão geral.
- **Responsivo:** no celular, a barra lateral vira uma barra inferior e as tabelas viram listas.
- **Persistência:** preferências e dados ficam no LocalStorage. Para recomeçar, use Configurações → Preferências → Restaurar dados de exemplo.

A simulação acompanha a data e a hora do seu computador. À noite e nos fins de semana, é normal ver menos gente trabalhando.

## Tecnologias

React 19, TypeScript, Vite, React Router, Recharts, date-fns, Lucide e CSS puro com tokens de design.

## Estrutura

```text
src/
  components/   cards, gráficos, formulários, modais, navegação, tabelas e UI base
  contexts/     preferências, dados da empresa e feedback (toasts e confirmações)
  hooks/        relógio, formatação, expediente, exportação
  i18n/         textos nos três idiomas
  mocks/        dados de exemplo da Nixio Studio
  pages/        uma pasta por tela
  services/     regras de negócio, relatórios e acesso ao LocalStorage
  styles/       tokens, base, componentes, layout e páginas
  types/        tipos compartilhados
  utils/        datas, CSV e auxiliares
```
