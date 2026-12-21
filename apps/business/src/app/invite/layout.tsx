import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';

export default function InviteLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background">
          <Loader2 size={20} className="animate-spin text-growth" />
        </div>
      }
    >
      {children}
    </Suspense>
  );
}
