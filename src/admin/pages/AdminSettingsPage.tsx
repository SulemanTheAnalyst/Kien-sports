import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { API_BASE_URL } from '../../services/api';
import { Badge, Card, CardHeader } from '../ui';

/**
 * Settings (read-only by design). Account management (name, phone, password
 * reset) uses the same customer account flow; role and credential changes
 * require an explicitly authorized backend operation and are deliberately not
 * exposed here.
 */
export function AdminSettingsPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-neutral-900">Settings</h1>
        <p className="mt-1 text-sm text-neutral-500">Panel configuration and account information.</p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Your Account" />
          <div className="space-y-2 px-5 py-4 text-sm">
            <div className="flex justify-between"><span className="text-neutral-500">Name</span><span className="font-medium">{user?.firstName} {user?.lastName}</span></div>
            <div className="flex justify-between"><span className="text-neutral-500">Email</span><span className="font-medium">{user?.email}</span></div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-500">Roles</span>
              <span className="flex gap-1">{user?.roles.map((r) => <Badge key={r} tone={r === 'ADMIN' ? 'dark' : 'neutral'}>{r}</Badge>)}</span>
            </div>
            <p className="pt-2 text-xs text-neutral-500">
              Profile details and password are managed in the <Link to="/account" className="underline">customer account area</Link>.
            </p>
          </div>
        </Card>

        <Card>
          <CardHeader title="Panel Configuration" />
          <div className="space-y-2 px-5 py-4 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-neutral-500">API endpoint</span>
              <span className="truncate font-medium">{API_BASE_URL}</span>
            </div>
            <div className="flex justify-between"><span className="text-neutral-500">Base URL source</span><span className="font-medium">VITE_API_BASE_URL</span></div>
            <p className="pt-2 text-xs text-neutral-500">
              No server-side secrets (database credentials, JWT signing keys, payment keys) are present in the frontend
              environment. Authorization for every admin operation is enforced by the backend.
            </p>
          </div>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader title="Security Model" />
          <ul className="list-inside list-disc space-y-1.5 px-5 py-4 text-sm text-neutral-600">
            <li>Admin access requires the ADMIN role, verified by the server on every request - not just hidden navigation.</li>
            <li>The access token lives in memory only; refresh uses the httpOnly cookie set by the backend.</li>
            <li>Expired sessions are handled automatically; sensitive actions require confirmation and are audit-logged.</li>
            <li>Payment status changes are only possible through the verified payment webhook workflow.</li>
            <li>Inventory changes are transactional, recorded as movements, and can never make stock negative.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
