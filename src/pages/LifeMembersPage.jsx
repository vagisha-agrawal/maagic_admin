import { useNavigate } from 'react-router-dom';
import { Award, HandCoins } from 'lucide-react';
import { Button } from '../components/common/Button.jsx';
import { StatCard } from '../components/common/Card.jsx';
import { useData } from '../context/DataContext.jsx';
import { formatINR, formatNumber } from '../utils/formatters.js';
import { MembersPage } from './MembersPage.jsx';

export function LifeMembersPage() {
  const { dashboardMetrics } = useData();
  const navigate = useNavigate();

  return (
    <MembersPage
      fixedType="Life Member"
      pageHeader={{
        title: 'Life Members',
        subtitle: 'Permanent alumni life members and their cumulative corpus contributions.',
        extraActions: (
          <Button
            variant="success"
            size="sm"
            icon={HandCoins}
            onClick={() => navigate('/admin/life-members/contributions')}
          >
            Life Contributions
          </Button>
        ),
      }}
      summarySlot={
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard
            label="Total Life Members"
            value={formatNumber(dashboardMetrics.totalLifeMembers)}
            subtext="Active permanent alumni life members"
            icon={Award}
            accent="green"
          />
          <StatCard
            label="Total Life Member Contributions"
            value={formatINR(dashboardMetrics.totalLifeContributions)}
            subtext="Calculated dynamically from recorded contributions"
            icon={HandCoins}
            accent="green"
            onClick={() => navigate('/admin/life-members/contributions')}
          />
        </div>
      }
    />
  );
}
