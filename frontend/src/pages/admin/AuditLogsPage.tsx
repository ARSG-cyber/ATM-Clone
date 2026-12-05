import { useCallback, useEffect, useState } from 'react';
import { Search, ShieldAlert } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Pagination } from '@/components/ui/Pagination';
import { Skeleton } from '@/components/ui/Skeleton';
import { Table, type TableColumn } from '@/components/ui/Table';
import { adminService } from '@/services/adminService';
import { getErrorMessage } from '@/services/api';
import type { AuditLogRecord, PaginationMeta } from '@/types';
import { formatDateTime } from '@/utils/format';

export function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [actionFilter, setActionFilter] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminService.listAuditLogs({
        page,
        limit: 20,
        action: actionFilter.trim() || undefined,
      });
      setLogs(res.items);
      setMeta(res.meta);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load audit logs'));
    } finally {
      setLoading(false);
    }
  }, [page, actionFilter]);

  useEffect(() => {
    let active = true;
    adminService
      .listAuditLogs({
        page,
        limit: 20,
        action: actionFilter.trim() || undefined,
      })
      .then((res) => {
        if (!active) return;
        setLogs(res.items);
        setMeta(res.meta);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Failed to load audit logs'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, actionFilter]);

  const columns: TableColumn<AuditLogRecord>[] = [
    {
      key: 'action',
      header: 'Event Action',
      render: (log) => (
        <Badge
          tone={
            log.action.includes('FAILED') || log.action.includes('LOCKED') || log.action.includes('BLOCKED')
              ? 'red'
              : log.action.includes('ADMIN')
                ? 'blue'
                : 'green'
          }
        >
          {log.action}
        </Badge>
      ),
    },
    {
      key: 'actor',
      header: 'Actor',
      render: (log) => (
        <div>
          <p className="text-xs font-medium text-[#F8FAFC]">
            {log.user ? `${log.user.firstName} ${log.user.lastName}` : 'Anonymous / System'}
          </p>
          {log.user && <p className="text-[11px] text-[#94A3B8]">{log.user.email}</p>}
        </div>
      ),
    },
    {
      key: 'entity',
      header: 'Entity',
      render: (log) => (
        <span className="font-mono-tabular text-xs text-[#94A3B8]">
          {log.entityType} {log.entityId ? `· ${log.entityId.slice(0, 8)}` : ''}
        </span>
      ),
    },
    {
      key: 'ip',
      header: 'IP Address',
      render: (log) => (
        <span className="font-mono-tabular text-xs text-[#94A3B8]">{log.ipAddress || '—'}</span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Timestamp',
      render: (log) => (
        <span className="text-xs text-[#94A3B8]">{formatDateTime(log.createdAt)}</span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2563EB]/15 text-[#38BDF8]">
          <ShieldAlert className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC]">Security Audit Logs</h1>
          <p className="text-sm text-[#94A3B8]">
            Immutable record of authentication events, ATM operations, and admin actions.
          </p>
        </div>
      </div>

      <Card>
        <div className="flex items-center rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0D1628] px-3 py-2 max-w-md">
          <Search className="h-4 w-4 text-[#64748B] mr-2" />
          <input
            type="search"
            value={actionFilter}
            onChange={(e) => {
              setPage(1);
              setActionFilter(e.target.value);
            }}
            placeholder="Filter by action (e.g. AUTH_LOGIN, ATM_TRANSFER)..."
            className="w-full bg-transparent text-sm text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none"
          />
        </div>
      </Card>

      <Card>
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadLogs()} />
        ) : logs.length === 0 ? (
          <EmptyState title="No audit logs" description="No audit events match your filter." />
        ) : (
          <>
            <Table columns={columns} data={logs} keyExtractor={(l) => l.id} />
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        )}
      </Card>
    </div>
  );
}
