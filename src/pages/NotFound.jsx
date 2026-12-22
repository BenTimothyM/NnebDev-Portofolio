import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { FooterCredit } from '../components/FooterCredit';

export function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <main className="flex flex-1 items-center justify-center px-6 py-16">
        <div className="card max-w-md space-y-4 p-8 text-center">
          <p className="type-mono-sm text-muted">404</p>
          <h1 className="type-h1 text-ink">page not found</h1>
          <p className="text-[14px] text-muted">
            The page you requested does not exist or has been moved.
          </p>
          <div className="pt-2">
            <Link to="/" className="btn-primary">
              <ArrowLeft className="h-4 w-4" />
              return home
            </Link>
          </div>
        </div>
      </main>
      <FooterCredit />
    </div>
  );
}
