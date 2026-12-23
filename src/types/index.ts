export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  /** False for Google-only accounts. The mock leaves it out. */
  hasPassword?: boolean;
}

/** Frontend view of a session. Real tokens will be issued and rotated by the backend. */
export interface Session {
  userId: string;
  expiresAt: string;
}

export type FieldType =
  'TEXT' | 'TEXTAREA' | 'NUMBER' | 'DATE' | 'BOOLEAN' | 'SELECT' | 'MULTI_SELECT' | 'URL' | 'FILE';

interface BaseField {
  /** Stable identifier. Values are keyed by it, so renaming never loses data. */
  id: string;
  name: string;
  required: boolean;
  placeholder?: string;
}

export interface SelectOption {
  id: string;
  label: string;
}

export type TemplateField =
  | (BaseField & { type: 'TEXT' | 'TEXTAREA'; maxLength?: number })
  | (BaseField & { type: 'NUMBER'; min?: number; max?: number })
  | (BaseField & { type: 'SELECT' | 'MULTI_SELECT'; options: SelectOption[] })
  | (BaseField & { type: 'DATE' | 'BOOLEAN' | 'URL' | 'FILE' });

export interface Template {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  fields: TemplateField[];
  createdAt: string;
  updatedAt: string;
}

/** A private copy of a template's structure, taken when the application is created. */
export interface ApplicationSchemaSnapshot {
  templateId: string;
  templateName: string;
  capturedAt: string;
  fields: TemplateField[];
}

export interface ApplicationFile {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  /** Data URL in the mock; a hosted URL once uploads are real. */
  url: string;
}

export type FieldValue = string | number | boolean | string[] | ApplicationFile | null;
/** Keyed by field id. SELECT values store option ids. */
export type ApplicationData = Record<string, FieldValue>;

export const APPLICATION_STATUSES = ['Applied', 'Assessment', 'Interview', 'Offer', 'Rejected'] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export interface Application {
  id: string;
  ownerId: string;
  index: number;
  company: string;
  position: string;
  appliedDate: string;
  status: ApplicationStatus;
  notes: string;
  schema: ApplicationSchemaSnapshot;
  data: ApplicationData;
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  id: string;
  ownerId: string;
  message: string;
  link?: string;
  at: string;
}

export interface Notification {
  id: string;
  ownerId: string;
  title: string;
  body: string;
  link: string;
  at: string;
  read: boolean;
}

export interface DashboardStats {
  totalApplications: number;
  templates: number;
  inProgress: number;
  offers: number;
  byStatus: Record<ApplicationStatus, number>;
}

export type CreateApplicationDto = Pick<
  Application,
  'company' | 'position' | 'appliedDate' | 'status' | 'notes' | 'data'
> & { templateId: string };

export type UpdateApplicationDto = Partial<
  Pick<Application, 'company' | 'position' | 'appliedDate' | 'status' | 'notes' | 'data'>
> & { fields?: TemplateField[] };

export type TemplateDto = Pick<Template, 'name' | 'description' | 'fields'>;
export type UpdateProfileDto = Pick<User, 'name' | 'email'> & {
  avatarUrl?: string;
  /** Needed only when the email changes. */
  currentPassword?: string;
};
export interface RegisterDto {
  name: string;
  email: string;
  password: string;
}

export type ApplicationSortKey = 'index' | 'company' | 'position' | 'appliedDate' | 'status' | 'template';

export interface ApplicationSearchParams {
  q?: string;
  company?: string;
  status?: ApplicationStatus[];
  /** Exact applied date. Don't combine with from or to. */
  date?: string;
  from?: string;
  to?: string;
  sort?: ApplicationSortKey;
  dir?: 'asc' | 'desc';
  page?: number;
  size?: number;
}

export interface ApplicationPage {
  items: Application[];
  page: number;
  size: number;
  total: number;
  totalPages: number;
}
