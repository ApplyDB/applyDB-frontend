/** The single swap point: HTTP implementations replace the mocks one service at a time. */
import { USE_API } from '@/lib/config';
import { authService as apiAuthService } from './api/authService';
import { authService as mockAuthService } from './mock/auth.service';

// Auth talks to the backend when VITE_API_URL is set, otherwise it uses the mock
export const authService = USE_API ? apiAuthService : mockAuthService;

export { applicationService } from './mock/application.service';
export { templateService } from './mock/template.service';
export { userService } from './mock/user.service';