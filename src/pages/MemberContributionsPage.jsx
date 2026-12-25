import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Edit3,
  Eye,
  HandCoins,
  Plus,
  Printer,
  Trash2,
  Users,
} from 'lucide-react';
import { Button } from '../components/common/Button.jsx';
import { Card, StatCard } from '../components/common/Card.jsx';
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
  formatINR,
  formatNumber,
  triggerPrint,
} from '../utils/formatters.js';

/**
 * Dedicated Member Contributions CRUD Page
 * Used for both `/admin/general-members/contributions` (mode="general")
 * and `/admin/life-members/contributions` (mode="life").
 */
export function MemberContributionsPage({ mode = 'general' }) {
  const isLife = mode === 'life';
  const targetMembershipType = isLife ? 'Life Member' : 'General Member';
  const { activeMembers, activeContributions, archiveContribution } = useData();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [memberFilter, setMemberFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [viewingRecord, setViewingRecord] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const eligibleMembers = useMemo(
    () => activeMembers.filter((m) => m.membershipType === targetMembershipType),
    [activeMembers, targetMembershipType]
  );

  const memberMap = useMemo(
    () => Object.fromEntries(activeMembers.map((m) => [m.id, m])),
    [activeMembers]
  );

  const modeContributions = useMemo(
    () =>
      activeContributions
        .filter((c) => c.contributionType === mode)
        .map((c) => ({
          ...c,
          memberName: memberMap[c.memberId]?.name || c.donorName || '—',
          memberNo: memberMap[c.memberId]?.memberNo || '—',
        })),
    [activeContributions, mode, memberMap]
  );

  const grandTotal = useMemo(
    () => modeContributions.reduce((sum, c) => sum + (Number(c.amount) || 0), 0),
    [modeContributions]
  );

  // Member-wise cumulative totals (dynamically aggregated across multiple records)
  const memberSummaries = useMemo(() => {
    const map = {};
    modeContributions.forEach((c) => {
      const key = c.memberId || c.memberName;
      if (!map[key]) {
        map[key] = {
          id: key,
          memberId: c.memberId,
          memberNo: c.memberNo,
          name: c.memberName,
          count: 0,
          total: 0,
          lastDate: c.date,
        };
      }
      map[key].count += 1;
      map[key].total += Number(c.amount) || 0;
      if (c.date && (!map[key].lastDate || c.date > map[key].lastDate)) {
        map[key].lastDate = c.date;
      }
    });
    return Object.values(map).sort((a, b) => b.total - a.total);
  }, [modeContributions]);

  const filteredLedger = useMemo(() => {
    const q = search.trim().toLowerCase();
    return modeContributions.filter((c) => {
      if (memberFilter && c.memberId !== memberFilter) return false;
      if (paymentFilter && c.paymentMethod !== paymentFilter) return false;
      if (!q) return true;
      return (
        c.memberName.toLowerCase().includes(q) ||
        c.memberNo.toLowerCase().includes(q) ||
        String(c.referenceNo || '').toLowerCase().includes(q) ||
        String(c.amount).includes(q) ||
        String(c.date || '').includes(q)
      );
    });
  }, [modeContributions, memberFilter, paymentFilter, search]);

  const handleExport = () => {
    exportToCSV(
      `maagic_${mode}_member_contributions`,
      [
        { key: 'memberNo', label: 'Member No.' },
        { key: 'memberName', label: 'Member Name' },
        { key: 'amount', label: 'Amount (INR)' },
        { key: 'date', label: 'Date' },
        { key: 'paymentMethod', label: 'Payment Method' },
        { key: 'referenceNo', label: 'Reference' },
        { key: 'notes', label: 'Notes' },
      ],
      filteredLedger
    );
    toast.success(`Exported ${filteredLedger.length} ${targetMembershipType} contributions.`);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    archiveContribution(deleteTarget.id);
    toast.success('Contribution record archived.');
    setDeleteTarget(null);
  };

  const ledgerColumns = [
    {
      key: 'memberName',
      label: 'Member',
      sortable: true,
      render: (row) => (
        <div>
          {row.memberId ? (
            <Link
              to={`/admin/members/${row.memberId}`}
              className="font-semibold text-slate-900 hover:text-navy-700 hover:underline"
            >
              {row.memberName}
            </Link>
          ) : (
            <span className="font-semibold text-slate-900">{row.memberName}</span>
          )}
          <p className="font-mono text-[11px] text-slate-500">{row.memberNo}</p>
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
      key: 'date',
      label: 'Date',
      sortable: true,
      render: (row) => <span className="text-xs whitespace-nowrap">{formatDate(row.date)}</span>,
    },
    {
      key: 'paymentMethod',
      label: 'Payment Method',
      sortable: true,
      render: (row) => <span className="text-xs text-slate-700">{row.paymentMethod}</span>,
    },
    {
      key: 'referenceNo',
      label: 'Reference',
      render: (row) => (
        <span className="font-mono text-xs text-slate-600">{row.referenceNo || '—'}</span>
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
            aria-label="View contribution"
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
            aria-label="Edit contribution"
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
          >
            <Edit3 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            aria-label="Archive contribution"
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            icon={ArrowLeft}
            onClick={() =>
              navigate(isLife ? '/admin/life-members' : '/admin/general-members')
            }
          >
            Back
          </Button>
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              {isLife ? 'Life Member Contributions' : 'General Member Contributions'}
            </h2>
            <p className="text-xs text-slate-500">
              Cumulative member totals and individual contribution history (calculated dynamically).
            </p>
          </div>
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
            onClick={() => {
              setEditingRecord(null);
              setModalOpen(true);
            }}
          >
            Add Contribution
          </Button>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label={isLife ? 'Total Life Member Contributions' : 'Grand Total (General Contributions)'}
          value={formatINR(grandTotal)}
          subtext={`Summed dynamically from ${modeContributions.length} active record(s)`}
          icon={HandCoins}
          accent={isLife ? 'green' : 'amber'}
        />
        <StatCard
          label="Contributing Members"
          value={formatNumber(memberSummaries.length)}
          subtext={`Out of ${eligibleMembers.length} active ${targetMembershipType}s`}
          icon={Users}
          accent="navy"
        />
        <StatCard
          label="Average per Contributor"
          value={formatINR(
            memberSummaries.length > 0 ? grandTotal / memberSummaries.length : 0
          )}
          subtext="Cumulative contribution average"
          icon={HandCoins}
          accent="slate"
        />
      </div>

      {/* Member-wise Cumulative Totals */}
      <Card
        title="Member-wise Cumulative Contributions"
        subtitle="Automatically aggregates multiple contributions per member"
      >
        {memberSummaries.length === 0 ? (
          <p className="text-sm text-slate-500">
            No {targetMembershipType} contributions recorded yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {memberSummaries.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/50 px-4 py-3"
              >
                <div className="min-w-0">
                  {item.memberId ? (
                    <Link
                      to={`/admin/members/${item.memberId}`}
                      className="block truncate text-sm font-semibold text-slate-900 hover:text-navy-700 hover:underline"
                    >
                      {item.name}
                    </Link>
                  ) : (
                    <p className="truncate text-sm font-semibold text-slate-900">{item.name}</p>
                  )}
                  <p className="text-xs text-slate-500">
                    {item.memberNo} · {item.count} payment{item.count > 1 ? 's' : ''}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono text-sm font-bold text-emerald-800 tabular-nums">
                    {formatINR(item.total)}
                  </p>
                  <p className="text-[11px] text-slate-400">{formatDate(item.lastDate)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Filters */}
      <div className="no-print grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-12">
        <div className="sm:col-span-5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search member name, reference, or amount..."
          />
        </div>
        <div className="sm:col-span-4">
          <Select
            aria-label="Filter by Member"
            placeholder={`All ${targetMembershipType}s`}
            options={eligibleMembers.map((m) => ({
              value: m.id,
              label: `${m.memberNo} — ${m.name}`,
            }))}
            value={memberFilter}
            onChange={(e) => setMemberFilter(e.target.value)}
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
      </div>

      {/* Individual Contribution Ledger */}
      <DataTable
        columns={ledgerColumns}
        data={filteredLedger}
        pageSize={10}
        defaultSort={{ key: 'date', direction: 'desc' }}
        emptyTitle={`No ${targetMembershipType} contributions found`}
        emptyDescription="Add a contribution record using the button above."
        emptyActionLabel="Add Contribution"
        onEmptyAction={() => {
          setEditingRecord(null);
          setModalOpen(true);
        }}
        renderMobileCard={(row) => (
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-slate-900">{row.memberName}</p>
                <p className="text-xs text-slate-500">
                  {row.memberNo} · {formatDate(row.date)} · {row.paymentMethod}
                </p>
              </div>
              <span className="font-mono text-sm font-bold text-emerald-800">
                {formatINR(row.amount)}
              </span>
            </div>
            {row.referenceNo && (
              <p className="font-mono text-xs text-slate-500">Ref: {row.referenceNo}</p>
            )}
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
        defaultType={mode}
        lockedType
      />

      <Modal
        isOpen={Boolean(viewingRecord)}
        onClose={() => setViewingRecord(null)}
        title="Contribution Receipt Details"
        size="sm"
        footer={
          <Button variant="primary" onClick={() => setViewingRecord(null)}>
            Close
          </Button>
        }
      >
        {viewingRecord && (
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Member</dt>
              <dd className="font-semibold text-slate-900">{viewingRecord.memberName}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Member No.</dt>
              <dd className="font-mono text-xs">{viewingRecord.memberNo}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Amount</dt>
              <dd className="font-mono font-bold text-emerald-800">
                {formatINR(viewingRecord.amount)}
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Date</dt>
              <dd>{formatDate(viewingRecord.date)}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Payment Method</dt>
              <dd>{viewingRecord.paymentMethod}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Reference</dt>
              <dd className="font-mono text-xs">{viewingRecord.referenceNo || '—'}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Notes</dt>
              <dd className="mt-1 text-slate-800">{viewingRecord.notes || '—'}</dd>
            </div>
          </dl>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Archive Contribution"
        message={`Are you sure you want to delete this ${formatINR(deleteTarget?.amount)} contribution?`}
        detail="Archived entries can be restored anytime from Settings."
        confirmLabel="Delete"
      />
    </div>
  );
}
