import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Award,
  Download,
  Edit3,
  Eye,
  HandCoins,
  Plus,
  Printer,
  Trash2,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import { Badge, StatusBadge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { StatCard } from '../components/common/Card.jsx';
import { DataTable } from '../components/common/DataTable.jsx';
import { SearchInput, Select } from '../components/common/FormControls.jsx';
import { ConfirmDialog, Modal } from '../components/common/Modal.jsx';
import { ContributionModal } from '../components/contributions/ContributionModal.jsx';
import { useData } from '../context/DataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { PAYMENT_METHODS } from '../data/seedData.js';
import {
  exportToCSV,
  formatDate,
  formatDateTime,
  formatINR,
  triggerPrint,
} from '../utils/formatters.js';
import axios from 'axios';
import api from '../api/axios.js';

const TABS = [
  { id: 'all', label: 'All Records' },
  { id: 'general', label: 'General Member Contributions' },
  { id: 'life', label: 'Life Member Contributions' },
  { id: 'event_donation', label: 'Event Donations' },
];

export function ContributionsPage() {
  const {
    activeContributions,
    activeMembers,
    activeEvents,
    dashboardMetrics,
    archiveContribution,
  } = useData();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [eventFilter, setEventFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [viewingRecord, setViewingRecord] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const memberMap = useMemo(
    () => Object.fromEntries(activeMembers.map((m) => [m.id, m])),
    [activeMembers]
  );
  const eventMap = useMemo(
    () => Object.fromEntries(activeEvents.map((e) => [e.id, e])),
    [activeEvents]
  );

  useEffect(() => {
    // Reset filters when switching tabs
    getContributions();
  }, [activeTab]);

  const getContributions = () => {
    api.get(`/contributions?membershipType=${encodeURIComponent(
        activeTab
      )}`)
      .then((response) => {
        // Handle the response data here
        console.log('Contributions fetched:', response.data);
      })
      .catch((error) => {
        console.error('Error fetching contributions:', error);
      });
  }

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeContributions
      .filter((c) => {
        if (activeTab !== 'all' && c.contributionType !== activeTab) return false;
        if (paymentFilter && c.paymentMethod !== paymentFilter) return false;
        if (eventFilter && c.eventId !== eventFilter) return false;
        if (!q) return true;
        const memberName = memberMap[c.memberId]?.name || c.donorName || '';
        const memberNo = memberMap[c.memberId]?.memberNo || '';
        const evName = eventMap[c.eventId]?.name || '';
        return (
          memberName.toLowerCase().includes(q) ||
          memberNo.toLowerCase().includes(q) ||
          evName.toLowerCase().includes(q) ||
          String(c.amount).includes(q) ||
          String(c.referenceNo || '').toLowerCase().includes(q) ||
          String(c.date || '').includes(q) ||
          String(c.paymentMethod || '').toLowerCase().includes(q)
        );
      })
      .map((c) => ({
        ...c,
        displayDonor: memberMap[c.memberId]?.name || c.donorName || '—',
        displayMemberNo: memberMap[c.memberId]?.memberNo || '',
        displayEvent: c.eventId ? eventMap[c.eventId]?.name || 'Event' : '—',
      }));
  }, [activeContributions, activeTab, paymentFilter, eventFilter, search, memberMap, eventMap]);

  const filteredTotal = useMemo(
    () => filtered.reduce((sum, c) => sum + (Number(c.amount) || 0), 0),
    [filtered]
  );

  const handleExport = () => {
    exportToCSV(
      `maagic_contributions_${activeTab}`,
      [
        { key: 'id', label: 'Contribution ID' },
        { key: 'displayDonor', label: 'Member / Donor' },
        { key: 'membershipType', label: 'Membership Type' },
        { key: 'contributionType', label: 'Category' },
        { key: 'displayEvent', label: 'Event' },
        { key: 'amount', label: 'Amount (INR)' },
        { key: 'date', label: 'Date' },
        { key: 'paymentMethod', label: 'Payment Method' },
        { key: 'referenceNo', label: 'Reference No.' },
        { key: 'notes', label: 'Notes' },
      ],
      filtered
    );
    toast.success(`Exported ${filtered.length} contribution records to CSV.`);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    archiveContribution(deleteTarget.id);
    toast.success('Contribution record archived.');
    setDeleteTarget(null);
  };

  const columns = [
    {
      key: 'date',
      label: 'Date',
      sortable: true,
      render: (row) => <span className="text-xs whitespace-nowrap">{formatDate(row.date)}</span>,
    },
    {
      key: 'displayDonor',
      label: 'Member / Donor',
      sortable: true,
      render: (row) => (
        <div>
          {row.memberId ? (
            <Link
              to={`/admin/members/${row.memberId}`}
              className="font-semibold text-slate-900 hover:text-navy-700 hover:underline"
            >
              {row.displayDonor}
            </Link>
          ) : (
            <span className="font-semibold text-slate-900">{row.displayDonor}</span>
          )}
          {row.displayMemberNo && (
            <span className="ml-1.5 font-mono text-[11px] text-slate-500">
              ({row.displayMemberNo})
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'contributionType',
      label: 'Category',
      sortable: true,
      render: (row) => {
        if (row.contributionType === 'life') return <Badge tone="green">Life Contribution</Badge>;
        if (row.contributionType === 'general')
          return <Badge tone="amber">General Contribution</Badge>;
        return <Badge tone="navy">Event Donation</Badge>;
      },
    },
    {
      key: 'displayEvent',
      label: 'Event',
      sortable: true,
      render: (row) =>
        row.eventId ? (
          <Link
            to={`/admin/events/${row.eventId}`}
            className="text-xs font-medium text-navy-800 hover:underline"
          >
            {row.displayEvent}
          </Link>
        ) : (
          <span className="text-xs text-slate-400">—</span>
        ),
    },
    {
      key: 'paymentMethod',
      label: 'Payment',
      sortable: true,
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-slate-800">{row.paymentMethod}</p>
          {row.referenceNo && (
            <p className="font-mono text-[11px] text-slate-500">{row.referenceNo}</p>
          )}
        </div>
      ),
    },
    {
      key: 'amount',
      label: 'Amount',
      sortable: true,
      align: 'right',
      render: (row) => (
        <span className="font-mono font-semibold text-emerald-800">{formatINR(row.amount)}</span>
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
            onClick={() => setViewingRecord(row)}
            aria-label="View record"
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingRecord(row);
              setModalOpen(true);
            }}
            aria-label="Edit record"
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
          >
            <Edit3 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            aria-label="Archive record"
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
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Contributions &amp; Donations
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Manage General Member Contributions, Life Member Contributions, and Event Donations.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/admin/general-members/contributions')}
          >
            General Ledger
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/admin/life-members/contributions')}
          >
            Life Ledger
          </Button>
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
            onClick={() => {
              setEditingRecord(null);
              setModalOpen(true);
            }}
          >
            Add Record
          </Button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="General Member Contributions"
          value={formatINR(dashboardMetrics.totalGeneralContributions)}
          subtext="Calculated dynamically from active records"
          icon={UserCheck}
          accent="amber"
          onClick={() => navigate('/admin/general-members/contributions')}
        />
        <StatCard
          label="Life Member Contributions"
          value={formatINR(dashboardMetrics.totalLifeContributions)}
          subtext="Corpus & life member contributions"
          icon={Award}
          accent="green"
          onClick={() => navigate('/admin/life-members/contributions')}
        />
        <StatCard
          label="Event Donations"
          value={formatINR(dashboardMetrics.totalEventDonations)}
          subtext="Member & non-member event donations"
          icon={TrendingUp}
          accent="navy"
        />
        <StatCard
          label="Filtered View Total"
          value={formatINR(filteredTotal)}
          subtext={`Across ${filtered.length} matching transaction(s)`}
          icon={HandCoins}
          accent="green"
        />
      </div>

      {/* Category Tabs */}
      <div className="no-print flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`min-h-[38px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === tab.id
                ? 'bg-navy-900 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search & Filters */}
      <div className="no-print grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-12">
        <div className="sm:col-span-6">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by member, donor, event, amount, reference, or date..."
          />
        </div>
        <div className="sm:col-span-3">
          <Select
            aria-label="Filter by Payment Method"
            placeholder="All Payment Methods"
            options={PAYMENT_METHODS}
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
          />
        </div>
        <div className="sm:col-span-3">
          <Select
            aria-label="Filter by Event"
            placeholder="All Events"
            options={activeEvents.map((e) => ({ value: e.id, label: e.name }))}
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
          />
        </div>
      </div>
      {console.log('Filtered Contributions:', filtered)}
      {console.log('columns:', columns)}

      {/* Data Table */}
      <DataTable
        columns={columns}
        data={filtered}
        pageSize={10}
        defaultSort={{ key: 'date', direction: 'desc' }}
        emptyTitle="No contributions or donations found"
        emptyDescription="Record a new member contribution or event donation to populate this ledger."
        emptyActionLabel="Add Record"
        onEmptyAction={() => {
          setEditingRecord(null);
          setModalOpen(true);
        }}
        renderMobileCard={(row) => (
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-slate-900">{row.displayDonor}</p>
                <p className="text-xs text-slate-500">
                  {formatDate(row.date)} · {row.paymentMethod}
                </p>
              </div>
              <p className="font-mono text-sm font-bold text-emerald-800 tabular-nums">
                {formatINR(row.amount)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={row.membershipType} showIcon={false} />
              {row.eventId && (
                <span className="text-xs font-medium text-navy-800">{row.displayEvent}</span>
              )}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                icon={Eye}
                onClick={() => setViewingRecord(row)}
                className="flex-1"
              >
                View
              </Button>
              <Button
                variant="outline"
                size="sm"
                icon={Edit3}
                onClick={() => {
                  setEditingRecord(row);
                  setModalOpen(true);
                }}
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

      <ContributionModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingRecord(null);
        }}
        initialRecord={editingRecord}
        defaultType={activeTab === 'all' ? 'general' : activeTab}
      />

      {/* View Detail Modal */}
      <Modal
        isOpen={Boolean(viewingRecord)}
        onClose={() => setViewingRecord(null)}
        title="Contribution / Donation Details"
        size="sm"
        footer={
          <Button variant="primary" onClick={() => setViewingRecord(null)}>
            Close
          </Button>
        }
      >
        {viewingRecord && (
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Record ID</dt>
              <dd className="font-mono text-xs text-slate-900">{viewingRecord.id}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Donor / Member</dt>
              <dd className="font-semibold text-slate-900 text-right">
                {viewingRecord.displayDonor}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Membership Type</dt>
              <dd>
                <StatusBadge status={viewingRecord.membershipType} />
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Amount</dt>
              <dd className="font-mono font-bold text-emerald-800">
                {formatINR(viewingRecord.amount)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Date</dt>
              <dd>{formatDate(viewingRecord.date)}</dd>
            </div>
            {viewingRecord.eventId && (
              <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                <dt className="text-slate-500">Event</dt>
                <dd className="font-medium text-right">{viewingRecord.displayEvent}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Payment Method</dt>
              <dd>{viewingRecord.paymentMethod}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Reference No.</dt>
              <dd className="font-mono text-xs">{viewingRecord.referenceNo || '—'}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Notes</dt>
              <dd className="mt-1 text-slate-800">{viewingRecord.notes || '—'}</dd>
            </div>
            <p className="pt-2 text-[11px] text-slate-400">
              Recorded: {formatDateTime(viewingRecord.createdAt)}
            </p>
          </dl>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Archive Financial Record"
        message={`Are you sure you want to delete this ${formatINR(deleteTarget?.amount)} record?`}
        detail="Financial records are soft-archived to preserve auditability and can be restored from Settings."
        confirmLabel="Delete"
      />
    </div>
  );
}
