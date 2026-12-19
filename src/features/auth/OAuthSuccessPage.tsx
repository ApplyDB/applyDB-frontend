import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';

// Google sends the browser here after our backend sets the refresh cookie.
// AuthProvider already turns that cookie into a session on page load,
// so this page only waits for it and then redirects.
export function OAuthSuccessPage() {
  const { user, ready } = useAuth();
  if (!ready) {
    return (
      <p role="status" className="p-10 text-secondary">
        Signing you in…
      </p>
    );
  }
  return <Navigate to={user ? '/' : '/login?error=oauth_failed'} replace />;
}