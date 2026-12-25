import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  Download,
  Edit3,
  Eye,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import { StatusBadge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { StatCard } from '../components/common/Card.jsx';
import { DataTable } from '../components/common/DataTable.jsx';
import { SearchInput, Select } from '../components/common/FormControls.jsx';
import { ConfirmDialog } from '../components/common/Modal.jsx';
import { useData } from '../context/DataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { EVENT_STATUSES } from '../data/seedData.js';
import { computeEventFinancials } from '../services/dataService.js';
import { exportToCSV, formatDate, formatINR, triggerPrint } from '../utils/formatters.js';

export function EventsPage() {
  const { activeEvents, activeContributions, activeExpenses, archiveEvent } = useData();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const enrichedEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeEvents
      .map((ev) => {
        const fin = computeEventFinancials(ev, activeContributions, activeExpenses);
        return {
          ...ev,
          totalDonations: fin.totalDonations,
          totalExpenses: fin.totalExpenses,
          balance: fin.balance,
          remainingRequirement: fin.remainingRequirement,
          donorCount: fin.donorCount,
        };
      })
      .filter((ev) => {
        if (statusFilter && ev.status !== statusFilter) return false;
        if (!q) return true;
        return (
          ev.name.toLowerCase().includes(q) ||
          ev.organiser.toLowerCase().includes(q) ||
          ev.address.toLowerCase().includes(q) ||
          ev.purpose.toLowerCase().includes(q) ||
          ev.status.toLowerCase().includes(q) ||
          String(ev.date || '').includes(q)
        );
      });
  }, [activeEvents, activeContributions, activeExpenses, search, statusFilter]);

  const totals = useMemo(() => {
    const donations = enrichedEvents.reduce((s, e) => s + e.totalDonations, 0);
    const expenses = enrichedEvents.reduce((s, e) => s + e.totalExpenses, 0);
    return { donations, expenses, balance: donations - expenses };
  }, [enrichedEvents]);

  const handleExport = () => {
    exportToCSV(
      'maagic_events_financial_list',
      [
        { key: 'name', label: 'Event Name' },
        { key: 'date', label: 'Event Date' },
        { key: 'address', label: 'Event Address' },
        { key: 'organiser', label: 'Organiser' },
        { key: 'purpose', label: 'Purpose' },
        { key: 'status', label: 'Status' },
        { key: 'donationRequired', label: 'Donation Required (INR)' },
        { key: 'totalDonations', label: 'Total Donations (INR)' },
        { key: 'totalExpenses', label: 'Total Expenses (INR)' },
        { key: 'balance', label: 'Net Balance (INR)' },
      ],
      enrichedEvents
    );
    toast.success(`Exported ${enrichedEvents.length} events to CSV.`);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    archiveEvent(deleteTarget.id);
    toast.success(`Archived event "${deleteTarget.name}".`);
    setDeleteTarget(null);
  };

  const columns = [
    {
      key: 'name',
      label: 'Event Name',
      sortable: true,
      render: (row) => (
        <div className="min-w-[180px]">
          <Link
            to={`/admin/events/${row.id}`}
            className="font-semibold text-slate-900 hover:text-navy-700 hover:underline"
          >
            {row.name}
          </Link>
          <p className="mt-0.5 text-xs text-slate-500 line-clamp-1" title={row.purpose}>
            {row.purpose}
          </p>
        </div>
      ),
    },
    {
      key: 'date',
      label: 'Event Date',
      sortable: true,
      render: (row) => <span className="text-xs whitespace-nowrap">{formatDate(row.date)}</span>,
    },
    {
      key: 'address',
      label: 'Address',
      render: (row) => (
        <span className="block max-w-[180px] truncate text-xs text-slate-600" title={row.address}>
          {row.address}
        </span>
      ),
    },
    {
      key: 'organiser',
      label: 'Organiser',
      sortable: true,
      render: (row) => <span className="text-xs font-medium text-slate-800">{row.organiser}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'donationRequired',
      label: 'Required',
      sortable: true,
      align: 'right',
      render: (row) => (
        <span className="font-mono text-xs text-slate-700">{formatINR(row.donationRequired, true)}</span>
      ),
    },
    {
      key: 'totalDonations',
      label: 'Donations',
      sortable: true,
      align: 'right',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-emerald-700">
          {formatINR(row.totalDonations, true)}
        </span>
      ),
    },
    {
      key: 'totalExpenses',
      label: 'Expenses',
      sortable: true,
      align: 'right',
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-rose-700">
          {formatINR(row.totalExpenses, true)}
        </span>
      ),
    },
    {
      key: 'balance',
      label: 'Balance',
      sortable: true,
      align: 'right',
      render: (row) => (
        <span
          className={`font-mono text-xs font-bold ${
            row.balance >= 0 ? 'text-emerald-800' : 'text-rose-700'
          }`}
        >
          {formatINR(row.balance, true)}
        </span>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1 no-print">
          <button
            type="button"
            onClick={() => navigate(`/admin/events/${row.id}`)}
            aria-label={`View ${row.name}`}
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate(`/admin/events/${row.id}/edit`)}
            aria-label={`Edit ${row.name}`}
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
          >
            <Edit3 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            aria-label={`Archive ${row.name}`}
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Events Management</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Organise alumni reunions, scholarships, and camps with full donation &amp; expense
            tracking.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
          <Button variant="outline" size="sm" icon={Download} onClick={handleExport}>
            Export CSV
          </Button>
          <Button variant="outline" size="sm" icon={Printer} onClick={triggerPrint}>
            Print
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={Plus}
            onClick={() => navigate('/admin/events/new')}
          >
            Create Event
          </Button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Event Donations"
          value={formatINR(totals.donations)}
          subtext={`Across ${enrichedEvents.length} shown event(s)`}
          icon={CalendarDays}
          accent="green"
        />
        <StatCard
          label="Total Event Expenses"
          value={formatINR(totals.expenses)}
          subtext="Recorded event expenditures"
          icon={CalendarDays}
          accent="red"
        />
        <StatCard
          label="Net Event Balance"
          value={formatINR(totals.balance)}
          subtext="Total Donations − Total Expenses"
          icon={CalendarDays}
          accent={totals.balance >= 0 ? 'green' : 'red'}
        />
      </div>

      {/* Search & Status Filter */}
      <div className="no-print grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-12">
        <div className="sm:col-span-8">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by event name, organiser, venue, purpose, or date..."
          />
        </div>
        <div className="sm:col-span-4">
          <Select
            aria-label="Filter by Status"
            placeholder="All Statuses"
            options={EVENT_STATUSES}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={enrichedEvents}
        pageSize={10}
        defaultSort={{ key: 'date', direction: 'desc' }}
        emptyTitle="No events found"
        emptyDescription="Create an alumni event to begin tracking donations and expenses."
        emptyActionLabel="Create Event"
        onEmptyAction={() => navigate('/admin/events/new')}
        renderMobileCard={(row) => (
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <Link
                  to={`/admin/events/${row.id}`}
                  className="text-base font-semibold text-slate-900 hover:underline"
                >
                  {row.name}
                </Link>
                <p className="text-xs text-slate-500">
                  {formatDate(row.date)} · Organiser: {row.organiser}
                </p>
              </div>
              <StatusBadge status={row.status} />
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-lg bg-slate-50 p-2.5 text-center text-xs">
              <div>
                <p className="text-[11px] text-slate-500">Donations</p>
                <p className="font-mono font-semibold text-emerald-700">
                  {formatINR(row.totalDonations, true)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Expenses</p>
                <p className="font-mono font-semibold text-rose-700">
                  {formatINR(row.totalExpenses, true)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500">Balance</p>
                <p
                  className={`font-mono font-bold ${
                    row.balance >= 0 ? 'text-emerald-800' : 'text-rose-700'
                  }`}
                >
                  {formatINR(row.balance, true)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                icon={Eye}
                onClick={() => navigate(`/admin/events/${row.id}`)}
                className="flex-1"
              >
                Open
              </Button>
              <Button
                variant="outline"
                size="sm"
                icon={Edit3}
                onClick={() => navigate(`/admin/events/${row.id}/edit`)}
                className="flex-1"
              >
                Edit
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon={Trash2}
                onClick={() => setDeleteTarget(row)}
                className="text-rose-600"
              >
                Delete
              </Button>
            </div>
          </div>
        )}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Archive Event"
        message={`Are you sure you want to delete "${deleteTarget?.name}"?`}
        detail="This event will be soft-archived so associated donation and expense audit trails remain intact."
        confirmLabel="Delete"
      />
    </div>
  );
}
