'use client';

import { useLogout } from '@/lib/hooks/use-auth';
import { AuthGuard } from './auth/_components/auth-guard';
import { useAuthStore } from '@/lib/stores/auth-store';
import { LogOut } from "lucide-react";

function HomePage() {
  const { user, tenants } = useAuthStore();
  const logout = useLogout();

  return (
    <div className="min-h-screen bg-gray-50 p-8 dark:bg-gray-950">
      <div className="mx-auto max-w-2xl">
        <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Dashboard
            </h1>
            <button
              onClick={() => logout.mutate()}
              className="flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>

          <div className="mt-6 space-y-4">
            <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-800">
              <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">
                User Info
              </h3>
              <div className="mt-2 space-y-1 text-sm text-gray-900 dark:text-white">
                <p>
                  <span className="text-gray-500">Name:</span>{' '}
                  {user?.firstName} {user?.lastName}
                </p>
                <p>
                  <span className="text-gray-500">Email:</span> {user?.email}
                </p>
                <p>
                  <span className="text-gray-500">Username:</span>{' '}
                  {user?.username || 'Not set'}
                </p>
                <p>
                  <span className="text-gray-500">Role:</span> {user?.role}
                </p>
                <p>
                  <span className="text-gray-500">Email Verified:</span>{' '}
                  {user?.emailVerified ? '✅' : '❌'}
                </p>
                <p>
                  <span className="text-gray-500">Phone Verified:</span>{' '}
                  {user?.phoneVerified ? '✅' : '❌'}
                </p>
              </div>
            </div>

            {tenants.length > 0 && (
              <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-800">
                <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  Tenant Memberships
                </h3>
                <div className="mt-2 space-y-2">
                  {tenants.map((t) => (
                    <div
                      key={t.tenantId}
                      className="flex items-center justify-between rounded-md border border-gray-200 p-3 dark:border-gray-700"
                    >
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">
                          {t.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {t.role} • {t.position || t.businessType}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <AuthGuard>
      <HomePage />
    </AuthGuard>
  );
}