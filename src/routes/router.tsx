import { createBrowserRouter, Link } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { ForgotPasswordPage, LoginPage, RegisterPage } from '@/features/auth/AuthPages';
import { OAuthSuccessPage } from '@/features/auth/OAuthSuccessPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { ApplicationsPage } from '@/features/applications/ApplicationsPage';
import { NewApplicationPage } from '@/features/applications/NewApplicationPage';
import { ApplicationDetailsPage } from '@/features/applications/ApplicationDetailsPage';
import { TemplatesPage } from '@/features/templates/TemplatesPage';
import { TemplateEditorPage } from '@/features/templates/TemplateEditorPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/misc';

const NotFound = () => (
  <EmptyState
    title="Page not found"
    description="There’s nothing filed at this address."
    action={
      <Button asChild>
        <Link to="/">Back to dashboard</Link>
      </Button>
    }
  />
);

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/oauth/success', element: <OAuthSuccessPage /> },
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <DashboardPage /> },
      { path: '/applications', element: <ApplicationsPage /> },
      { path: '/applications/new', element: <NewApplicationPage /> },
      { path: '/applications/:id', element: <ApplicationDetailsPage /> },
      { path: '/templates', element: <TemplatesPage /> },
      { path: '/templates/new', element: <TemplateEditorPage /> },
      { path: '/templates/:id', element: <TemplateEditorPage /> },
      { path: '/settings', element: <SettingsPage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
]);