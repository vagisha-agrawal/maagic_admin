import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Download, Edit3, Eye, Plus, Printer, Trash2, Upload } from 'lucide-react';
import { StatusBadge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { DataTable } from '../components/common/DataTable.jsx';
import { SearchInput, Select } from '../components/common/FormControls.jsx';
import { ConfirmDialog } from '../components/common/Modal.jsx';
import { useData } from '../context/DataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { computeMemberFinancials } from '../services/dataService.js';
import { exportToCSV, formatDate, formatINR, triggerPrint } from '../utils/formatters.js';

export function MembersPage({ fixedType = null, pageHeader = null, summarySlot = null }) {
  const { activeMembers, activeContributions, archiveMember } = useData();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState(fixedType || '');
  const [passYearFilter, setPassYearFilter] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const passYears = useMemo(() => {
    const years = Array.from(
      new Set(
        activeMembers
          .filter((m) => (!fixedType ? true : m.membershipType === fixedType))
          .map((m) => m.passYear)
          .filter(Boolean)
      )
    ).sort((a, b) => Number(b) - Number(a));
    return years;
  }, [activeMembers, fixedType]);

  const enrichedMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeMembers
      .filter((m) => {
        if (fixedType && m.membershipType !== fixedType) return false;
        if (!fixedType && typeFilter && m.membershipType !== typeFilter) return false;
        if (passYearFilter && String(m.passYear) !== String(passYearFilter)) return false;
        if (!q) return true;
        return (
          String(m.memberNo || '').toLowerCase().includes(q) ||
          String(m.name || '').toLowerCase().includes(q) ||
          String(m.email || '').toLowerCase().includes(q) ||
          String(m.mobile || '').toLowerCase().includes(q) ||
          String(m.passYear || '').toLowerCase().includes(q) ||
          String(m.address || '').toLowerCase().includes(q)
        );
      })
      .map((m) => {
        const fin = computeMemberFinancials(m.id, activeContributions);
        return {
          ...m,
          totalContribution: fin.totalContribution,
        };
      });
  }, [activeMembers, activeContributions, fixedType, typeFilter, passYearFilter, search]);

  const handleExport = () => {
    const slug = fixedType ? fixedType.toLowerCase().replace(/\s+/g, '_') : 'all_members';
    exportToCSV(
      `maagic_${slug}`,
      [
        { key: 'memberNo', label: 'Member No.' },
        { key: 'name', label: 'Name' },
        { key: 'membershipType', label: 'Membership Type' },
        { key: 'email', label: 'Email' },
        { key: 'passYear', label: 'Pass Year' },
        { key: 'dob', label: 'DOB' },
        { key: 'address', label: 'Address' },
        { key: 'mobile', label: 'Mobile' },
        { key: 'totalContribution', label: 'Total Contribution (INR)' },
      ],
      enrichedMembers
    );
    toast.success(`Exported ${enrichedMembers.length} member records to CSV.`);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    archiveMember(deleteTarget.id);
    toast.success(`Archived member ${deleteTarget.name} (${deleteTarget.memberNo}).`);
    setDeleteTarget(null);
  };

  const addRoute = fixedType
    ? `/admin/members/new?type=${encodeURIComponent(fixedType)}`
    : '/admin/members/new';

  const columns = [
    {
      key: 'memberNo',
      label: 'Member No.',
      sortable: true,
      render: (row) => (
        <span className="font-mono text-xs font-semibold text-navy-900">{row.memberNo}</span>
      ),
    },
    {
      key: 'name',
      label: 'Name',
      sortable: true,
      render: (row) => (
        <Link
          to={`/admin/members/${row.id}`}
          className="font-semibold text-slate-900 hover:text-navy-700 hover:underline"
        >
          {row.name}
        </Link>
      ),
    },
    {
      key: 'membershipType',
      label: 'Membership Type',
      sortable: true,
      render: (row) => <StatusBadge status={row.membershipType} />,
    },
    {
      key: 'email',
      label: 'Email',
      sortable: true,
      render: (row) => (
        <span className="text-xs text-slate-600">{row.email || '—'}</span>
      ),
    },
    {
      key: 'passYear',
      label: 'Pass Year',
      sortable: true,
      render: (row) => (
        <span className="font-mono text-xs tabular-nums text-slate-700">{row.passYear || '—'}</span>
      ),
    },
    {
      key: 'dob',
      label: 'DOB',
      sortable: true,
      render: (row) => <span className="text-xs whitespace-nowrap">{formatDate(row.dob)}</span>,
    },
    {
      key: 'address',
      label: 'Address',
      render: (row) => (
        <span className="block max-w-[200px] truncate text-xs text-slate-600" title={row.address}>
          {row.address || '—'}
        </span>
      ),
    },
    {
      key: 'mobile',
      label: 'Mobile',
      render: (row) => (
        <span className="font-mono text-xs whitespace-nowrap text-slate-700">
          {row.mobile || '—'}
        </span>
      ),
    },
    ...(fixedType
      ? [
          {
            key: 'totalContribution',
            label: 'Contribution',
            sortable: true,
            align: 'right',
            render: (row) => (
              <span className="font-mono text-xs font-semibold text-emerald-800">
                {formatINR(row.totalContribution)}
              </span>
            ),
          },
        ]
      : []),
    {
      key: 'actions',
      label: 'Actions',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1 no-print">
          <button
            type="button"
            onClick={() => navigate(`/admin/members/${row.id}`)}
            aria-label={`View ${row.name}`}
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => navigate(`/admin/members/${row.id}/edit`)}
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
      {/* Header Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            {pageHeader?.title || 'Members Directory'}
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            {pageHeader?.subtitle ||
              'Complete alumni register for MAAGIC – Members of Alumni Association of GIC BBK.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          {pageHeader?.extraActions}
          <Button variant="outline" size="sm" icon={Upload} onClick={() => navigate('/admin/settings')}>
            Import CSV
          </Button>
          <Button variant="outline" size="sm" icon={Download} onClick={handleExport}>
            Export CSV
          </Button>
          <Button variant="outline" size="sm" icon={Printer} onClick={triggerPrint}>
            Print
          </Button>
          <Button variant="primary" size="sm" icon={Plus} onClick={() => navigate(addRoute)}>
            {fixedType ? `Add ${fixedType}` : 'Add Member'}
          </Button>
        </div>
      </div>

      {summarySlot}

      {/* Search & Filters */}
      <div className="no-print grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-12">
        <div className={fixedType ? 'sm:col-span-8' : 'sm:col-span-6'}>
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by Name, Member No., Email, Mobile, or Pass Year..."
          />
        </div>
        {!fixedType && (
          <div className="sm:col-span-3">
            <Select
              aria-label="Filter by Membership Type"
              placeholder="All Membership Types"
              options={['Life Member', 'General Member']}
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            />
          </div>
        )}
        <div className={fixedType ? 'sm:col-span-4' : 'sm:col-span-3'}>
          <Select
            aria-label="Filter by Pass Year"
            placeholder="All Pass Years"
            options={passYears}
            value={passYearFilter}
            onChange={(e) => setPassYearFilter(e.target.value)}
          />
        </div>
      </div>

      {/* Table / Mobile Cards */}
      <DataTable
        columns={columns}
        data={enrichedMembers}
        pageSize={10}
        defaultSort={{ key: 'memberNo', direction: 'asc' }}
        emptyTitle={fixedType ? `No ${fixedType}s found` : 'No members found'}
        emptyDescription="Try clearing your filters or register a new MAAGIC member."
        emptyActionLabel={fixedType ? `Add ${fixedType}` : 'Add Member'}
        onEmptyAction={() => navigate(addRoute)}
        renderMobileCard={(row) => (
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-mono text-xs font-semibold text-navy-900">{row.memberNo}</p>
                <Link
                  to={`/admin/members/${row.id}`}
                  className="text-base font-semibold text-slate-900 hover:underline"
                >
                  {row.name}
                </Link>
              </div>
              <StatusBadge status={row.membershipType} />
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs text-slate-600">
              <div>
                <span className="text-slate-400">Pass Year:</span>{' '}
                <span className="font-mono text-slate-800">{row.passYear || '—'}</span>
              </div>
              <div>
                <span className="text-slate-400">Mobile:</span>{' '}
                <span className="font-mono text-slate-800">{row.mobile || '—'}</span>
              </div>
              <div className="col-span-2 truncate">
                <span className="text-slate-400">Email:</span> {row.email || '—'}
              </div>
              {fixedType && (
                <div className="col-span-2">
                  <span className="text-slate-400">Total Contribution:</span>{' '}
                  <span className="font-mono font-semibold text-emerald-800">
                    {formatINR(row.totalContribution)}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                icon={Eye}
                onClick={() => navigate(`/admin/members/${row.id}`)}
                className="flex-1"
              >
                View
              </Button>
              <Button
                variant="outline"
                size="sm"
                icon={Edit3}
                onClick={() => navigate(`/admin/members/${row.id}/edit`)}
                className="flex-1"
              >
                Edit
              </Button>
              <Button
                variant="ghost"
                size="sm"
                icon={Trash2}
                onClick={() => setDeleteTarget(row)}
                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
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
        title="Archive Member Record"
        message={`Are you sure you want to delete "${deleteTarget?.name}" (${deleteTarget?.memberNo})?`}
        detail="This member will be soft-archived so historical contribution and donation records remain financially auditable. You can restore archived records anytime from Settings."
        confirmLabel="Delete"
      />
    </div>
  );
}
