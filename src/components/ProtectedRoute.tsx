import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

/**
 * ProtectedRoute wraps a component that requires authentication.
 * 
 * - If loading, renders a spinner.
 * - If unauthenticated, shows the auth modal and renders nothing.
 * - If authenticated, renders children.
 * 
 * This prevents protected components from mounting and making
 * API calls that would fail with 401.
 */
export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, requireAuth } = useAuth();
  const location = useLocation();

  useEffect(() => {
    // Wait for initial auth check to complete
    if (isLoading) return;

    // If not authenticated, trigger the auth modal
    if (!isAuthenticated) {
      requireAuth(location.pathname);
    }
  }, [isAuthenticated, isLoading, requireAuth, location.pathname]);

  // Show loading spinner while checking auth
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-24 text-center">
        <div className="h-12 w-12 rounded-full border-4 border-orange-500 border-t-transparent animate-spin mb-4" />
        <span className="text-xs font-bold text-slate-500">در حال بررسی...</span>
      </div>
    );
  }

  // If not authenticated, render nothing (wait for user to log in)
  if (!isAuthenticated) {
    return null;
  }

  // Authenticated — render children
  return <>{children}</>;
}
