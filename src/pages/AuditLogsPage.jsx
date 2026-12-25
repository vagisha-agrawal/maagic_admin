import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { Badge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { DataTable } from '../components/common/DataTable.jsx';
import { SearchInput, Select } from '../components/common/FormControls.jsx';
import { useData } from '../context/DataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { exportToCSV, formatDateTime } from '../utils/formatters.js';

export function AuditLogsPage() {
  const { auditLogs } = useData();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const categories = useMemo(
    () => Array.from(new Set(auditLogs.map((l) => l.category).filter(Boolean))).sort(),
    [auditLogs]
  );

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return auditLogs.filter((log) => {
      if (categoryFilter && log.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        String(log.action || '').toLowerCase().includes(q) ||
        String(log.user || '').toLowerCase().includes(q) ||
        String(log.recordLabel || '').toLowerCase().includes(q) ||
        String(log.description || '').toLowerCase().includes(q)
      );
    });
  }, [auditLogs, categoryFilter, search]);

  const handleExport = () => {
    exportToCSV(
      'maagic_audit_logs',
      [
        { key: 'timestamp', label: 'Timestamp' },
        { key: 'category', label: 'Category' },
        { key: 'action', label: 'Action' },
        { key: 'user', label: 'User' },
        { key: 'recordLabel', label: 'Record' },
        { key: 'description', label: 'Description' },
      ],
      filteredLogs
    );
    toast.success(`Exported ${filteredLogs.length} audit log entries.`);
  };

  const columns = [
    {
      key: 'timestamp',
      label: 'Date / Time',
      sortable: true,
      render: (row) => (
        <span className="font-mono text-xs whitespace-nowrap text-slate-600 tabular-nums">
          {formatDateTime(row.timestamp)}
        </span>
      ),
    },
    {
      key: 'action',
      label: 'Action',
      sortable: true,
      render: (row) => (
        <div className="flex items-center gap-2">
          <Badge tone={row.category === 'Auth' ? 'navy' : row.category === 'Expense' ? 'red' : 'slate'}>
            {row.category || 'System'}
          </Badge>
          <span className="font-semibold text-slate-900">{row.action}</span>
        </div>
      ),
    },
    {
      key: 'user',
      label: 'User',
      sortable: true,
      render: (row) => <span className="text-xs text-slate-700">{row.user}</span>,
    },
    {
      key: 'recordLabel',
      label: 'Record',
      render: (row) => (
        <span className="font-mono text-xs text-slate-700">{row.recordLabel || '—'}</span>
      ),
    },
    {
      key: 'description',
      label: 'Description',
      render: (row) => <span className="text-xs text-slate-600">{row.description}</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Admin Audit Logs</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Chronological trail of logins, member updates, financial transactions, events, and
            policy changes.
          </p>
        </div>
        <Button variant="outline" size="sm" icon={Download} onClick={handleExport}>
          Export CSV
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-12">
        <div className="sm:col-span-8">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search action, administrator, record, or description..."
          />
        </div>
        <div className="sm:col-span-4">
          <Select
            aria-label="Filter by Category"
            placeholder="All Categories"
            options={categories}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          />
        </div>
      </div>

      <DataTable
        columns={columns}
        data={filteredLogs}
        pageSize={15}
        defaultSort={{ key: 'timestamp', direction: 'desc' }}
        emptyTitle="No audit logs found"
        emptyDescription="Administrative activity will be logged here automatically."
        renderMobileCard={(row) => (
          <div className="space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <span className="text-sm font-semibold text-slate-900">{row.action}</span>
              <span className="font-mono text-[11px] text-slate-400">
                {formatDateTime(row.timestamp)}
              </span>
            </div>
            <p className="text-xs text-slate-600">{row.description}</p>
            <p className="text-[11px] text-slate-400">
              {row.user} · {row.recordLabel}
            </p>
          </div>
        )}
      />
    </div>
  );
}
