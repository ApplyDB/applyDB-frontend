/** The single swap point: HTTP implementations replace the mocks one service at a time. */
import { USE_API } from '@/lib/config';
import { authService as apiAuthService } from './api/authService';
import { templateService as apiTemplateService } from './api/templateService';
import { applicationService as apiApplicationService } from './api/applicationService';
import { userService as apiUserService } from './api/userService';
import { fileService as apiFileService } from './api/fileService';
import { authService as mockAuthService } from './mock/auth.service';
import { templateService as mockTemplateService } from './mock/template.service';
import { applicationService as mockApplicationService } from './mock/application.service';
import { userService as mockUserService } from './mock/user.service';
import { fileService as mockFileService } from './mock/file.service';

// Everything talks to the backend when VITE_API_URL is set, otherwise it uses the mocks
export const authService = USE_API ? apiAuthService : mockAuthService;
export const templateService = USE_API ? apiTemplateService : mockTemplateService;
export const applicationService = USE_API ? apiApplicationService : mockApplicationService;
export const userService = USE_API ? apiUserService : mockUserService;
export const fileService = USE_API ? apiFileService : mockFileService;