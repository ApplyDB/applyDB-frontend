/** The single swap point: HTTP implementations replace the mocks one service at a time. */
import { USE_API } from '@/lib/config';
import { authService as apiAuthService } from './api/authService';
import { templateService as apiTemplateService } from './api/templateService';
import { applicationService as apiApplicationService } from './api/applicationService';
import { authService as mockAuthService } from './mock/auth.service';
import { templateService as mockTemplateService } from './mock/template.service';
import { applicationService as mockApplicationService } from './mock/application.service';

// Auth, templates and applications talk to the backend when VITE_API_URL is set, otherwise they use the mocks
export const authService = USE_API ? apiAuthService : mockAuthService;
export const templateService = USE_API ? apiTemplateService : mockTemplateService;
export const applicationService = USE_API ? apiApplicationService : mockApplicationService;

export { userService } from './mock/user.service';