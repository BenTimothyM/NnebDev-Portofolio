import { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../hooks/useAuth';
import { AdminTableSkeleton } from './Skeletons';

export function ProtectedRoute({ children }) {
  const { session, loading, sessionExpired, clearExpiredFlag } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (!loading && !session && sessionExpired) {
      toast.error('Session expired. Please log in again.');
      clearExpiredFlag();
    }
  }, [loading, session, sessionExpired, clearExpiredFlag]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl p-6">
        <AdminTableSkeleton rows={5} />
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
