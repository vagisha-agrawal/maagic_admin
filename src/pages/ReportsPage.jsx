import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { StatusBadge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { Card, StatCard } from '../components/common/Card.jsx';
import { useData } from '../context/DataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { computeEventFinancials, computeMemberFinancials } from '../services/dataService.js';
import { exportToCSV, formatDate, formatINR, triggerPrint } from '../utils/formatters.js';

const REPORT_TABS = [
  { id: 'overall', label: 'Overall Financial Report' },
  { id: 'member-contributions', label: 'Member Contribution Report' },
  { id: 'event-donations', label: 'Event Donation Report' },
  { id: 'event-expenses', label: 'Event Expense Report' },
  { id: 'event-balance', label: 'Event Profit / Balance Report' },
];

export function ReportsPage() {
  const {
    activeMembers,
    activeEvents,
    activeContributions,
    activeExpenses,
    dashboardMetrics,
  } = useData();
  const { toast } = useToast();
  const [activeReport, setActiveReport] = useState('overall');

  const memberMap = useMemo(
    () => Object.fromEntries(activeMembers.map((m) => [m.id, m])),
    [activeMembers]
  );
  const eventMap = useMemo(
    () => Object.fromEntries(activeEvents.map((e) => [e.id, e])),
    [activeEvents]
  );

  const memberReportRows = useMemo(() => {
    return activeMembers
      .map((m) => {
        const fin = computeMemberFinancials(m.id, activeContributions);
        return {
          id: m.id,
          memberNo: m.memberNo,
          name: m.name,
          membershipType: m.membershipType,
          totalContribution: fin.totalContribution,
          eventDonations: fin.totalEventDonations,
          grandTotal: fin.grandTotal,
        };
      })
      .sort((a, b) => b.totalContribution - a.totalContribution);
  }, [activeMembers, activeContributions]);

  const eventDonationRows = useMemo(() => {
    return activeContributions
      .filter((c) => c.contributionType === 'event_donation')
      .map((c) => ({
        id: c.id,
        eventName: eventMap[c.eventId]?.name || 'Event',
        donor: memberMap[c.memberId]?.name || c.donorName,
        donorType: c.isMemberDonor ? c.membershipType : 'Non-Member',
        amount: Number(c.amount) || 0,
        date: c.date,
        paymentMethod: c.paymentMethod,
      }))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }, [activeContributions, eventMap, memberMap]);

  const eventExpenseRows = useMemo(() => {
    return activeExpenses
      .map((e) => ({
        id: e.id,
        eventName: eventMap[e.eventId]?.name || 'Event',
        category: e.category,
        paidTo: e.paidTo,
        amount: Number(e.amount) || 0,
        date: e.date,
      }))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }, [activeExpenses, eventMap]);

  const eventBalanceRows = useMemo(() => {
    return activeEvents.map((ev) => {
      const fin = computeEventFinancials(ev, activeContributions, activeExpenses);
      return {
        id: ev.id,
        name: ev.name,
        status: ev.status,
        donationRequired: fin.donationRequired,
        totalDonations: fin.totalDonations,
        totalExpenses: fin.totalExpenses,
        balance: fin.balance,
      };
    });
  }, [activeEvents, activeContributions, activeExpenses]);

  const handleExportCurrentReport = () => {
    if (activeReport === 'member-contributions') {
      exportToCSV(
        'maagic_member_contribution_report',
        [
          { key: 'memberNo', label: 'Member No.' },
          { key: 'name', label: 'Member' },
          { key: 'membershipType', label: 'Membership Type' },
          { key: 'totalContribution', label: 'Total Contribution (INR)' },
          { key: 'eventDonations', label: 'Event Donations (INR)' },
        ],
        memberReportRows
      );
    } else if (activeReport === 'event-donations') {
      exportToCSV(
        'maagic_event_donation_report',
        [
          { key: 'eventName', label: 'Event' },
          { key: 'donor', label: 'Donor' },
          { key: 'donorType', label: 'Donor Type' },
          { key: 'amount', label: 'Amount (INR)' },
          { key: 'date', label: 'Date' },
        ],
        eventDonationRows
      );
    } else if (activeReport === 'event-expenses') {
      exportToCSV(
        'maagic_event_expense_report',
        [
          { key: 'eventName', label: 'Event' },
          { key: 'category', label: 'Category' },
          { key: 'paidTo', label: 'Paid To' },
          { key: 'amount', label: 'Amount (INR)' },
          { key: 'date', label: 'Date' },
        ],
        eventExpenseRows
      );
    } else if (activeReport === 'event-balance') {
      exportToCSV(
        'maagic_event_balance_report',
        [
          { key: 'name', label: 'Event' },
          { key: 'donationRequired', label: 'Donation Required (INR)' },
          { key: 'totalDonations', label: 'Total Donations (INR)' },
          { key: 'totalExpenses', label: 'Total Expenses (INR)' },
          { key: 'balance', label: 'Net Balance (INR)' },
        ],
        eventBalanceRows
      );
    } else {
      exportToCSV(
        'maagic_overall_financial_report',
        [
          { key: 'metric', label: 'Financial Metric' },
          { key: 'amount', label: 'Amount (INR)' },
        ],
        [
          { metric: 'Life Member Contributions', amount: dashboardMetrics.totalLifeContributions },
          {
            metric: 'General Member Contributions',
            amount: dashboardMetrics.totalGeneralContributions,
          },
          { metric: 'Total Member Contributions', amount: dashboardMetrics.totalMemberContributions },
          { metric: 'Total Event Donations', amount: dashboardMetrics.totalEventDonations },
          { metric: 'Total Expenses', amount: dashboardMetrics.totalExpenses },
          { metric: 'Overall Available Balance', amount: dashboardMetrics.availableBalance },
        ]
      );
    }
    toast.success('Financial report exported to CSV.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Financial Reports</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Audit-ready financial statements calculated dynamically in Indian Rupees (INR).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
          <Button variant="outline" size="sm" icon={Download} onClick={handleExportCurrentReport}>
            Export CSV
          </Button>
          <Button variant="primary" size="sm" icon={Printer} onClick={triggerPrint}>
            Print / Save PDF
          </Button>
        </div>
      </div>

      {/* Report Selector */}
      <div className="no-print flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5">
        {REPORT_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveReport(tab.id)}
            className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeReport === tab.id
                ? 'bg-navy-900 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Report 1: Overall Financial Report */}
      {activeReport === 'overall' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Contributions"
              value={formatINR(dashboardMetrics.totalMemberContributions)}
              subtext={`Life: ${formatINR(dashboardMetrics.totalLifeContributions, true)} · General: ${formatINR(dashboardMetrics.totalGeneralContributions, true)}`}
              accent="navy"
            />
            <StatCard
              label="Total Event Donations"
              value={formatINR(dashboardMetrics.totalEventDonations)}
              subtext="Member & non-member event inflows"
              accent="green"
            />
            <StatCard
              label="Total Expenses"
              value={formatINR(dashboardMetrics.totalExpenses)}
              subtext="All event disbursements"
              accent="red"
            />
            <StatCard
              label="Overall Balance"
              value={formatINR(dashboardMetrics.availableBalance)}
              subtext="Net available association balance"
              accent={dashboardMetrics.availableBalance >= 0 ? 'green' : 'red'}
            />
          </div>

          <Card
            title="MAAGIC — Overall Financial Statement"
            subtitle="Members of Alumni Association of GIC BBK"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <th className="py-3 pr-4">Financial Head</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 pl-4 text-right">Amount (INR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-900">
                      Life Member Contributions
                    </td>
                    <td className="py-3 px-4 text-xs text-emerald-700">Inflow</td>
                    <td className="py-3 pl-4 text-right font-mono tabular-nums">
                      {formatINR(dashboardMetrics.totalLifeContributions)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-900">
                      General Member Contributions
                    </td>
                    <td className="py-3 px-4 text-xs text-emerald-700">Inflow</td>
                    <td className="py-3 pl-4 text-right font-mono tabular-nums">
                      {formatINR(dashboardMetrics.totalGeneralContributions)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-900">Event Donations</td>
                    <td className="py-3 px-4 text-xs text-emerald-700">Inflow</td>
                    <td className="py-3 pl-4 text-right font-mono tabular-nums">
                      {formatINR(dashboardMetrics.totalEventDonations)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-medium text-slate-900">Event Expenses</td>
                    <td className="py-3 px-4 text-xs text-rose-700">Outflow</td>
                    <td className="py-3 pl-4 text-right font-mono tabular-nums text-rose-700">
                      − {formatINR(dashboardMetrics.totalExpenses)}
                    </td>
                  </tr>
                  <tr className="bg-slate-50 font-bold">
                    <td className="py-3.5 pr-4 text-slate-900">Overall Available Balance</td>
                    <td className="py-3.5 px-4 text-xs text-slate-600">Net Position</td>
                    <td
                      className={`py-3.5 pl-4 text-right font-mono tabular-nums ${
                        dashboardMetrics.availableBalance >= 0
                          ? 'text-emerald-800'
                          : 'text-rose-700'
                      }`}
                    >
                      {formatINR(dashboardMetrics.availableBalance)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Report 2: Member Contribution Report */}
      {activeReport === 'member-contributions' && (
        <Card
          title="Member Contribution Report"
          subtitle="Cumulative contribution total per registered member"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pr-4">Member No.</th>
                  <th className="py-2.5 px-4">Member</th>
                  <th className="py-2.5 px-4">Membership Type</th>
                  <th className="py-2.5 pl-4 text-right">Total Contribution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {memberReportRows.map((row) => (
                  <tr key={row.id}>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-600">{row.memberNo}</td>
                    <td className="py-3 px-4 font-medium text-slate-900">{row.name}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={row.membershipType} showIcon={false} />
                    </td>
                    <td className="py-3 pl-4 text-right font-mono font-semibold tabular-nums text-emerald-800">
                      {formatINR(row.totalContribution)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold">
                  <td colSpan={3} className="py-3 pr-4 text-slate-900">
                    Grand Total Member Contributions
                  </td>
                  <td className="py-3 pl-4 text-right font-mono tabular-nums text-emerald-900">
                    {formatINR(dashboardMetrics.totalMemberContributions)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </Card>
      )}

      {/* Report 3: Event Donation Report */}
      {activeReport === 'event-donations' && (
        <Card
          title="Event Donation Report"
          subtitle="Complete donor-wise listing across all alumni events"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pr-4">Event</th>
                  <th className="py-2.5 px-4">Donor</th>
                  <th className="py-2.5 px-4">Date</th>
                  <th className="py-2.5 pl-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {eventDonationRows.map((row) => (
                  <tr key={row.id}>
                    <td className="py-3 pr-4 font-medium text-slate-900">{row.eventName}</td>
                    <td className="py-3 px-4 text-slate-700">
                      {row.donor}{' '}
                      <span className="text-xs text-slate-400">({row.donorType})</span>
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">{formatDate(row.date)}</td>
                    <td className="py-3 pl-4 text-right font-mono font-semibold tabular-nums text-emerald-800">
                      {formatINR(row.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold">
                  <td colSpan={3} className="py-3 pr-4 text-slate-900">
                    Grand Total Event Donations
                  </td>
                  <td className="py-3 pl-4 text-right font-mono tabular-nums text-emerald-900">
                    {formatINR(dashboardMetrics.totalEventDonations)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </Card>
      )}

      {/* Report 4: Event Expense Report */}
      {activeReport === 'event-expenses' && (
        <Card
          title="Event Expense Report"
          subtitle="Detailed disbursement statement by event and category"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pr-4">Event</th>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4">Paid To</th>
                  <th className="py-2.5 px-4">Date</th>
                  <th className="py-2.5 pl-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {eventExpenseRows.map((row) => (
                  <tr key={row.id}>
                    <td className="py-3 pr-4 font-medium text-slate-900">{row.eventName}</td>
                    <td className="py-3 px-4 text-xs text-slate-700">{row.category}</td>
                    <td className="py-3 px-4 text-slate-700">{row.paidTo}</td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">{formatDate(row.date)}</td>
                    <td className="py-3 pl-4 text-right font-mono font-semibold tabular-nums text-rose-700">
                      {formatINR(row.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-slate-200 bg-slate-50 font-bold">
                  <td colSpan={4} className="py-3 pr-4 text-slate-900">
                    Grand Total Event Expenses
                  </td>
                  <td className="py-3 pl-4 text-right font-mono tabular-nums text-rose-800">
                    {formatINR(dashboardMetrics.totalExpenses)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </Card>
      )}

      {/* Report 5: Event Profit / Balance Report */}
      {activeReport === 'event-balance' && (
        <Card
          title="Event Profit / Balance Report"
          subtitle="Event-wise comparison of donation requirements, collections, expenses, and net balance"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pr-4">Event</th>
                  <th className="py-2.5 px-4 text-right">Donation Required</th>
                  <th className="py-2.5 px-4 text-right">Total Donations</th>
                  <th className="py-2.5 px-4 text-right">Total Expenses</th>
                  <th className="py-2.5 pl-4 text-right">Net Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {eventBalanceRows.map((row) => (
                  <tr key={row.id}>
                    <td className="py-3 pr-4 font-medium text-slate-900">{row.name}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                      {formatINR(row.donationRequired)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700">
                      {formatINR(row.totalDonations)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-rose-700">
                      {formatINR(row.totalExpenses)}
                    </td>
                    <td
                      className={`py-3 pl-4 text-right font-mono font-bold tabular-nums ${
                        row.balance >= 0 ? 'text-emerald-800' : 'text-rose-700'
                      }`}
                    >
                      {formatINR(row.balance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
