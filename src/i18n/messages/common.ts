type M = readonly [en: string, pt: string, es: string];
const define = <T extends Record<string, M>>(m: T) => m;

export const common = define({
  save: ['Save changes', 'Salvar alterações', 'Guardar cambios'],
  create: ['Create', 'Criar', 'Crear'],
  cancel: ['Cancel', 'Cancelar', 'Cancelar'],
  close: ['Close', 'Fechar', 'Cerrar'],
  edit: ['Edit', 'Editar', 'Editar'],
  remove: ['Remove', 'Remover', 'Eliminar'],
  add: ['Add', 'Adicionar', 'Añadir'],
  confirm: ['Confirm', 'Confirmar', 'Confirmar'],
  approve: ['Approve', 'Aprovar', 'Aprobar'],
  reject: ['Reject', 'Rejeitar', 'Rechazar'],
  search: ['Search', 'Buscar', 'Buscar'],
  clear: ['Clear', 'Limpar', 'Limpiar'],
  clearFilters: ['Clear filters', 'Limpar filtros', 'Limpiar filtros'],
  exportCsv: ['Export CSV', 'Exportar CSV', 'Exportar CSV'],
  exported: ['File exported', 'Arquivo exportado', 'Archivo exportado'],
  exportedBody: ['{name}.csv with {n} {n|row|rows}.', '{name}.csv com {n} {n|linha|linhas}.', '{name}.csv con {n} {n|fila|filas}.'],
  exportEmpty: ['Nothing to export', 'Nada para exportar', 'Nada para exportar'],
  exportEmptyBody: ['Adjust the filters so the list has at least one row.', 'Ajuste os filtros para que a lista tenha ao menos uma linha.', 'Ajusta los filtros para que la lista tenga al menos una fila.'],
  viewAll: ['View all', 'Ver tudo', 'Ver todo'],
  details: ['Details', 'Detalhes', 'Detalles'],
  back: ['Back', 'Voltar', 'Volver'],
  today: ['Today', 'Hoje', 'Hoy'],
  yesterday: ['Yesterday', 'Ontem', 'Ayer'],
  previous: ['Previous', 'Anterior', 'Anterior'],
  next: ['Next', 'Próximo', 'Siguiente'],
  all: ['All', 'Todos', 'Todos'],
  none: ['None', 'Nenhum', 'Ninguno'],
  optional: ['Optional', 'Opcional', 'Opcional'],
  loading: ['Loading', 'Carregando', 'Cargando'],
  employee: ['Employee', 'Colaborador', 'Colaborador'],
  employees: ['Employees', 'Colaboradores', 'Colaboradores'],
  department: ['Department', 'Departamento', 'Departamento'],
  allDepartments: ['All departments', 'Todos os departamentos', 'Todos los departamentos'],
  allEmployees: ['All employees', 'Todos os colaboradores', 'Todos los colaboradores'],
  allStatuses: ['All statuses', 'Todos os status', 'Todos los estados'],
  status: ['Status', 'Status', 'Estado'],
  date: ['Date', 'Data', 'Fecha'],
  from: ['From', 'De', 'Desde'],
  to: ['To', 'Até', 'Hasta'],
  period: ['Period', 'Período', 'Período'],
  notes: ['Notes', 'Observações', 'Notas'],
  reason: ['Reason', 'Motivo', 'Motivo'],
  project: ['Project', 'Projeto', 'Proyecto'],
  noProject: ['No project', 'Sem projeto', 'Sin proyecto'],
  hours: ['Hours', 'Horas', 'Horas'],
  people: ['{n} {n|person|people}', '{n} {n|pessoa|pessoas}', '{n} {n|persona|personas}'],
  results: ['{n} {n|result|results}', '{n} {n|resultado|resultados}', '{n} {n|resultado|resultados}'],
  pageOf: ['{from}–{to} of {total}', '{from}–{to} de {total}', '{from}–{to} de {total}'],
  sortBy: ['Sort by {name}', 'Ordenar por {name}', 'Ordenar por {name}'],
  table: ['Table', 'Tabela', 'Tabla'],
  cards: ['Cards', 'Cards', 'Tarjetas'],
  saved: ['Changes saved', 'Alterações salvas', 'Cambios guardados'],
  emptyTitle: ['Nothing found', 'Nada encontrado', 'Nada encontrado'],
  emptyBody: ['No items match the current filters.', 'Nenhum item corresponde aos filtros atuais.', 'Ningún elemento coincide con los filtros actuales.'],
  you: ['You', 'Você', 'Tú'],
  noManager: ['No manager', 'Sem gestor', 'Sin gestor'],
  actions: ['Actions', 'Ações', 'Acciones'],
  previousMonth: ['Previous month', 'Mês anterior', 'Mes anterior'],
  nextMonth: ['Next month', 'Próximo mês', 'Mes siguiente'],
});

export const nav = define({
  main: ['Main navigation', 'Navegação principal', 'Navegación principal'],
  breadcrumbs: ['Breadcrumbs', 'Trilha de navegação', 'Ruta de navegación'],
  skip: ['Skip to content', 'Ir para o conteúdo', 'Ir al contenido'],
  workspace: ['Workspace', 'Espaço de trabalho', 'Espacio de trabajo'],
  management: ['Management', 'Gestão', 'Gestión'],
  administration: ['Administration', 'Administração', 'Administración'],
  overview: ['Overview', 'Visão geral', 'Resumen'],
  myTime: ['My Time', 'Meu expediente', 'Mi jornada'],
  team: ['Team', 'Equipe', 'Equipo'],
  schedule: ['Schedule', 'Escalas', 'Horarios'],
  timeTracking: ['Time Tracking', 'Controle de ponto', 'Control horario'],
  timesheets: ['Timesheets', 'Folhas de ponto', 'Hojas de tiempo'],
  projects: ['Projects', 'Projetos', 'Proyectos'],
  reports: ['Reports', 'Relatórios', 'Informes'],
  organization: ['Organization', 'Organização', 'Organización'],
  settings: ['Settings', 'Configurações', 'Ajustes'],
  more: ['More', 'Mais', 'Más'],
  language: ['Language', 'Idioma', 'Idioma'],
  toDark: ['Switch to dark mode', 'Mudar para o modo escuro', 'Cambiar a modo oscuro'],
  toLight: ['Switch to light mode', 'Mudar para o modo claro', 'Cambiar a modo claro'],
  notifications: ['Notifications', 'Notificações', 'Notificaciones'],
  unread: ['{n} unread', '{n} não {n|lida|lidas}', '{n} sin leer'],
  allRead: ['All caught up', 'Tudo em dia', 'Todo al día'],
  markAll: ['Mark all as read', 'Marcar todas como lidas', 'Marcar todas como leídas'],
  clearAll: ['Clear', 'Limpar', 'Limpiar'],
  noNotifications: ['No notifications', 'Nenhuma notificação', 'Sin notificaciones'],
  noNotificationsBody: ['Requests, schedule changes and deadlines will show up here.', 'Solicitações, mudanças de escala e prazos aparecem aqui.', 'Las solicitudes, cambios de horario y plazos aparecerán aquí.'],
  profileMenu: ['Profile menu', 'Menu do perfil', 'Menú de perfil'],
  myProfile: ['My profile', 'Meu perfil', 'Mi perfil'],
  preferences: ['Preferences', 'Preferências', 'Preferencias'],
  searchTitle: ['Search Nixio', 'Buscar no Nixio', 'Buscar en Nixio'],
  searchPlaceholder: ['Search people, projects or pages', 'Buscar pessoas, projetos ou páginas', 'Buscar personas, proyectos o páginas'],
  searchPages: ['Pages', 'Páginas', 'Páginas'],
  searchPeople: ['People', 'Pessoas', 'Personas'],
  searchEmpty: ['No results for “{q}”', 'Nenhum resultado para “{q}”', 'Sin resultados para “{q}”'],
  searchEmptyBody: ['Check the spelling or try another name.', 'Confira a grafia ou tente outro nome.', 'Revisa la ortografía o prueba otro nombre.'],
});

export const notify = define({
  requestReceived: ['New request from {name}', 'Nova solicitação de {name}', 'Nueva solicitud de {name}'],
  missingExit: ['{name} has a missing exit', '{name} está sem registro de saída', '{name} no tiene registro de salida'],
  timesheetsReady: ['Last week’s timesheets are ready for review', 'As folhas da semana passada estão prontas para revisão', 'Las hojas de la semana pasada están listas para revisión'],
  conflict: ['Schedule conflict for {name}', 'Conflito de escala de {name}', 'Conflicto de horario de {name}'],
  deadline: ['{name} is close to its deadline', '{name} está perto do prazo', '{name} está cerca de su plazo'],
  decision: ['{name} was reviewed', '{name} foi revisado', '{name} fue revisado'],
  memberAdded: ['{name} joined the team', '{name} entrou na equipe', '{name} se unió al equipo'],
  scheduleChanged: ['Schedule updated for {name}', 'Escala de {name} atualizada', 'Horario de {name} actualizado'],
  projectCreated: ['Project {name} was created', 'O projeto {name} foi criado', 'Se creó el proyecto {name}'],
});

export const presence = define({
  working: ['Working', 'Trabalhando', 'Trabajando'],
  break: ['On break', 'Em pausa', 'En pausa'],
  finished: ['Finished', 'Encerrado', 'Finalizado'],
  scheduled: ['Not started', 'Não iniciado', 'Sin iniciar'],
  late: ['Late', 'Atrasado', 'Con retraso'],
  absent: ['Absent', 'Ausente', 'Ausente'],
  leave: ['On leave', 'De licença', 'De permiso'],
  off: ['Day off', 'Folga', 'Día libre'],
});

export const dayState = define({
  present: ['On time', 'No horário', 'Puntual'],
  late: ['Late', 'Atrasado', 'Con retraso'],
  absent: ['Absent', 'Ausente', 'Ausente'],
  leave: ['On leave', 'De licença', 'De permiso'],
  off: ['Day off', 'Folga', 'Día libre'],
  upcoming: ['Upcoming', 'Previsto', 'Previsto'],
});

export const recordStatus = define({
  completed: ['Completed', 'Concluído', 'Completado'],
  inProgress: ['In Progress', 'Em andamento', 'En curso'],
  missingEntry: ['Missing Entry', 'Sem entrada', 'Sin entrada'],
  missingExit: ['Missing Exit', 'Sem saída', 'Sin salida'],
  pendingReview: ['Pending Review', 'Em revisão', 'En revisión'],
});

export const decision = define({
  pending: ['Pending', 'Pendente', 'Pendiente'],
  approved: ['Approved', 'Aprovada', 'Aprobada'],
  rejected: ['Rejected', 'Rejeitada', 'Rechazada'],
  open: ['In progress', 'Em andamento', 'En curso'],
});

export const projectStatus = define({
  planning: ['Planning', 'Planejamento', 'Planificación'],
  active: ['Active', 'Ativo', 'Activo'],
  onHold: ['On Hold', 'Em espera', 'En pausa'],
  completed: ['Completed', 'Concluído', 'Completado'],
});

export const leaveKind = define({
  vacation: ['Vacation', 'Férias', 'Vacaciones'],
  sick: ['Sick leave', 'Licença médica', 'Baja médica'],
  personal: ['Personal leave', 'Licença pessoal', 'Permiso personal'],
});

export const requestKind = define({
  adjustment: ['Time adjustment', 'Ajuste de ponto', 'Ajuste de fichaje'],
  overtime: ['Overtime', 'Hora extra', 'Horas extra'],
  leave: ['Leave', 'Ausência', 'Ausencia'],
});

export const contract = define({
  fullTime: ['Full time', 'Tempo integral', 'Tiempo completo'],
  partTime: ['Part time', 'Meio período', 'Medio tiempo'],
  contractor: ['Contractor', 'Prestador', 'Autónomo'],
});

export const activity = define({
  clockIn: ['started the shift', 'iniciou o expediente', 'inició la jornada'],
  clockOut: ['finished the shift', 'encerrou o expediente', 'terminó la jornada'],
  breakStart: ['started a break', 'iniciou um intervalo', 'inició una pausa'],
  breakEnd: ['returned from break', 'voltou do intervalo', 'volvió de la pausa'],
  adjustmentRequested: ['requested a time adjustment', 'solicitou um ajuste de ponto', 'solicitó un ajuste de fichaje'],
  overtimeRequested: ['requested overtime', 'solicitou hora extra', 'solicitó horas extra'],
  leaveRequested: ['requested leave', 'solicitou uma ausência', 'solicitó una ausencia'],
  requestApproved: ['approved a request from {target}', 'aprovou uma solicitação de {target}', 'aprobó una solicitud de {target}'],
  requestRejected: ['rejected a request from {target}', 'rejeitou uma solicitação de {target}', 'rechazó una solicitud de {target}'],
  timesheetApproved: ['approved the timesheet of {target}', 'aprovou a folha de {target}', 'aprobó la hoja de {target}'],
  timesheetRejected: ['rejected the timesheet of {target}', 'rejeitou a folha de {target}', 'rechazó la hoja de {target}'],
  employeeAdded: ['added {target} to the team', 'adicionou {target} à equipe', 'añadió a {target} al equipo'],
  employeeRemoved: ['removed {target} from the team', 'removeu {target} da equipe', 'eliminó a {target} del equipo'],
  scheduleUpdated: ['updated the schedule of {target}', 'atualizou a escala de {target}', 'actualizó el horario de {target}'],
  projectCreated: ['created the project {target}', 'criou o projeto {target}', 'creó el proyecto {target}'],
  projectUpdated: ['updated the project {target}', 'atualizou o projeto {target}', 'actualizó el proyecto {target}'],
  recordEdited: ['edited a time record of {target}', 'editou um registro de {target}', 'editó un registro de {target}'],
});

export const validation = define({
  required: ['This field is required.', 'Este campo é obrigatório.', 'Este campo es obligatorio.'],
  email: ['Enter a valid email address.', 'Informe um e-mail válido.', 'Introduce un correo válido.'],
  emailTaken: ['Another person already uses this email.', 'Outra pessoa já usa este e-mail.', 'Otra persona ya usa este correo.'],
  time: ['Use the format 09:00.', 'Use o formato 09:00.', 'Usa el formato 09:00.'],
  timeOrder: ['The end must be after the start.', 'O fim deve ser depois do início.', 'El fin debe ser posterior al inicio.'],
  dateOrder: ['The end date must be after the start date.', 'A data final deve ser posterior à inicial.', 'La fecha final debe ser posterior a la inicial.'],
  breakOutside: ['Breaks must fall inside the shift, in order.', 'Os intervalos devem ficar dentro do expediente, em ordem.', 'Las pausas deben quedar dentro de la jornada, en orden.'],
  number: ['Enter a number between {min} and {max}.', 'Informe um número entre {min} e {max}.', 'Introduce un número entre {min} y {max}.'],
  workDays: ['Select at least one day.', 'Selecione ao menos um dia.', 'Selecciona al menos un día.'],
  nameTaken: ['This name is already in use.', 'Este nome já está em uso.', 'Este nombre ya está en uso.'],
  minLength: ['Use at least {n} characters.', 'Use ao menos {n} caracteres.', 'Usa al menos {n} caracteres.'],
  future: ['The date cannot be in the future.', 'A data não pode ser futura.', 'La fecha no puede ser futura.'],
  fix: ['Review the highlighted fields.', 'Revise os campos destacados.', 'Revisa los campos marcados.'],
});

export const errors = define({
  notFoundTitle: ['Page not found', 'Página não encontrada', 'Página no encontrada'],
  notFoundBody: ['The address may have changed or the item was removed.', 'O endereço pode ter mudado ou o item foi removido.', 'La dirección pudo cambiar o el elemento fue eliminado.'],
  goHome: ['Go to Overview', 'Ir para a Visão geral', 'Ir al Resumen'],
  crashTitle: ['This page could not be displayed', 'Não foi possível exibir esta página', 'No se pudo mostrar esta página'],
  crashBody: ['Your data is safe in this browser. Reload to continue.', 'Seus dados estão salvos neste navegador. Recarregue para continuar.', 'Tus datos están guardados en este navegador. Recarga para continuar.'],
  reload: ['Reload', 'Recarregar', 'Recargar'],
  storageTitle: ['Changes were not saved', 'As alterações não foram salvas', 'Los cambios no se guardaron'],
  storageBody: ['This browser’s storage is full or blocked. Changes will be lost when you close the page.', 'O armazenamento do navegador está cheio ou bloqueado. As alterações serão perdidas ao fechar a página.', 'El almacenamiento del navegador está lleno o bloqueado. Los cambios se perderán al cerrar la página.'],
});
