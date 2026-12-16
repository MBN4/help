import { ProfileOverview } from '@/components/home/profile-overview';
import { DailyPick } from '@/components/home/daily-pick';

export default function AccountProfilePage() {
  return (
    <div className="space-y-6">
      <ProfileOverview />
      <DailyPick />
    </div>
  );
}
