import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Download,
  Edit3,
  HandCoins,
  MapPin,
  Plus,
  Printer,
  ReceiptIndianRupee,
  Trash2,
  User,
  Wallet,
} from 'lucide-react';
import { Badge, StatusBadge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { Card, StatCard } from '../components/common/Card.jsx';
import { EmptyState } from '../components/common/Feedback.jsx';
import { SearchInput, Select } from '../components/common/FormControls.jsx';
import { ConfirmDialog } from '../components/common/Modal.jsx';
import { ContributionModal } from '../components/contributions/ContributionModal.jsx';
import { ExpenseModal } from '../components/expenses/ExpenseModal.jsx';
import { useData } from '../context/DataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { computeEventFinancials } from '../services/dataService.js';
import {
  exportToCSV,
  formatDate,
  formatDateTime,
  formatINR,
  formatNumber,
  triggerPrint,
} from '../utils/formatters.js';

export function EventDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    events,
    activeMembers,
    activeContributions,
    activeExpenses,
    auditLogs,
    archiveEvent,
    archiveContribution,
    archiveExpense,
  } = useData();
  const { toast } = useToast();

  const [donorSearch, setDonorSearch] = useState('');
  const [donorTypeFilter, setDonorTypeFilter] = useState('');
  const [donationModalOpen, setDonationModalOpen] = useState(false);
  const [editingDonation, setEditingDonation] = useState(null);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [deleteDialog, setDeleteDialog] = useState(null);

  const event = events.find((e) => e.id === id);

  const memberMap = useMemo(
    () => Object.fromEntries(activeMembers.map((m) => [m.id, m])),
    [activeMembers]
  );

  const financials = useMemo(() => {
    if (!event) return null;
    return computeEventFinancials(event, activeContributions, activeExpenses);
  }, [event, activeContributions, activeExpenses]);

  const filteredDonations = useMemo(() => {
    if (!financials) return [];
    const q = donorSearch.trim().toLowerCase();
    return financials.donations.filter((d) => {
      if (donorTypeFilter === 'member' && !d.isMemberDonor) return false;
      if (donorTypeFilter === 'non-member' && d.isMemberDonor) return false;
      if (!q) return true;
      const name = memberMap[d.memberId]?.name || d.donorName || '';
      return (
        name.toLowerCase().includes(q) ||
        String(d.amount).includes(q) ||
        String(d.date || '').includes(q) ||
        String(d.paymentMethod || '').toLowerCase().includes(q) ||
        String(d.referenceNo || '').toLowerCase().includes(q)
      );
    });
  }, [financials, donorSearch, donorTypeFilter, memberMap]);

  const eventActivity = useMemo(() => {
    if (!event) return [];
    return auditLogs
      .filter(
        (log) =>
          log.recordId === event.id ||
          String(log.description || '').toLowerCase().includes(event.name.toLowerCase())
      )
      .slice(0, 10);
  }, [auditLogs, event]);

  if (!event || !financials) {
    return (
      <EmptyState
        title="Event not found"
        description="This event may have been archived or removed."
        actionLabel="Back to Events"
        onAction={() => navigate('/admin/events')}
      />
    );
  }

  const fundingPct =
    financials.donationRequired > 0
      ? Math.min(100, Math.round((financials.totalDonations / financials.donationRequired) * 100))
      : 100;

  const handleExportFinancialReport = () => {
    const rows = [
      ...financials.donations.map((d) => ({
        flow: 'Money In (Donation)',
        date: d.date,
        party: memberMap[d.memberId]?.name || d.donorName,
        category: d.isMemberDonor ? d.membershipType : 'Non-Member Donor',
        paymentMethod: d.paymentMethod,
        referenceNo: d.referenceNo,
        amount: d.amount,
      })),
      ...financials.expenses.map((ex) => ({
        flow: 'Money Out (Expense)',
        date: ex.date,
        party: ex.paidTo,
        category: ex.category,
        paymentMethod: ex.paymentMethod,
        referenceNo: ex.referenceNo,
        amount: -Math.abs(ex.amount),
      })),
    ];
    exportToCSV(
      `maagic_event_report_${event.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
      [
        { key: 'flow', label: 'Transaction Flow' },
        { key: 'date', label: 'Date' },
        { key: 'party', label: 'Donor / Payee' },
        { key: 'category', label: 'Category / Type' },
        { key: 'paymentMethod', label: 'Payment Method' },
        { key: 'referenceNo', label: 'Reference' },
        { key: 'amount', label: 'Amount (INR)' },
      ],
      rows
    );
    toast.success('Exported event financial report to CSV.');
  };

  const handleConfirmDelete = () => {
    if (!deleteDialog) return;
    if (deleteDialog.type === 'event') {
      archiveEvent(event.id);
      toast.success(`Archived event "${event.name}".`);
      navigate('/admin/events');
    } else if (deleteDialog.type === 'donation') {
      archiveContribution(deleteDialog.id);
      toast.success('Event donation archived.');
    } else if (deleteDialog.type === 'expense') {
      archiveExpense(deleteDialog.id);
      toast.success('Event expense archived.');
    }
    setDeleteDialog(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <Button
            variant="outline"
            size="sm"
            icon={ArrowLeft}
            onClick={() => navigate('/admin/events')}
            className="no-print"
          >
            Events
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                {event.name}
              </h2>
              <StatusBadge status={event.status} />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {formatDate(event.date)} · Organised by{' '}
              <span className="font-medium text-slate-700">{event.organiser}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <Button
            variant="outline"
            size="sm"
            icon={Download}
            onClick={handleExportFinancialReport}
          >
            Export Report
          </Button>
          <Button variant="outline" size="sm" icon={Printer} onClick={triggerPrint}>
            Print
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={Edit3}
            onClick={() => navigate(`/admin/events/${event.id}/edit`)}
          >
            Edit Event
          </Button>
          <Button
            variant="danger"
            size="sm"
            icon={Trash2}
            onClick={() =>
              setDeleteDialog({
                type: 'event',
                id: event.id,
                message: `Are you sure you want to delete "${event.name}"?`,
              })
            }
          >
            Delete
          </Button>
        </div>
      </div>

      {/* Event Financial Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Donation Required"
          value={formatINR(financials.donationRequired)}
          subtext={`${fundingPct}% of target received`}
          icon={CalendarDays}
          accent="slate"
        />
        <StatCard
          label="Total Donations"
          value={formatINR(financials.totalDonations)}
          subtext={`From ${formatNumber(financials.donorCount)} donor(s)`}
          icon={HandCoins}
          accent="green"
        />
        <StatCard
          label="Remaining Requirement"
          value={formatINR(financials.remainingRequirement)}
          subtext={
            financials.remainingRequirement === 0 ? 'Target met' : 'Still needed to meet target'
          }
          icon={HandCoins}
          accent={financials.remainingRequirement === 0 ? 'green' : 'amber'}
        />
        <StatCard
          label="Total Expenses"
          value={formatINR(financials.totalExpenses)}
          subtext={`${formatNumber(financials.expenseCount)} expense item(s)`}
          icon={ReceiptIndianRupee}
          accent="red"
        />
        <StatCard
          label="Net Balance"
          value={formatINR(financials.balance)}
          subtext={financials.balance >= 0 ? 'Surplus (Donations − Expenses)' : 'Deficit balance'}
          icon={Wallet}
          accent={financials.balance >= 0 ? 'green' : 'red'}
        />
      </div>

      {/* Event Information */}
      <Card title="Event Information">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="space-y-3 text-sm">
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 text-slate-400 shrink-0" />
              <div>
                <p className="text-xs font-medium text-slate-500">Event Address / Venue</p>
                <p className="mt-0.5 text-slate-900">{event.address}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <User className="mt-0.5 h-4 w-4 text-slate-400 shrink-0" />
              <div>
                <p className="text-xs font-medium text-slate-500">Organiser</p>
                <p className="mt-0.5 font-medium text-slate-900">
                  {event.organiserMemberId ? (
                    <Link
                      to={`/admin/members/${event.organiserMemberId}`}
                      className="text-navy-800 hover:underline"
                    >
                      {event.organiser}
                    </Link>
                  ) : (
                    event.organiser
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <div>
              <p className="text-xs font-medium text-slate-500">Why is it Happening (Purpose)</p>
              <p className="mt-0.5 text-slate-900 leading-relaxed">{event.purpose}</p>
            </div>
            {event.description && (
              <div>
                <p className="text-xs font-medium text-slate-500">Description</p>
                <p className="mt-0.5 text-slate-700 leading-relaxed">{event.description}</p>
              </div>
            )}
            {event.notes && (
              <div>
                <p className="text-xs font-medium text-slate-500">Notes</p>
                <p className="mt-0.5 text-xs text-slate-600">{event.notes}</p>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Money In — Donors Section */}
      <Card
        title="Money In — Event Donations"
        subtitle={`Who donated how much · Total Received: ${formatINR(financials.totalDonations)} (${financials.donorCount} donors)`}
        action={
          <Button
            variant="success"
            size="sm"
            icon={Plus}
            className="no-print"
            onClick={() => {
              setEditingDonation(null);
              setDonationModalOpen(true);
            }}
          >
            Add Donation
          </Button>
        }
      >
        <div className="no-print mb-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-8">
            <SearchInput
              value={donorSearch}
              onChange={setDonorSearch}
              placeholder="Search donors by name, amount, date, or reference..."
            />
          </div>
          <div className="sm:col-span-4">
            <Select
              aria-label="Filter Donor Type"
              placeholder="All Donors (Members & Non-Members)"
              options={[
                { value: 'member', label: 'MAAGIC Members Only' },
                { value: 'non-member', label: 'Non-Members Only' },
              ]}
              value={donorTypeFilter}
              onChange={(e) => setDonorTypeFilter(e.target.value)}
            />
          </div>
        </div>

        {filteredDonations.length === 0 ? (
          <EmptyState
            title="No donations recorded for this event"
            description="Record donations from MAAGIC members or well-wishers to track funding progress."
            actionLabel="Add Donation"
            onAction={() => {
              setEditingDonation(null);
              setDonationModalOpen(true);
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pr-4">Donor</th>
                  <th className="py-2.5 px-4">Member / Non-Member</th>
                  <th className="py-2.5 px-4">Date</th>
                  <th className="py-2.5 px-4">Payment Method</th>
                  <th className="py-2.5 px-4 text-right">Amount</th>
                  <th className="py-2.5 pl-4 text-right no-print">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDonations.map((d) => {
                  const donorLabel = memberMap[d.memberId]?.name || d.donorName;
                  return (
                    <tr key={d.id} className="hover:bg-slate-50">
                      <td className="py-3 pr-4">
                        {d.memberId ? (
                          <Link
                            to={`/admin/members/${d.memberId}`}
                            className="font-semibold text-slate-900 hover:text-navy-700 hover:underline"
                          >
                            {donorLabel}
                          </Link>
                        ) : (
                          <span className="font-semibold text-slate-900">{donorLabel}</span>
                        )}
                        {d.notes && <p className="text-xs text-slate-500">{d.notes}</p>}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge
                          status={d.isMemberDonor ? d.membershipType : 'Non-Member'}
                          showIcon={false}
                        />
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">{formatDate(d.date)}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        <p>{d.paymentMethod}</p>
                        {d.referenceNo && (
                          <p className="font-mono text-[11px] text-slate-400">{d.referenceNo}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-emerald-800 tabular-nums">
                        {formatINR(d.amount)}
                      </td>
                      <td className="py-3 pl-4 text-right no-print">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingDonation(d);
                              setDonationModalOpen(true);
                            }}
                            aria-label="Edit donation"
                            className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDeleteDialog({
                                type: 'donation',
                                id: d.id,
                                message: `Delete ${formatINR(d.amount)} donation from ${donorLabel}?`,
                              })
                            }
                            aria-label="Archive donation"
                            className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Money Out — Expenses Section */}
      <Card
        title="Money Out — Event Expenses"
        subtitle={`Auditable event expenditure · Total Expenses: ${formatINR(financials.totalExpenses)}`}
        action={
          <Button
            variant="danger"
            size="sm"
            icon={Plus}
            className="no-print"
            onClick={() => {
              setEditingExpense(null);
              setExpenseModalOpen(true);
            }}
          >
            Add Expense
          </Button>
        }
      >
        {financials.expenses.length === 0 ? (
          <EmptyState
            title="No expenses logged for this event"
            description="Record venue, catering, printing, or other event costs to compute exact net balance."
            actionLabel="Add Expense"
            onAction={() => {
              setEditingExpense(null);
              setExpenseModalOpen(true);
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4">Description &amp; Payee</th>
                  <th className="py-2.5 px-4">Payment</th>
                  <th className="py-2.5 px-4 text-right">Amount</th>
                  <th className="py-2.5 pl-4 text-right no-print">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {financials.expenses.map((ex) => (
                  <tr key={ex.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-4 text-xs whitespace-nowrap">{formatDate(ex.date)}</td>
                    <td className="py-3 px-4">
                      <Badge tone="slate">{ex.category}</Badge>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-900">{ex.description}</p>
                      <p className="text-xs text-slate-500">
                        Paid to: {ex.paidTo}
                        {ex.receiptName ? ` · Receipt: ${ex.receiptName}` : ''}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      <p>{ex.paymentMethod}</p>
                      {ex.referenceNo && (
                        <p className="font-mono text-[11px] text-slate-400">{ex.referenceNo}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-rose-700 tabular-nums">
                      {formatINR(ex.amount)}
                    </td>
                    <td className="py-3 pl-4 text-right no-print">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingExpense(ex);
                            setExpenseModalOpen(true);
                          }}
                          aria-label="Edit expense"
                          className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDeleteDialog({
                              type: 'expense',
                              id: ex.id,
                              message: `Delete ${formatINR(ex.amount)} ${ex.category} expense?`,
                            })
                          }
                          aria-label="Archive expense"
                          className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Activity History */}
      <Card
        title="Event Activity History"
        subtitle="Audit trail of updates, donations, and expenses linked to this event"
      >
        {eventActivity.length === 0 ? (
          <p className="text-sm text-slate-500">No activity logged for this event yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100 text-xs">
            {eventActivity.map((log) => (
              <li key={log.id} className="flex flex-wrap items-start justify-between gap-2 py-2.5">
                <div>
                  <span className="font-semibold text-slate-900">{log.action}</span>
                  <span className="mx-1.5 text-slate-400">·</span>
                  <span className="text-slate-600">{log.description}</span>
                </div>
                <span className="font-mono text-[11px] text-slate-400">
                  {formatDateTime(log.timestamp)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <ContributionModal
        isOpen={donationModalOpen}
        onClose={() => {
          setDonationModalOpen(false);
          setEditingDonation(null);
        }}
        initialRecord={editingDonation}
        defaultType="event_donation"
        lockedType
        defaultEventId={event.id}
        lockedEventId
      />

      <ExpenseModal
        isOpen={expenseModalOpen}
        onClose={() => {
          setExpenseModalOpen(false);
          setEditingExpense(null);
        }}
        initialRecord={editingExpense}
        defaultEventId={event.id}
        lockedEventId
      />

      <ConfirmDialog
        isOpen={Boolean(deleteDialog)}
        onClose={() => setDeleteDialog(null)}
        onConfirm={handleConfirmDelete}
        title="Confirm Archive"
        message={deleteDialog?.message || 'Are you sure you want to delete this record?'}
        detail="Records are soft-archived to maintain financial auditability and can be restored from Settings."
        confirmLabel="Delete"
      />
    </div>
  );
}
