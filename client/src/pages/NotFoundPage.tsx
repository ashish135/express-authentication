import { Link } from 'react-router-dom';
import { AuthLayout } from '../components/AuthLayout';

export function NotFoundPage() {
  return (
    <AuthLayout title="Page not found" subtitle="The page you are looking for doesn't exist.">
      <Link className="btn btn--primary" to="/">
        Go home
      </Link>
    </AuthLayout>
  );
}
