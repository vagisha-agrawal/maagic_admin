import { useNavigate } from 'react-router-dom';
import { HandCoins, UserCheck } from 'lucide-react';
import { Button } from '../components/common/Button.jsx';
import { StatCard } from '../components/common/Card.jsx';
import { useData } from '../context/DataContext.jsx';
import { formatINR, formatNumber } from '../utils/formatters.js';
import { MembersPage } from './MembersPage.jsx';

export function GeneralMembersPage() {
  const { dashboardMetrics } = useData();
  const navigate = useNavigate();

  return (
    <MembersPage
      fixedType="General Member"
      pageHeader={{
        title: 'General Members',
        subtitle: 'Registered general alumni members and their cumulative contribution ledger.',
        extraActions: (
          <Button
            variant="warning"
            size="sm"
            icon={HandCoins}
            onClick={() => navigate('/admin/general-members/contributions')}
          >
            General Contributions
          </Button>
        ),
      }}
      summarySlot={
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard
            label="Total General Members"
            value={formatNumber(dashboardMetrics.totalGeneralMembers)}
            subtext="Active registered general alumni members"
            icon={UserCheck}
            accent="amber"
          />
          <StatCard
            label="Total General Member Contributions"
            value={formatINR(dashboardMetrics.totalGeneralContributions)}
            subtext="Calculated dynamically from individual contribution records"
            icon={HandCoins}
            accent="amber"
            onClick={() => navigate('/admin/general-members/contributions')}
          />
        </div>
      }
    />
  );
}
