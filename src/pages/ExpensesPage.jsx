import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Download,
  Edit3,
  Eye,
  Plus,
  Printer,
  ReceiptIndianRupee,
  Trash2,
} from 'lucide-react';
import { Badge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { Card, StatCard } from '../components/common/Card.jsx';
import { DataTable } from '../components/common/DataTable.jsx';
import { SearchInput, Select } from '../components/common/FormControls.jsx';
import { ConfirmDialog, Modal } from '../components/common/Modal.jsx';
import { ExpenseModal } from '../components/expenses/ExpenseModal.jsx';
import { useData } from '../context/DataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { EXPENSE_CATEGORIES } from '../data/seedData.js';
import {
  exportToCSV,
  formatDate,
  formatINR,
  formatNumber,
  triggerPrint,
} from '../utils/formatters.js';

export function ExpensesPage() {
  const { activeExpenses, activeEvents, archiveExpense } = useData();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [eventFilter, setEventFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [viewingRecord, setViewingRecord] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const eventMap = useMemo(
    () => Object.fromEntries(activeEvents.map((e) => [e.id, e])),
    [activeEvents]
  );

  const enrichedExpenses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeExpenses
      .map((ex) => ({
        ...ex,
        eventName: eventMap[ex.eventId]?.name || 'Unassigned Event',
      }))
      .filter((ex) => {
        if (eventFilter && ex.eventId !== eventFilter) return false;
        if (categoryFilter && ex.category !== categoryFilter) return false;
        if (!q) return true;
        return (
          ex.eventName.toLowerCase().includes(q) ||
          ex.category.toLowerCase().includes(q) ||
          ex.paidTo.toLowerCase().includes(q) ||
          ex.description.toLowerCase().includes(q) ||
          String(ex.amount).includes(q) ||
          String(ex.date || '').includes(q)
        );
      });
  }, [activeExpenses, eventMap, eventFilter, categoryFilter, search]);

  const totalExpenses = useMemo(
    () => enrichedExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0),
    [enrichedExpenses]
  );

  const byEvent = useMemo(() => {
    const map = {};
    enrichedExpenses.forEach((ex) => {
      if (!map[ex.eventId]) {
        map[ex.eventId] = { id: ex.eventId, name: ex.eventName, total: 0, count: 0 };
      }
      map[ex.eventId].total += Number(ex.amount) || 0;
      map[ex.eventId].count += 1;
    });
    return Object.values(map).sort((a, b) => b.total - a.total);
  }, [enrichedExpenses]);

  const byCategory = useMemo(() => {
    const map = {};
    enrichedExpenses.forEach((ex) => {
      if (!map[ex.category]) {
        map[ex.category] = { category: ex.category, total: 0, count: 0 };
      }
      map[ex.category].total += Number(ex.amount) || 0;
      map[ex.category].count += 1;
    });
    return Object.values(map).sort((a, b) => b.total - a.total);
  }, [enrichedExpenses]);

  const handleExport = () => {
    exportToCSV(
      'maagic_expenses',
      [
        { key: 'id', label: 'Expense ID' },
        { key: 'eventName', label: 'Event' },
        { key: 'date', label: 'Expense Date' },
        { key: 'category', label: 'Category' },
        { key: 'description', label: 'Description' },
        { key: 'paidTo', label: 'Paid To' },
        { key: 'paymentMethod', label: 'Payment Method' },
        { key: 'referenceNo', label: 'Reference' },
        { key: 'amount', label: 'Amount (INR)' },
        { key: 'receiptName', label: 'Receipt' },
        { key: 'notes', label: 'Notes' },
      ],
      enrichedExpenses
    );
    toast.success(`Exported ${enrichedExpenses.length} expense records to CSV.`);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    archiveExpense(deleteTarget.id);
    toast.success('Expense record archived.');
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
      key: 'eventName',
      label: 'Event',
      sortable: true,
      render: (row) =>
        row.eventId ? (
          <Link
            to={`/admin/events/${row.eventId}`}
            className="text-xs font-semibold text-navy-800 hover:underline"
          >
            {row.eventName}
          </Link>
        ) : (
          <span className="text-xs text-slate-600">{row.eventName}</span>
        ),
    },
    {
      key: 'category',
      label: 'Category',
      sortable: true,
      render: (row) => <Badge tone="slate">{row.category}</Badge>,
    },
    {
      key: 'description',
      label: 'Description',
      render: (row) => (
        <div className="max-w-[240px]">
          <p className="truncate font-medium text-slate-900" title={row.description}>
            {row.description}
          </p>
          <p className="text-xs text-slate-500">Paid to: {row.paidTo}</p>
        </div>
      ),
    },
    {
      key: 'paymentMethod',
      label: 'Payment',
      sortable: true,
      render: (row) => (
        <div className="text-xs">
          <p className="text-slate-800">{row.paymentMethod}</p>
          {row.referenceNo && (
            <p className="font-mono text-[11px] text-slate-400">{row.referenceNo}</p>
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
        <span className="font-mono font-semibold text-rose-700">{formatINR(row.amount)}</span>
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
            aria-label="View expense"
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
            aria-label="Edit expense"
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
          >
            <Edit3 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            aria-label="Archive expense"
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
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Expense Management</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Track event-wise and category-wise expenditures with bill references and receipts.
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
            onClick={() => {
              setEditingRecord(null);
              setModalOpen(true);
            }}
          >
            Add Expense
          </Button>
        </div>
      </div>

      {/* Top KPI */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Expenses (Filtered)"
          value={formatINR(totalExpenses)}
          subtext={`Across ${formatNumber(enrichedExpenses.length)} expense record(s)`}
          icon={ReceiptIndianRupee}
          accent="red"
        />
        <StatCard
          label="Events with Expenses"
          value={formatNumber(byEvent.length)}
          subtext="Distinct events billed"
          icon={ReceiptIndianRupee}
          accent="navy"
        />
        <StatCard
          label="Categories Used"
          value={formatNumber(byCategory.length)}
          subtext="Out of 11 standard categories"
          icon={ReceiptIndianRupee}
          accent="amber"
        />
      </div>

      {/* Event-wise & Category-wise Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Event-wise Expenses" subtitle="Summed dynamically per event">
          {byEvent.length === 0 ? (
            <p className="text-sm text-slate-500">No event expenses recorded.</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {byEvent.map((ev) => (
                <li key={ev.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <Link
                      to={`/admin/events/${ev.id}`}
                      className="block truncate font-medium text-slate-900 hover:text-navy-700 hover:underline"
                    >
                      {ev.name}
                    </Link>
                    <span className="text-xs text-slate-500">{ev.count} item(s)</span>
                  </div>
                  <span className="font-mono font-semibold text-rose-700 tabular-nums shrink-0">
                    {formatINR(ev.total)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Category-wise Expenses" subtitle="Breakdown across expense heads">
          {byCategory.length === 0 ? (
            <p className="text-sm text-slate-500">No expense categories recorded.</p>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {byCategory.map((cat) => (
                <li key={cat.category} className="flex items-center justify-between gap-3 py-2.5">
                  <div>
                    <span className="font-medium text-slate-900">{cat.category}</span>
                    <span className="ml-2 text-xs text-slate-500">({cat.count})</span>
                  </div>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {formatINR(cat.total)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Filters */}
      <div className="no-print grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-12">
        <div className="sm:col-span-6">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search by event, category, payee, description, or amount..."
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
        <div className="sm:col-span-3">
          <Select
            aria-label="Filter by Category"
            placeholder="All Categories"
            options={EXPENSE_CATEGORIES}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          />
        </div>
      </div>

      {/* Expense Table */}
      <DataTable
        columns={columns}
        data={enrichedExpenses}
        pageSize={10}
        defaultSort={{ key: 'date', direction: 'desc' }}
        emptyTitle="No expenses found"
        emptyDescription="Add an event expense to start tracking expenditures."
        emptyActionLabel="Add Expense"
        onEmptyAction={() => {
          setEditingRecord(null);
          setModalOpen(true);
        }}
        renderMobileCard={(row) => (
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-slate-900">{row.description}</p>
                <p className="text-xs text-slate-500">
                  {row.eventName} · {formatDate(row.date)}
                </p>
              </div>
              <span className="font-mono text-sm font-bold text-rose-700">
                {formatINR(row.amount)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <Badge tone="slate">{row.category}</Badge>
              <span>Paid to: {row.paidTo}</span>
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

      <ExpenseModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingRecord(null);
        }}
        initialRecord={editingRecord}
      />

      <Modal
        isOpen={Boolean(viewingRecord)}
        onClose={() => setViewingRecord(null)}
        title="Expense Voucher Details"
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
              <dt className="text-slate-500">Expense ID</dt>
              <dd className="font-mono text-xs">{viewingRecord.id}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Event</dt>
              <dd className="font-semibold text-right">{viewingRecord.eventName}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Category</dt>
              <dd>{viewingRecord.category}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Amount</dt>
              <dd className="font-mono font-bold text-rose-700">
                {formatINR(viewingRecord.amount)}
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Date</dt>
              <dd>{formatDate(viewingRecord.date)}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Paid To</dt>
              <dd className="text-right">{viewingRecord.paidTo}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Payment Method</dt>
              <dd>{viewingRecord.paymentMethod}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Reference</dt>
              <dd className="font-mono text-xs">{viewingRecord.referenceNo || '—'}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Receipt File</dt>
              <dd className="font-mono text-xs">{viewingRecord.receiptName || '—'}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Description &amp; Notes</dt>
              <dd className="mt-1 text-slate-800">{viewingRecord.description}</dd>
              {viewingRecord.notes && (
                <dd className="mt-1 text-xs text-slate-500">{viewingRecord.notes}</dd>
              )}
            </div>
          </dl>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Archive Expense"
        message={`Are you sure you want to delete this ${formatINR(deleteTarget?.amount)} expense?`}
        detail="Archived expenses can be restored from Settings."
        confirmLabel="Delete"
      />
    </div>
  );
}
