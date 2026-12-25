import { Link, useNavigate } from 'react-router-dom';
import {
  Award,
  CalendarCheck2,
  CalendarClock,
  CalendarDays,
  HandCoins,
  Plus,
  ReceiptIndianRupee,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button } from '../components/common/Button.jsx';
import { Card, StatCard } from '../components/common/Card.jsx';
import { EmptyState } from '../components/common/Feedback.jsx';
import { useData } from '../context/DataContext.jsx';
import { formatDateTime, formatINR, formatNumber } from '../utils/formatters.js';

function CurrencyTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 shadow-lg text-xs">
      {label && <p className="font-semibold text-slate-900 mb-1.5">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.name} className="flex items-center justify-between gap-4">
            <span className="text-slate-600">{entry.name}</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {typeof entry.value === 'number' && entry.dataKey !== 'value'
                ? formatINR(entry.value, true)
                : formatNumber(entry.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { dashboardMetrics, auditLogs, activeMembers } = useData();
  const navigate = useNavigate();

  const m = dashboardMetrics;
  const recentActivity = auditLogs.slice(0, 8);
  const hasSampleData = activeMembers.some((mem) => mem.dataSource === 'sample');

  return (
    <div className="space-y-6">
      {/* Page Intro & Quick Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
            MAAGIC Administration Overview
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Live membership, event, contribution, and expense summary for Alumni Association of GIC
            BBK.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={Plus}
            onClick={() => navigate('/admin/events/new')}
          >
            New Event
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={Plus}
            onClick={() => navigate('/admin/members/new')}
          >
            Add Member
          </Button>
        </div>
      </div>

      {hasSampleData && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
          <p>
            <strong>Demo Sample Data Active:</strong> Initial sample records are loaded so you can
            explore every screen. Import official MAAGIC CSV records or clear sample data anytime in{' '}
            <Link to="/admin/settings" className="font-semibold underline hover:text-navy-900">
              Settings &amp; CSV Import
            </Link>
            .
          </p>
        </div>
      )}

      {/* Section 1: Members Summary */}
      <div>
        <h3 className="mb-3 text-xs font-semibold tracking-wide text-slate-500">
          Members Overview
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            label="Total Members"
            value={formatNumber(m.totalMembers)}
            subtext="Active alumni registered"
            icon={Users}
            accent="navy"
            onClick={() => navigate('/admin/members')}
          />
          <StatCard
            label="Life Members"
            value={formatNumber(m.totalLifeMembers)}
            subtext={`${formatINR(m.totalLifeContributions, true)} contributed`}
            icon={Award}
            accent="green"
            onClick={() => navigate('/admin/life-members')}
          />
          <StatCard
            label="General Members"
            value={formatNumber(m.totalGeneralMembers)}
            subtext={`${formatINR(m.totalGeneralContributions, true)} contributed`}
            icon={UserCheck}
            accent="amber"
            onClick={() => navigate('/admin/general-members')}
          />
        </div>
      </div>

      {/* Section 2: Financial Summary */}
      <div>
        <h3 className="mb-3 text-xs font-semibold tracking-wide text-slate-500">
          Financial Position (Dynamically Calculated)
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Contributions"
            value={formatINR(m.totalMemberContributions)}
            subtext="Life + General member funds"
            icon={HandCoins}
            accent="navy"
            onClick={() => navigate('/admin/contributions')}
          />
          <StatCard
            label="Total Event Donations"
            value={formatINR(m.totalEventDonations)}
            subtext="Member & non-member event support"
            icon={TrendingUp}
            accent="green"
            onClick={() => navigate('/admin/contributions')}
          />
          <StatCard
            label="Total Expenses"
            value={formatINR(m.totalExpenses)}
            subtext="Recorded event expenditures"
            icon={ReceiptIndianRupee}
            accent="red"
            onClick={() => navigate('/admin/expenses')}
          />
          <StatCard
            label="Available Balance"
            value={formatINR(m.availableBalance)}
            subtext="Contributions + Donations − Expenses"
            icon={Wallet}
            accent={m.availableBalance >= 0 ? 'green' : 'red'}
            onClick={() => navigate('/admin/reports')}
          />
        </div>
      </div>

      {/* Section 3: Events Summary */}
      <div>
        <h3 className="mb-3 text-xs font-semibold tracking-wide text-slate-500">
          Events Overview
        </h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            label="Total Events"
            value={formatNumber(m.totalEvents)}
            subtext="All active association events"
            icon={CalendarDays}
            accent="navy"
            onClick={() => navigate('/admin/events')}
          />
          <StatCard
            label="Upcoming / Ongoing Events"
            value={formatNumber(m.upcomingEventsCount)}
            subtext="Scheduled & active programmes"
            icon={CalendarClock}
            accent="amber"
            onClick={() => navigate('/admin/events')}
          />
          <StatCard
            label="Completed Events"
            value={formatNumber(m.completedEventsCount)}
            subtext="Concluded & auditable events"
            icon={CalendarCheck2}
            accent="green"
            onClick={() => navigate('/admin/events')}
          />
        </div>
      </div>

      {/* Charts Row 1: Life vs General Members + Contributions by Month */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card
          title="Life Members vs General Members"
          subtitle="Active membership composition"
          className="lg:col-span-5"
        >
          {m.totalMembers === 0 ? (
            <EmptyState title="No members yet" description="Add members to view distribution." />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={m.membershipSplit}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={56}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {m.membershipSplit.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CurrencyTooltip />} />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card
          title="Contributions by Month"
          subtitle="Monthly inflows from member contributions and event donations"
          className="lg:col-span-7"
        >
          {m.monthlyContributions.length === 0 ? (
            <EmptyState
              title="No contribution history"
              description="Record contributions or donations to plot monthly trends."
            />
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={m.monthlyContributions}
                  margin={{ top: 8, right: 12, left: 4, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
                  />
                  <Tooltip content={<CurrencyTooltip />} />
                  <Legend />
                  <Bar
                    dataKey="contributions"
                    name="Member Contributions"
                    fill="#0f2544"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="donations"
                    name="Event Donations"
                    fill="#15803d"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Charts Row 2: Event Donations & Event Expenses */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Event Donations" subtitle="Total donations received per event">
          {m.eventFinancialSeries.length === 0 ? (
            <EmptyState title="No events yet" description="Create an event to track donations." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={m.eventFinancialSeries}
                  margin={{ top: 8, right: 12, left: 4, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="shortName" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
                  />
                  <Tooltip content={<CurrencyTooltip />} />
                  <Bar dataKey="donations" name="Donations Received" fill="#15803d" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="Event Expenses" subtitle="Total expenses disbursed per event">
          {m.eventFinancialSeries.length === 0 ? (
            <EmptyState title="No expenses yet" description="Record event expenses to compare." />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={m.eventFinancialSeries}
                  margin={{ top: 8, right: 12, left: 4, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="shortName" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
                  />
                  <Tooltip content={<CurrencyTooltip />} />
                  <Bar dataKey="expenses" name="Event Expenses" fill="#dc2626" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Chart Row 3: Event-wise Financial Summary + Recent Activity */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <Card
          title="Event-wise Financial Summary"
          subtitle="Donation requirement, donations received, expenses, and net balance"
          action={
            <Link
              to="/admin/reports"
              className="text-xs font-semibold text-navy-800 hover:underline"
            >
              Full Reports
            </Link>
          }
          className="xl:col-span-7"
        >
          {m.eventFinancialSeries.length === 0 ? (
            <EmptyState
              title="No event financial records"
              description="Create events and log donations or expenses to see financial summaries."
            />
          ) : (
            <div className="space-y-5">
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={m.eventFinancialSeries}
                    margin={{ top: 8, right: 12, left: 4, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="shortName" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
                    />
                    <Tooltip content={<CurrencyTooltip />} />
                    <Legend />
                    <Bar dataKey="required" name="Target Required" fill="#94a3b8" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="donations" name="Donations" fill="#15803d" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="expenses" name="Expenses" fill="#dc2626" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="overflow-x-auto border-t border-slate-100 pt-3">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="text-slate-500 border-b border-slate-100">
                      <th className="py-2 pr-3 font-semibold">Event</th>
                      <th className="py-2 px-2 text-right font-semibold">Donations</th>
                      <th className="py-2 px-2 text-right font-semibold">Expenses</th>
                      <th className="py-2 pl-2 text-right font-semibold">Net Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {m.eventFinancialSeries.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50">
                        <td className="py-2.5 pr-3 font-medium text-slate-900">
                          <Link
                            to={`/admin/events/${row.id}`}
                            className="hover:text-navy-700 hover:underline"
                          >
                            {row.name}
                          </Link>
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-emerald-700">
                          {formatINR(row.donations, true)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-rose-700">
                          {formatINR(row.expenses, true)}
                        </td>
                        <td
                          className={`py-2.5 pl-2 text-right font-mono font-semibold tabular-nums ${
                            row.balance >= 0 ? 'text-emerald-800' : 'text-rose-700'
                          }`}
                        >
                          {formatINR(row.balance, true)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Card>

        <Card
          title="Recent Activity"
          subtitle="Latest member, financial, event, and policy actions"
          action={
            <Link
              to="/admin/audit-logs"
              className="text-xs font-semibold text-navy-800 hover:underline"
            >
              Audit Log
            </Link>
          }
          className="xl:col-span-5"
        >
          {recentActivity.length === 0 ? (
            <EmptyState
              title="No recent activity"
              description="Administrative changes will appear here automatically."
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {recentActivity.map((item) => (
                <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900">{item.action}</p>
                    <span className="text-[11px] text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
                      {formatDateTime(item.timestamp)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {item.user} · {item.recordLabel}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
