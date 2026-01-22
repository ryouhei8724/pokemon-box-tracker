import { Dashboard } from '@/components/Dashboard';
import { RecentBoxes } from '@/components/RecentBoxes';
import { UpdatePricesButton } from '@/components/UpdatePricesButton';

export default function Home() {
  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <Dashboard />
      </div>
      <div className="flex justify-end">
        <UpdatePricesButton />
      </div>
      <RecentBoxes />
    </div>
  );
}
