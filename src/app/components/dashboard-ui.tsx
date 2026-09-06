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
import { formatDate } from '@/i18n/formatters';
import { useLocale } from '@/i18n/locale-provider';
import type { Locale } from '@/i18n/config';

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

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale, t } = useLocale();
  const options: Array<{ locale: Locale; flag: string; label: string; code: string }> = [
    { locale: 'vi', flag: '🇻🇳', label: t('language.vietnamese'), code: 'VI' },
    { locale: 'en', flag: '🇬🇧', label: t('language.english'), code: 'EN' },
  ];
  const selected = options.find((option) => option.locale === locale) || options[1];

  return (
    <details className={`${styles.languageSwitcher} ${compact ? styles.languageSwitcherCompact : ''}`}>
      <summary className={styles.languageSummary} aria-label={t('language.switch')} title={t('language.switch')}>
        <span aria-hidden="true">{selected.flag}</span>
        <span>{selected.code}</span>
        <span className={styles.languageChevron} aria-hidden="true">▾</span>
      </summary>
      <div className={styles.languageMenu} role="menu">
        {options.map((option) => (
          <button
            key={option.locale}
            type="button"
            role="menuitemradio"
            aria-checked={locale === option.locale}
            className={locale === option.locale ? styles.languageOptionActive : ''}
            onClick={(event) => {
              setLocale(option.locale);
              event.currentTarget.closest('details')?.removeAttribute('open');
            }}
          >
            <span aria-hidden="true">{option.flag}</span>
            <span>{option.label}</span>
            {locale === option.locale && <span aria-hidden="true">✓</span>}
          </button>
        ))}
      </div>
    </details>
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
  const { t } = useLocale();
  const username = email?.split('@')[0] || 'there';
  const initial = username.charAt(0).toUpperCase();

  return (
    <header className={styles.header}>
      <div className={styles.headerBrandGroup}>
        <button className={styles.mobileMenuButton} onClick={onOpenMenu} aria-label={t('navbar.openNavigation')}>
          <Menu size={21} />
        </button>
        <Brand />
      </div>

      {email && (
        <div className={styles.userInfo}>
          <LanguageSwitcher />
          <div className={styles.avatar} aria-hidden="true">{initial}</div>
          <div className={styles.userCopy}>
            <span className={styles.welcomeLine}>{t('navbar.welcome')} <strong>{username}</strong></span>
            <span className={styles.emailLine}>{email}</span>
          </div>
          <button onClick={onLogout} className={styles.logoutBtn} disabled={disabled}>
            <LogOut size={17} />
            <span>{t('navbar.logout')}</span>
          </button>
        </div>
      )}
    </header>
  );
}

const navigation: Array<{ sectionKey: 'navigation.workspace' | 'navigation.settings'; items: Array<{ id: DashboardTab; labelKey: 'navigation.tasks' | 'navigation.allTasks' | 'navigation.notes' | 'navigation.statuses'; icon: typeof ListTodo }> }> = [
  {
    sectionKey: 'navigation.workspace',
    items: [
      { id: 'tasks', labelKey: 'navigation.tasks', icon: ListTodo },
      { id: 'all_tasks', labelKey: 'navigation.allTasks', icon: FolderKanban },
      { id: 'notes', labelKey: 'navigation.notes', icon: FileText },
    ],
  },
  {
    sectionKey: 'navigation.settings',
    items: [{ id: 'statuses', labelKey: 'navigation.statuses', icon: Settings }],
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
  const { t } = useLocale();
  const selectTab = (tab: DashboardTab) => {
    onChange(tab);
    onClose();
  };

  return (
    <>
      <button
        className={`${styles.sidebarScrim} ${open ? styles.sidebarScrimVisible : ''}`}
        onClick={onClose}
        aria-label={t('navbar.closeNavigation')}
        tabIndex={open ? 0 : -1}
      />
      <aside className={`${styles.sidebar} ${open ? styles.sidebarOpen : ''}`} aria-label={t('navigation.main')}>
        <div className={styles.sidebarMobileHeader}>
          <Brand compact />
          <button className={styles.closeBtn} onClick={onClose} aria-label={t('navbar.closeNavigation')}>
            <X size={20} />
          </button>
        </div>

        <nav className={styles.sidebarNav}>
          {navigation.map((group) => (
            <div className={styles.navGroup} key={group.sectionKey}>
              <p className={styles.navLabel}>{t(group.sectionKey)}</p>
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
                    <span>{t(item.labelKey)}</span>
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
            <strong>{t('sidebar.tipTitle')}</strong>
            <p>{t('sidebar.tipText')}</p>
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
  const { t } = useLocale();
  if (!status) {
    return <span className={`${styles.statusBadge} ${styles.statusUnassigned}`}><Circle size={8} fill="currentColor" /> {t('common.noStatus')}</span>;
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
  editLabel,
  deleteLabel,
}: {
  onEdit: () => void;
  onDelete: () => void;
  editLabel?: string;
  deleteLabel?: string;
}) {
  const { t } = useLocale();
  const resolvedEditLabel = editLabel || t('common.edit');
  const resolvedDeleteLabel = deleteLabel || t('common.delete');
  return (
    <details className={styles.actionMenu}>
      <summary aria-label={t('common.moreActions')} title={t('common.moreActions')}>
        <MoreHorizontal size={19} />
      </summary>
      <div className={styles.actionMenuPopover}>
        <button type="button" onClick={onEdit}><Pencil size={15} /> {resolvedEditLabel}</button>
        <button type="button" className={styles.menuDanger} onClick={onDelete}><Trash2 size={15} /> {resolvedDeleteLabel}</button>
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
  const { locale, t } = useLocale();
  const completed = task.status_level === 'low';
  const status = task.status_name && task.status_level
    ? { name: task.status_name, level: task.status_level }
    : null;

  return (
    <article className={`${styles.taskCard} ${completed ? styles.taskCardCompleted : ''}`}>
      <span className={styles.taskCheck} aria-label={completed ? t('tasks.completedLabel') : t('tasks.openLabel')}>
        {completed ? <CheckCircle2 size={21} /> : <Circle size={21} />}
      </span>
      <div className={styles.taskBody}>
        <div className={styles.taskTopline}>
          <div className={styles.taskCopy}>
            <h3 className={styles.taskTitle}>{task.title}</h3>
            {task.description && <p className={styles.taskDesc}>{task.description}</p>}
          </div>
          <ActionMenu onEdit={onEdit} onDelete={onDelete} editLabel={t('tasks.edit')} deleteLabel={t('tasks.delete')} />
        </div>

        <div className={styles.taskMeta}>
          <StatusBadge status={status} />
          {task.deadline && (
            <span className={`${styles.deadlineCell} ${deadlineClass || ''}`}>
              <CalendarDays size={15} />
              {formatDate(task.deadline, locale)}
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
  const { t } = useLocale();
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
          <button type="button" onClick={onClose} className={styles.closeBtn} aria-label={t('common.close')}>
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
