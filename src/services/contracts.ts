import type * as T from '@/types';

/** UI code depends only on these. An HTTP implementation can replace the mocks one for one. */
export interface AuthService {
  getCurrentUser(): Promise<T.User | null>;
  login(email: string, password: string): Promise<T.User>;
  register(data: T.RegisterDto): Promise<T.User>;
  requestPasswordReset(email: string): Promise<void>;
  logout(): Promise<void>;
}
export interface ApplicationService {
  getById(id: string): Promise<T.Application>;
  create(data: T.CreateApplicationDto): Promise<T.Application>;
  update(id: string, data: T.UpdateApplicationDto): Promise<T.Application>;
  delete(id: string): Promise<void>;
  search(params: T.ApplicationSearchParams): Promise<T.ApplicationPage>;
}
export interface TemplateService {
  getAll(): Promise<T.Template[]>;
  getById(id: string): Promise<T.Template>;
  create(data: T.TemplateDto): Promise<T.Template>;
  update(id: string, data: T.TemplateDto): Promise<T.Template>;
  duplicate(id: string): Promise<T.Template>;
  delete(id: string): Promise<void>;
}
export interface UserService {
  updateProfile(data: T.UpdateProfileDto): Promise<T.User>;
  changePassword(current: string, next: string): Promise<void>;
  getDashboardStats(): Promise<T.DashboardStats>;
}
export interface FileService {
  /** The largest file the service accepts, in bytes. */
  readonly maxBytes: number;
  /** Stores the file and returns the object an application keeps as a FILE value. */
  upload(file: File): Promise<T.ApplicationFile>;
}