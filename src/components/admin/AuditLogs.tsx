// ============================================
// AUDIT LOGS COMPONENT
// View administrative action history
// ============================================

import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAdminStore } from '../../stores/adminStore';
import './AuditLogs.css';

const ACTION_LABELS: Record<string, string> = {
  role_change: 'admin.actions.roleChange',
  status_change: 'admin.actions.statusChange',
  user_invited: 'admin.actions.userInvited',
  user_deleted: 'admin.actions.userDeleted',
  coach_assigned: 'admin.actions.coachAssigned',
  coach_unassigned: 'admin.actions.coachUnassigned',
  permission_change: 'admin.actions.permissionChange',
  program_assigned: 'admin.actions.programAssigned',
  settings_change: 'admin.actions.settingsChange',
};

export const AuditLogs: React.FC = () => {
  const { t } = useTranslation();
  const { auditLogs, auditLogsLoading, auditLogsTotalCount, fetchAuditLogs } = useAdminStore();
  const [currentPage, setCurrentPage] = useState(1);
  const [filterAction, setFilterAction] = useState('');
  const pageSize = 25;

  useEffect(() => {
    fetchAuditLogs(currentPage, pageSize, filterAction || undefined);
  }, [currentPage, filterAction, fetchAuditLogs]);

  const totalPages = Math.ceil(auditLogsTotalCount / pageSize);

  const getActionLabel = (action: string) => {
    return t(ACTION_LABELS[action] || action);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('nl-NL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getRoleBadge = (role: string) => {
    const colors: Record<string, string> = {
      owner: 'var(--color-warning)',
      admin: 'var(--color-danger)',
      coach: 'var(--color-primary)',
      user: 'var(--color-text-tertiary)',
    };
    return (
      <span className="role-badge" style={{ backgroundColor: `${colors[role] || colors.user}20`, color: colors[role] || colors.user }}>
        {t(`admin.roles.${role}`)}
      </span>
    );
  };

  if (auditLogsLoading && auditLogs.length === 0) {
    return (
      <div className="audit-logs">
        <div className="table-loading">
          <div className="spinner"></div>
          <span>{t('admin.loadingAuditLogs')}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="audit-logs">
      <div className="management-toolbar">
        <div className="toolbar-left">
          <h2 className="management-title">{t('admin.auditLogs')}</h2>
          <span className="management-count">{auditLogsTotalCount} {t('admin.entriesFound')}</span>
        </div>
        <div className="toolbar-right">
          <select
            value={filterAction}
            onChange={(e) => {
              setFilterAction(e.target.value);
              setCurrentPage(1);
            }}
            className="filter-select"
            aria-label={t('admin.filterByAction')}
          >
            <option value="">{t('admin.allActions')}</option>
            {Object.entries(ACTION_LABELS).map(([key, label]) => (
              <option key={key} value={key}>{t(label)}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="table-container">
        {auditLogs.length === 0 ? (
          <div className="table-empty">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>
            <h3>{t('admin.noAuditLogs')}</h3>
            <p>{t('admin.noAuditLogsMessage')}</p>
          </div>
        ) : (
          <table className="audit-table" role="grid">
            <thead>
              <tr>
                <th scope="col">{t('admin.columns.date')}</th>
                <th scope="col">{t('admin.columns.actor')}</th>
                <th scope="col">{t('admin.columns.action')}</th>
                <th scope="col">{t('admin.columns.target')}</th>
                <th scope="col">{t('admin.columns.changes')}</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="date-cell">{formatDate(log.created_at)}</td>
                  <td>
                    <div className="actor-cell">
                      <div className="actor-info">
                        <span className="actor-name">{log.actor?.full_name || log.actor?.email || 'Unknown'}</span>
                        <span className="actor-email">{log.actor?.email}</span>
                      </div>
                      {getRoleBadge(log.actor_role)}
                    </div>
                  </td>
                  <td>
                    <span className="action-badge">{getActionLabel(log.action)}</span>
                  </td>
                  <td>
                    {log.target ? (
                      <div className="target-cell">
                        <span className="target-name">{log.target.full_name || log.target.email || 'Unknown'}</span>
                        {log.target_role && getRoleBadge(log.target_role)}
                      </div>
                    ) : (
                      <span className="text-muted">{t('admin.system')}</span>
                    )}
                  </td>
                  <td>
                    <div className="changes-cell">
                      {log.old_value && log.new_value && (
                        <details className="changes-details">
                          <summary>{t('admin.viewChanges')}</summary>
                          <div className="changes-content">
                            <div className="change-row">
                              <span className="change-label">{t('admin.before')}</span>
                              <pre className="change-value">{JSON.stringify(log.old_value, null, 2)}</pre>
                            </div>
                            <div className="change-row">
                              <span className="change-label">{t('admin.after')}</span>
                              <pre className="change-value">{JSON.stringify(log.new_value, null, 2)}</pre>
                            </div>
                          </div>
                        </details>
                      )}
                      {log.metadata && Object.keys(log.metadata).length > 0 && (
                        <details className="changes-details">
                          <summary>{t('admin.metadata')}</summary>
                          <pre className="change-value">{JSON.stringify(log.metadata, null, 2)}</pre>
                        </details>
                      )}
                      {!log.old_value && !log.new_value && !log.metadata && (
                        <span className="text-muted">{t('admin.noDetails')}</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {totalPages > 1 && (
        <nav className="pagination" aria-label={t('admin.pagination')}>
          <button
            className="pagination-btn"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            aria-label={t('admin.previousPage')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
          </button>
          <div className="pagination-pages">
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((page) => page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1))
              .map((page, idx, arr) => (
                <React.Fragment key={page}>
                  {idx > 0 && arr[idx - 1] !== page - 1 && <span className="pagination-ellipsis">…</span>}
                  <button
                    className={`pagination-btn ${page === currentPage ? 'active' : ''}`}
                    onClick={() => setCurrentPage(page)}
                    aria-label={`${t('admin.page')} ${page}`}
                    aria-current={page === currentPage ? 'page' : undefined}
                  >
                    {page}
                  </button>
                </React.Fragment>
              ))}
          </div>
          <button
            className="pagination-btn"
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            aria-label={t('admin.nextPage')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </button>
        </nav>
      )}
    </div>
  );
};