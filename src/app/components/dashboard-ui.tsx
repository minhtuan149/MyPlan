'use client';

import type { ReactNode } from 'react';
import {
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Circle,
  FileText,
  FolderKanban,
  ListTodo,
  LogOut,
  Menu,
  MoreHorizontal,
  Pencil,
  Settings,
  Sparkles,
  Trash2,
  UserRound,
  X,
} from 'lucide-react';
import styles from '../dashboard.module.css';

export type StatusLevel = 'critical' | 'high' | 'normal' | 'low';
export type DashboardTab = 'tasks' | 'all_tasks' | 'notes' | 'statuses';

export interface DashboardStatus {
  id: number;
  name: string;
  level: StatusLevel;
}

export interface DashboardTask {
  id: number;
  title: string;
  description: string | null;
  note: string | null;
  status_id: number | null;
  status_name: string | null;
  status_level: StatusLevel | null;
  deadline: string | null;
  created_at: string;
}

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`${styles.brand} ${compact ? styles.brandCompact : ''}`} aria-label="MyPlan">
      <span className={styles.brandMark} aria-hidden="true">
        <Check size={19} strokeWidth={3} />
      </span>
      <span>MyPlan</span>
    </div>
  );
}

export function TopNavbar({
  email,
  onLogout,
  onOpenMenu,
  disabled,
}: {
  email?: string;
  onLogout: () => void;
  onOpenMenu: () => void;
  disabled?: boolean;
}) {
  const username = email?.split('@')[0] || 'there';
  const initial = username.charAt(0).toUpperCase();

  return (
    <header className={styles.header}>
      <div className={styles.headerBrandGroup}>
        <button className={styles.mobileMenuButton} onClick={onOpenMenu} aria-label="Open navigation">
          <Menu size={21} />
        </button>
        <Brand />
      </div>

      {email && (
        <div className={styles.userInfo}>
          <div className={styles.avatar} aria-hidden="true">{initial}</div>
          <div className={styles.userCopy}>
            <span className={styles.welcomeLine}>Welcome, <strong>{username}</strong></span>
            <span className={styles.emailLine}>{email}</span>
          </div>
          <button onClick={onLogout} className={styles.logoutBtn} disabled={disabled}>
            <LogOut size={17} />
            <span>Logout</span>
          </button>
        </div>
      )}
    </header>
  );
}

const navigation: Array<{ section: string; items: Array<{ id: DashboardTab; label: string; icon: typeof ListTodo }> }> = [
  {
    section: 'Workspace',
    items: [
      { id: 'tasks', label: 'Tasks', icon: ListTodo },
      { id: 'all_tasks', label: 'All Tasks', icon: FolderKanban },
      { id: 'notes', label: 'Notes', icon: FileText },
    ],
  },
  {
    section: 'Settings',
    items: [{ id: 'statuses', label: 'Manage Statuses', icon: Settings }],
  },
];

export function Sidebar({
  activeTab,
  onChange,
  open,
  onClose,
  counts,
}: {
  activeTab: DashboardTab;
  onChange: (tab: DashboardTab) => void;
  open: boolean;
  onClose: () => void;
  counts: { tasks: number; notes: number };
}) {
  const selectTab = (tab: DashboardTab) => {
    onChange(tab);
    onClose();
  };

  return (
    <>
      <button
        className={`${styles.sidebarScrim} ${open ? styles.sidebarScrimVisible : ''}`}
        onClick={onClose}
        aria-label="Close navigation"
        tabIndex={open ? 0 : -1}
      />
      <aside className={`${styles.sidebar} ${open ? styles.sidebarOpen : ''}`} aria-label="Main navigation">
        <div className={styles.sidebarMobileHeader}>
          <Brand compact />
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close navigation">
            <X size={20} />
          </button>
        </div>

        <nav className={styles.sidebarNav}>
          {navigation.map((group) => (
            <div className={styles.navGroup} key={group.section}>
              <p className={styles.navLabel}>{group.section}</p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const count = item.id === 'tasks' || item.id === 'all_tasks'
                  ? counts.tasks
                  : item.id === 'notes'
                    ? counts.notes
                    : null;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    className={`${styles.navItem} ${activeTab === item.id ? styles.navItemActive : ''}`}
                    aria-current={activeTab === item.id ? 'page' : undefined}
                  >
                    <Icon size={19} strokeWidth={1.9} />
                    <span>{item.label}</span>
                    {count !== null && <span className={styles.navCount}>{count}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className={styles.sidebarTip}>
          <span className={styles.tipIcon}><Sparkles size={17} /></span>
          <div>
            <strong>Plan with clarity</strong>
            <p>Keep tasks, notes and workflows in one focused space.</p>
          </div>
        </div>
      </aside>
    </>
  );
}

export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
}: {
  title: string;
  description: string;
  eyebrow?: string;
  actions?: ReactNode;
}) {
  return (
    <div className={styles.sectionHeader}>
      <div className={styles.pageTitleGroup}>
        {eyebrow && <span className={styles.eyebrow}>{eyebrow}</span>}
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.subtitle}>{description}</p>
      </div>
      {actions && <div className={styles.headerActions}>{actions}</div>}
    </div>
  );
}

export function StatusBadge({ status }: { status: Pick<DashboardStatus, 'name' | 'level'> | null }) {
  if (!status) {
    return <span className={`${styles.statusBadge} ${styles.statusUnassigned}`}><Circle size={8} fill="currentColor" /> No status</span>;
  }

  return (
    <span className={`${styles.statusBadge} ${styles[`status_${status.level}`]}`}>
      <Circle size={8} fill="currentColor" />
      {status.name}
    </span>
  );
}

export function ActionMenu({
  onEdit,
  onDelete,
  editLabel = 'Edit',
  deleteLabel = 'Delete',
}: {
  onEdit: () => void;
  onDelete: () => void;
  editLabel?: string;
  deleteLabel?: string;
}) {
  return (
    <details className={styles.actionMenu}>
      <summary aria-label="Open actions" title="More actions">
        <MoreHorizontal size={19} />
      </summary>
      <div className={styles.actionMenuPopover}>
        <button type="button" onClick={onEdit}><Pencil size={15} /> {editLabel}</button>
        <button type="button" className={styles.menuDanger} onClick={onDelete}><Trash2 size={15} /> {deleteLabel}</button>
      </div>
    </details>
  );
}

export function TaskCard({
  task,
  onEdit,
  onDelete,
  deadlineClass,
}: {
  task: DashboardTask;
  onEdit: () => void;
  onDelete: () => void;
  deadlineClass?: string;
}) {
  const completed = task.status_level === 'low';
  const status = task.status_name && task.status_level
    ? { name: task.status_name, level: task.status_level }
    : null;

  return (
    <article className={`${styles.taskCard} ${completed ? styles.taskCardCompleted : ''}`}>
      <span className={styles.taskCheck} aria-label={completed ? 'Completed task' : 'Open task'}>
        {completed ? <CheckCircle2 size={21} /> : <Circle size={21} />}
      </span>
      <div className={styles.taskBody}>
        <div className={styles.taskTopline}>
          <div className={styles.taskCopy}>
            <h3 className={styles.taskTitle}>{task.title}</h3>
            {task.description && <p className={styles.taskDesc}>{task.description}</p>}
          </div>
          <ActionMenu onEdit={onEdit} onDelete={onDelete} editLabel="Edit task" deleteLabel="Delete task" />
        </div>

        <div className={styles.taskMeta}>
          <StatusBadge status={status} />
          {task.deadline && (
            <span className={`${styles.deadlineCell} ${deadlineClass || ''}`}>
              <CalendarDays size={15} />
              {new Date(task.deadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          )}
          {task.note && (
            <span className={styles.noteMeta} title={task.note}>
              <FileText size={15} />
              {task.note}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

export function EmptyState({
  type,
  title,
  description,
  action,
}: {
  type: 'tasks' | 'notes' | 'statuses';
  title: string;
  description: string;
  action?: ReactNode;
}) {
  const Icon = type === 'notes' ? FileText : type === 'statuses' ? Settings : FolderKanban;

  return (
    <div className={styles.emptyState}>
      <div className={styles.emptyIllustration} aria-hidden="true">
        <span className={styles.emptyOrb} />
        <span className={styles.emptyIcon}><Icon size={34} strokeWidth={1.8} /></span>
        <span className={styles.emptyCheck}><CheckCircle2 size={18} /></span>
      </div>
      <div className={styles.emptyCopy}>
        <h2 className={styles.emptyStateTitle}>{title}</h2>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}

export function ModalShell({
  title,
  description,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className={styles.modalOverlay}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className={`${styles.modalContent} ${wide ? styles.modalWide : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <div className={styles.modalHeader}>
          <div>
            <h2 id="modal-title" className={styles.modalTitle}>{title}</h2>
            {description && <p className={styles.modalDescription}>{description}</p>}
          </div>
          <button type="button" onClick={onClose} className={styles.closeBtn} aria-label="Close dialog">
            <X size={20} />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function SummaryCard({ label, value, tone = 'default' }: { label: string; value: number; tone?: 'default' | 'accent' }) {
  return (
    <div className={`${styles.summaryCard} ${tone === 'accent' ? styles.summaryCardAccent : ''}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      <ChevronRight size={16} aria-hidden="true" />
    </div>
  );
}

export function UserIcon() {
  return <UserRound size={17} aria-hidden="true" />;
}
