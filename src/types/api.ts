// Espejo de los DTOs del backend (api/api/Dtos). Mantener sincronizado a mano.

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface VerifyResetCodeRequest {
  email: string;
  code: string;
}

export interface ResetPasswordRequest {
  email: string;
  code: string;
  newPassword: string;
}

export interface VerifyPasswordRequest {
  password: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  /** Sesion actual: se conserva viva mientras las demas se cierran. */
  refreshToken: string | null;
}

export interface StaffResponse {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  primaryDepartmentId: number;
  isAdmin: boolean;
  isActive: boolean;
  isSalesRep: boolean;
  /** Usuario en el sistema anterior (RF-O9). Nulo cuando no lo tiene. */
  legacyUsername: string | null;
  primaryRoleId?: number | null;
  /** Nombre del rol del acceso principal (ALL ACCESS, LIMITED ACCESS, …). */
  primaryRoleName?: string | null;
}

/** Respuesta paginada del listado de personal (GET /api/staff). */
export interface StaffListResponse {
  items: StaffResponse[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  counts: { all: number; active: number; inactive: number; admins: number };
}

export interface CreateStaffRequest {
  firstName: string;
  lastName: string;
  email: string;
  primaryDepartmentId: number;
  isAdmin: boolean;
  primaryRoleId?: number | null;
  /** Opcional; hasta 40 caracteres; único. Vacío = sin dato (docs/plan/01, sección 13). */
  legacyUsername?: string | null;
  isSalesRep?: boolean;
  assignClientId?: number | null;
}

export interface UpdateStaffRequest {
  firstName: string;
  lastName: string;
  email: string;
  primaryDepartmentId: number;
  isAdmin: boolean;
  isActive: boolean;
  primaryRoleId?: number | null;
  legacyUsername?: string | null;
  isSalesRep?: boolean;
  assignClientId?: number | null;
}

export interface RoleResponse {
  id: number;
  name: string;
  permissions: string[];
  isSystem: boolean;
  isActive: boolean;
}

/** Respuesta paginada del listado de roles (GET /api/roles). */
export interface RoleListResponse {
  items: RoleResponse[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  counts: { all: number; active: number; system: number; custom: number };
}

export interface CreateRoleRequest {
  name: string;
  permissions: string[];
}

export interface UpdateRoleRequest {
  name: string;
  permissions: string[];
  isActive: boolean;
}

export interface DepartmentResponse {
  id: number;
  name: string;
  isActive: boolean;
  /** Departamento padre, o `null` en los de primer nivel (opcional mientras el servidor no lo envíe). */
  parentId?: number | null;
  /** Colaboradores cuyo departamento primario es este (usado en la pantalla de administración). */
  staffCount?: number;
  /** Tipo del departamento en la operación real (opcional en desplegables). */
  type?: DepartmentType;
  /** Rol por defecto asignado al departamento (dato informativo, no permiso efectivo). */
  defaultRoleId?: number | null;
  defaultRoleName?: string | null;
  mailboxId?: number | null;
  mailboxAddress?: string | null;
  managerStaffId?: number | null;
  managerName?: string | null;
  sedeId?: number | null;
  sedeName?: string | null;
}

export interface DepartmentCounts {
  all: number;
  active: number;
  inactive: number;
  publicos: number;
  privados: number;
}

export interface DepartmentListResponse {
  items: DepartmentResponse[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  counts: DepartmentCounts;
}

export interface DepartmentQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  sedeId?: number;
  type?: DepartmentType;
  includeInactive?: boolean;
}

export interface BulkDepartmentRequest {
  ids: number[];
  action: "activate" | "deactivate" | "set-sede" | "delete";
  sedeId?: number | null;
}

/** Espejo del enum `DepartmentType` del servidor, que viaja como texto. */
export type DepartmentType = "Publico" | "Privado";

/** Alta o movimiento de un departamento (`parentId` redefine la jerarquía de permisos). */
export interface SaveDepartmentRequest {
  name: string;
  parentId: number | null;
  isActive: boolean;
  type: DepartmentType;
  defaultRoleId: number | null;
  mailboxId: number | null;
  managerStaffId: number | null;
  sedeId?: number | null;
}

export interface ApiMessage {
  message: string;
}

/** Sin correo solo se consulta la IP de origen. */
export interface LockoutStatusRequest {
  email?: string;
}

export interface LockoutStatusResponse {
  locked: boolean;
  retryAfterSeconds?: number;
  lockedUntil?: string;
}

export interface EmailAttachmentResponse {
  id: number;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  /** false = el archivo se purgó por antigüedad o el antivirus lo rechazó; la ficha queda para el historial. */
  available: boolean;
  /** Tipo ejecutable: solo se descarga tras un aviso, nunca se abre en linea. */
  dangerous: boolean;
  /** Pending | Clean | Infected | Skipped. */
  scanStatus: string;
  scanDetail: string | null;
}

/** Enlace firmado al documento; inline = el navegador lo muestra en vez de descargarlo. */
export interface AttachmentLinkResponse {
  url: string;
  fileName: string;
  contentType: string;
  inline: boolean;
  expiresAt: string;
}

/** Fila de la bandeja (GET /api/emails): lo justo para decidir si vale la pena abrirlo. */
export interface EmailSummaryResponse {
  id: number;
  fromEmail: string;
  fromName: string | null;
  subject: string;
  preview: string;
  createdAt: string;
  ticketId: number | null;
  attachmentCount: number;
  /** Cuantos correos tiene la conversacion, contando los nuestros. */
  messageCount: number;
  /** Sin leer por quien consulta: la marca es de cada persona, no del equipo. */
  unread: boolean;
  /** El ultimo correo de la conversacion salio de aca. */
  answered: boolean;
  /** Solo en lo nuestro (Enviados): Queued | Sent | Delayed | Delivered | Bounced | Complained | Failed. */
  deliveryStatus: string | null;
  assignedStaffId: number | null;
  assignedStaffName: string | null;
  /** Se la asignaron a quien consulta y todavia no la abrio desde entonces. */
  assignedUnseen: boolean;
  starred: boolean;
}

export type EmailFolder = "Inbox" | "Archived" | "Junk" | "Trash";

export interface EmailDetailResponse {
  id: number;
  direction: "Inbound" | "Outbound";
  folder: EmailFolder;
  fromEmail: string;
  fromName: string | null;
  toEmails: string[];
  ccEmails: string[];
  bccEmails: string[];
  subject: string;
  bodyHtml: string | null;
  bodyText: string | null;
  createdAt: string;
  ticketId: number | null;
  /** Todos los que ya estaban en la conversacion, para el "responder a todos". */
  otherRecipients: string[];
  attachments: EmailAttachmentResponse[];
  thread: EmailThreadMessageResponse[];
  assignedStaffId: number | null;
  assignedStaffName: string | null;
  starred: boolean;
  /** Número visible del ticket vinculado (PLT-… u OST-… si vino del sistema anterior). */
  ticketNumber?: string | null;
  /** spf=/dkim=/dmarc= tal como los resumió el proveedor. Null si no llegó la cabecera. */
  authResult: string | null;
  /** true si spf, dkim o dmarc marcaron fail: el remitente podría estar suplantado. */
  authFailed: boolean;
  /** Bandeja | Tickets. En un entrante, el modulo del envio que el cliente contesto. */
  origin: string;
}

/** Un correo de la conversacion, venga del cliente o de nosotros. */
export interface EmailThreadMessageResponse {
  id: number;
  /** Inbound | Outbound. */
  direction: string;
  fromEmail: string;
  fromName: string | null;
  toEmails: string[];
  ccEmails: string[];
  bccEmails: string[];
  subject: string;
  bodyHtml: string | null;
  bodyText: string;
  /** Quien la escribio, si salio de aca. Vacio en lo que manda el cliente. */
  authorName: string;
  createdAt: string;
  /** Queued | Sent | Delayed | Delivered | Bounced | Complained | Failed. */
  deliveryStatus: string | null;
  deliveryDetail: string | null;
  attachments: EmailAttachmentResponse[];
  authResult: string | null;
  authFailed: boolean;
  /** Bandeja | Tickets. En un entrante, el modulo del envio que el cliente contesto. */
  origin: string;
  /** En el hilo del detalle el cuerpo no viaja: indica si hay HTML que pedir a /body. */
  hasHtml?: boolean;
  /** El texto llega recortado al extracto; el completo se pide a /body. */
  textTruncated?: boolean;
}

/** GET /api/emails/{id}/body: el cuerpo completo de un correo del hilo. */
export interface EmailBodyResponse {
  id: number;
  bodyHtml: string | null;
  bodyText: string;
  attachments: EmailAttachmentResponse[];
}

/** Respuesta paginada de la bandeja (GET /api/emails). */
export interface EmailListResponse {
  items: EmailSummaryResponse[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  counts: { all: number; unlinked: number; linked: number; unanswered: number; mine: number; unassigned: number };
  folderCounts: EmailFolderCounts;
}

export interface TicketSummaryResponse {
  id: number;
  code: string;
  subject: string;
  status: string;
  priority: string;
  source: string;
  requesterEmail: string;
  requesterName: string | null;
  departmentId: number | null;
  createdAt: string;
  updatedAt: string;
  topicSuggestedForm?: string | null;
  topicSuggestedFormLabel?: string | null;
  topicId?: number | null;
  topicName?: string | null;
}

/** Total y sin leer de una carpeta, para los contadores del menu. */
export interface FolderCount {
  total: number;
  unread: number;
}

export interface EmailFolderCounts {
  inbox: FolderCount;
  archived: FolderCount;
  starred: FolderCount;
  trash: FolderCount;
  sent: FolderCount;
  /** Asignadas a quien consulta y sin abrir desde entonces, en cualquier carpeta. */
  assignedUnseen: number;
}

/** Aviso en vivo de un correo recibido: lo justo para sonar y avisar en el escritorio. */
export interface InboxArrival {
  emailId: number;
  fromEmail: string;
  fromName: string | null;
  subject: string;
  folder: EmailFolder;
  hasAttachments: boolean;
  /** Región del correo: un supervisor recibe los de las dos y solo avisa de la que está viendo. */
  regionId?: number | null;
}

/** Aviso en vivo de que a esta persona le asignaron una conversacion. */
export interface EmailAssignment {
  emailId: number;
  subject: string;
  fromEmail: string;
  fromName: string | null;
  assignedStaffId: number;
  assignedByName: string;
}

/** Cada id representa a su conversacion entera, como en las acciones sueltas. */
export type EmailBulkAction = "archive" | "star" | "unstar" | "trash" | "restore" | "read" | "unread" | "delete";

export interface EmailBulkResponse {
  /** En delete pueden ser menos que las pedidas: las que tienen ticket se conservan. */
  affected: number;
}

export interface EmptyTrashResponse {
  deleted: number;
  /** Conversaciones con ticket que se conservan como historial del caso. */
  kept: number;
}

export interface StaffOptionResponse {
  id: number;
  name: string;
}

export interface EmailNoteResponse {
  id: number;
  staffId: number;
  authorName: string;
  body: string;
  createdAt: string;
  parentId?: number | null;
}

/** Direccion conocida, para completar el "Para" mientras se escribe. */
export interface ContactResponse {
  email: string;
  name: string | null;
}

export interface CategoriaResponseItem {
  id: number;
  name: string;
  description: string | null;
  color: string | null;
  responseCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoriaResponseListResponse {
  items: CategoriaResponseItem[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface CannedResponseResponse {
  id: number;
  title: string;
  body: string;
  categoryId?: number | null;
  categoryName?: string | null;
  createdByStaffId: number;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  usageCount: number;
  lastUsedAt: string | null;
}

export interface CannedResponseListResponse {
  items: CannedResponseResponse[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

/** Quien esta escribiendo en que conversacion; active false = dejo de hacerlo. */
export interface ComposingPresence {
  emailId: number;
  staffId: number;
  name: string;
  active: boolean;
}

export interface TicketProductResponse {
  id: number;
  productId: number;
  productCode: string;
  productName: string;
}

export interface TicketListItemResponse {
  id: number;
  number: string;
  subject: string;
  topicId: number | null;
  topicName: string | null;
  clientId: number | null;
  clientName: string | null;
  clientCode: string | null;
  contactId: number | null;
  contactName: string | null;
  departmentId: number | null;
  departmentName: string | null;
  productLineId: number | null;
  productLineName: string | null;
  priority: string;
  status: string;
  channel: string;
  assignedStaffId: number | null;
  assignedStaffName: string | null;
  firstResponseDueAt: string | null;
  resolutionDueAt: string | null;
  firstResponseAt: string | null;
  pausedAt: string | null;
  pausedMinutes: number;
  closedAt: string | null;
  lastActivityAt: string;
  createdAt: string;
  updatedAt: string;
  products?: TicketProductResponse[];
  /** Id en osTicket si el ticket fue migrado. */
  legacyTicketId?: number | null;
  /** full | readOnly — alcance sobre este ticket según departamento y reglas transversales. */
  accessLevel?: "full" | "readOnly" | null;
}

export interface TicketCounts {
  all: number;
  open: number;
  upcoming: number;
  overdue: number;
  waitingOnClient: number;
  closed: number;
  /** Tickets sin LegacyTicketId (bandeja Plastifar). */
  plastifar: number;
  /** Tickets migrados de osTicket. */
  legacy: number;
}

export interface TicketListResponse {
  items: TicketListItemResponse[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  counts: TicketCounts;
}

export interface TicketQuery {
  page: number;
  pageSize: number;
  search?: string;
  /** todos | abiertos | por-vencer | vencidos | espera | cerrados */
  status?: string;
  departmentId?: number;
  assignedStaffId?: number;
  priority?: string;
  topicId?: number;
  clientId?: number;
  fromDate?: string;
  toDate?: string;
  /** numero | asunto | cliente | departamento | prioridad | estado | sla | actividad */
  sort?: string;
  dir?: "asc" | "desc";
  /** plastifar | legacy */
  origin?: string;
}

export interface TicketAttachmentResponse {
  id: number;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  ticketMessageId: number | null;
  uploadedByStaffId: number | null;
  uploadedByStaffName: string | null;
  createdAt: string;
}

export interface TicketMessageResponse {
  id: number;
  ticketId: number;
  direction: string;
  authorStaffId: number | null;
  authorStaffName: string | null;
  authorContactId: number | null;
  authorContactName: string | null;
  bodyHtml: string | null;
  bodyText: string | null;
  sentAt: string | null;
  createdAt: string;
  attachments: TicketAttachmentResponse[];
  /** Como le fue al correo de esta respuesta; nulo en notas internas y mensajes del cliente. */
  deliveryStatus?: string | null;
  deliveryDetail?: string | null;
  /** La solicitud que abrio el caso, no un mensaje mas del hilo. */
  isOrigin?: boolean;
  parentId?: number | null;
}

export interface TicketEventResponse {
  id: number;
  ticketId: number;
  eventType: string;
  actorStaffId: number | null;
  actorStaffName: string | null;
  oldValue: string | null;
  newValue: string | null;
  details: string | null;
  createdAt: string;
}

export interface TicketWatcherResponse {
  id: number;
  ticketId: number;
  staffId: number;
  staffName: string;
  staffEmail: string;
  createdAt: string;
}

export interface TicketDetailResponse {
  id: number;
  number: string;
  subject: string;
  topicId: number | null;
  topicName: string | null;
  clientId: number | null;
  clientName: string | null;
  clientCode: string | null;
  clientPhone: string | null;
  clientContactPersonName: string | null;
  contactId: number | null;
  contactName: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  departmentId: number | null;
  departmentName: string | null;
  productLineId: number | null;
  productLineName: string | null;
  priority: string;
  status: string;
  channel: string;
  assignedStaffId: number | null;
  assignedStaffName: string | null;
  createdByStaffId: number | null;
  createdByStaffName: string | null;
  firstResponseDueAt: string | null;
  resolutionDueAt: string | null;
  firstResponseAt: string | null;
  pausedAt: string | null;
  pausedMinutes: number;
  resolvedAt: string | null;
  closedAt: string | null;
  reopenedCount: number;
  lastActivityAt: string;
  createdAt: string;
  updatedAt: string;
  messages: TicketMessageResponse[];
  events: TicketEventResponse[];
  watchers: TicketWatcherResponse[];
  attachments: TicketAttachmentResponse[];
  products?: TicketProductResponse[];
  requesterEmail?: string | null;
  requesterName?: string | null;
  verdictId: number | null;
  verdictName: string | null;
  topicSuggestedForm?: string | null;
  topicSuggestedFormLabel?: string | null;
  accessLevel?: "full" | "readOnly" | null;
}

export interface AssignTicketRequest {
  staffId: number | null;
  comment?: string | null;
}

export interface AssignTicketResponse {
  ticketId: number;
  assignedStaffId: number | null;
  assignedStaffName: string | null;
  updatedAt: string;
}

export interface UpdateTicketStatusRequest {
  status: string;
  reason?: string | null;
  verdictId?: number | null;
  notifyClient?: boolean;
  attachments?: File[];
}

export interface UpdateTicketStatusResponse {
  ticketId: number;
  status: string;
  updatedAt: string;
  pausedAt: string | null;
  pausedMinutes: number;
  resolvedAt: string | null;
  closedAt: string | null;
  reopenedCount: number;
}

export interface TicketTaskAttachmentResponse {
  id: number;
  ticketTaskId: number;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedByStaffId: number | null;
  uploadedByStaffName: string | null;
  createdAt: string;
}

export interface TicketTaskCommentResponse {
  id: number;
  ticketTaskId: number;
  authorStaffId: number;
  authorStaffName: string;
  comment: string;
  createdAt: string;
  parentId?: number | null;
}

export interface TicketTaskResponse {
  id: number;
  ticketId: number;
  title: string;
  description: string | null;
  status: string;
  createdByStaffId: number;
  createdByStaffName: string;
  assignedStaffId: number | null;
  assignedStaffName: string | null;
  dueDate: string | null;
  completedAt: string | null;
  completedByStaffId: number | null;
  completedByStaffName: string | null;
  completionComment: string | null;
  createdAt: string;
  updatedAt: string;
  attachments: TicketTaskAttachmentResponse[];
  comments: TicketTaskCommentResponse[];
  number?: string;
  departmentName?: string | null;
  priority?: string;
  dueSoonAt?: string | null;
}

export interface UpdateTicketTaskRequest {
  title?: string | null;
  description?: string | null;
  assignedStaffId?: number | null;
  dueDate?: string | null;
  status?: string | null;
}

export interface CreateTicketTaskCommentRequest {
  comment: string;
  parentId?: number | null;
}

export interface TicketStaffOptionResponse {
  id: number;
  fullName: string;
  email: string;
  /** Rol principal; null si no tiene ninguno. */
  roleName?: string | null;
  isAdmin?: boolean;
  /** Departamentos a los que pertenece (el principal y sus accesos). */
  departmentIds?: number[];
  /** Departamento principal del colaborador. */
  primaryDepartmentName?: string | null;
  /** Solo en pantalla: por qué esta persona no se puede elegir para el departamento en curso. */
  unavailableReason?: string | null;
}

export interface TicketAssignmentNotice {
  ticketId: number;
  ticketNumber: string;
  subject: string;
  priority: string;
  assignedStaffId: number;
  assignedByName?: string | null;
  departmentName?: string | null;
  resolutionDueAt?: string | null;
}

/** El hub solo manda identificadores: el detalle se relee del servidor. */
export interface TicketStatusChangeNotice {
  ticketId: number;
  ticketNumber: string;
  departmentId?: number | null;
  oldStatus?: string | null;
  newStatus?: string | null;
  actorStaffId?: number | null;
  actorName?: string | null;
}

/** El hub solo manda identificadores: el detalle se relee del servidor. */
export interface TicketNewMessageNotice {
  ticketId: number;
  ticketNumber: string;
  departmentId?: number | null;
  messageId?: number | null;
  direction?: string | null;
  authorName?: string | null;
  createdAt?: string | null;
}

/** El hub solo manda identificadores; asunto y detalle pueden faltar. */
export interface TicketSlaNotice {
  ticketId: number;
  ticketNumber: string;
  departmentId?: number | null;
  subject?: string | null;
  noticeType?: "breach" | "warning" | null;
  details?: string | null;
  assignedStaffId?: number | null;
}

export interface TicketContactOption {
  id: number;
  fullName: string;
  email: string | null;
  phone: string | null;
  position: string | null;
  isPrimary: boolean;
}

export interface TicketClientOption {
  id: number;
  code: string;
  name: string;
  taxId: string | null;
  contacts: TicketContactOption[];
}

export interface TicketTopicOption {
  id: number;
  name: string;
  defaultDepartmentId: number | null;
  defaultPriority: string;
  slaPolicyId: number | null;
  suggestedForm?: string | null;
  suggestedFormLabel?: string | null;
}

export interface TicketProductLineOption {
  id: number;
  code: string;
  name: string;
}

export interface TicketDepartmentOption {
  id: number;
  name: string;
  sedeName?: string | null;
  parentId?: number | null;
}

export interface TicketCreateOptionsResponse {
  clients: TicketClientOption[];
  topics: TicketTopicOption[];
  productLines: TicketProductLineOption[];
  departments: TicketDepartmentOption[];
  assignableStaff: TicketStaffOptionResponse[];
}

export interface CreateManualTicketRequest {
  clientId?: number | null;
  contactId?: number | null;
  topicId?: number | null;
  productLineId?: number | null;
  productIds?: number[] | null;
  subject: string;
  initialMessage?: string | null;
  slaPolicyId?: number | null;
  priority?: string | null;
  departmentId?: number | null;
  assignedStaffId?: number | null;
  emailId?: number | null;
}

/** Par completo: null es «sin cliente» o «sin contacto», no «sin cambio». */
export interface ChangeTicketClientRequest {
  clientId: number | null;
  contactId: number | null;
}

/** Espejo de TicketClientImpactResponse: cuántos registros pasarían al cliente nuevo. */
export interface TicketClientImpact {
  claims: number;
  withdrawals: number;
  discrepancyLines: number;
  correctiveActionSheets: number;
  creditRequests: number;
  tasks: number;
  /** Con alguno de estos registros, el ticket no puede quedar sin cliente. */
  requiresClient: boolean;
}

export interface UpdateTicketDetailsRequest {
  subject?: string | null;
  topicId?: number | null;
  priority?: string | null;
  departmentId?: number | null;
  productLineId?: number | null;
  productIds?: number[] | null;
}

export interface BulkAssignTicketsRequest {
  ticketIds: number[];
  staffId: number | null;
}

export interface BulkPriorityTicketsRequest {
  ticketIds: number[];
  priority: string;
}

export interface BulkActionResult {
  updatedCount: number;
  totalRequested: number;
}

/** Motivo del catálogo de tickets, tal como lo lista su pantalla de administración. */
export interface TicketTopicResponse {
  id: number;
  name: string;
  defaultDepartmentId: number | null;
  defaultDepartmentName: string | null;
  /** Emergencia | Alta | Normal | Baja. */
  defaultPriority: string;
  suggestedForm?: string | null;
  suggestedFormLabel?: string | null;
  isActive: boolean;
  /** Cuántos tickets lo usan: con uno solo ya no se puede borrar, solo desactivar. */
  ticketCount: number;
  updatedAt: string;
}

/** Contadores de las pastillas: los calcula la busqueda, no la pagina que se ve. */
export interface TicketTopicCounts {
  all: number;
  active: number;
  inactive: number;
}

/** Respuesta paginada del catalogo de motivos (GET /api/ticket-topics). */
export interface TicketTopicListResponse {
  items: TicketTopicResponse[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  counts: TicketTopicCounts;
}

export interface TicketTopicTaskTemplateAttachmentResponse {
  id: number;
  fileName: string;
  contentType: string;
  sizeBytes: number;
}

export interface TicketTopicTaskTemplateResponse {
  id: number;
  topicId: number;
  sortOrder: number;
  title: string;
  description: string | null;
  assigneeMode: string;
  assignedStaffId: number | null;
  assignedStaffName: string | null;
  dueQty: number | null;
  dueUnit: string | null;
  attachments: TicketTopicTaskTemplateAttachmentResponse[];
  updatedAt: string;
}

export interface SaveTicketTopicRequest {
  name: string;
  defaultDepartmentId: number | null;
  defaultPriority?: string;
  suggestedForm?: string | null;
  isActive?: boolean;
}

/** Opción de veredicto para el selector del diálogo "Actualizar ticket". */
export interface TicketVerdictOption {
  id: number;
  name: string;
}

/** Veredicto del catálogo, tal como lo lista su pantalla de administración. */
export interface TicketVerdictResponse {
  id: number;
  name: string;
  isActive: boolean;
  /** Cuántos tickets lo usan: con uno solo ya no se puede borrar, solo desactivar. */
  ticketCount: number;
  updatedAt: string;
}

/** Contadores de las pastillas: los calcula la busqueda, no la pagina que se ve. */
export interface TicketVerdictCounts {
  all: number;
  active: number;
  inactive: number;
}

/** Respuesta paginada del catalogo de veredictos (GET /api/ticket-verdicts). */
export interface TicketVerdictListResponse {
  items: TicketVerdictResponse[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  counts: TicketVerdictCounts;
}

export interface SaveTicketVerdictRequest {
  name: string;
  isActive?: boolean;
}

export interface StaffActivityItem {
  id: string;
  category: "tickets" | "tasks" | "forms" | "system" | "access";
  action: string;
  title: string;
  description: string;
  entityType?: "ticket" | "task" | "claim" | "discrepancy" | "withdrawal" | "hca" | "audit";
  entityId?: string;
  linkTo?: string | null;
  timestamp: string;
  details?: string | null;
}

export interface StaffActivityCounts {
  all: number;
  tickets: number;
  tasks: number;
  forms: number;
  system: number;
  /** Inicios de sesión e intentos fallidos. */
  access: number;
}

export interface StaffActivityResponse {
  items: StaffActivityItem[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  counts: StaffActivityCounts;
}

export type NotificationKind =
  | "TicketAssigned"
  | "TicketStatusChanged"
  | "TicketClientReply"
  | "TicketInternalNote"
  | "TicketReply"
  | "TicketSlaWarning"
  | "TicketSlaBreach"
  | "TicketEscalated"
  | "EmailAssigned"
  | "EmailReceived"
  | "TaskAssigned"
  | "TaskComment"
  | "TaskCompleted"
  | "TaskCancelled"
  | "TaskReopened";

/** Notificación guardada para la persona conectada. */
export interface AppNotification {
  id: number;
  kind: NotificationKind;
  title: string;
  body: string | null;
  /** Ruta del panel a la que lleva. */
  link: string;
  ticketId: number | null;
  emailId: number | null;
  actorName: string | null;
  createdAt: string;
  readAt: string | null;
}

export interface NotificationPage {
  items: AppNotification[];
  unreadCount: number;
  hasMore: boolean;
}
