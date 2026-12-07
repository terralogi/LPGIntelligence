import { LiveNotConnected } from '@/components/mode/LiveNotConnected';
import { getAppMode } from '@/lib/app-mode-server';

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  if (getAppMode() === 'live') return <LiveNotConnected area="customer app" />;
  return <>{children}</>;
}
