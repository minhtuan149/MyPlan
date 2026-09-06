'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Bold,
  CalendarClock,
  FileText,
  Filter,
  Italic,
  List,
  ListOrdered,
  Palette,
  Plus,
  Quote,
  Search,
  Underline,
} from 'lucide-react';
import {
  ActionMenu,
  type DashboardStatus,
  type DashboardTab,
  type DashboardTask,
  EmptyState,
  ModalShell,
  PageHeader,
  Sidebar,
  StatusBadge,
  SummaryCard,
  TaskCard,
  TopNavbar,
} from './components/dashboard-ui';
import styles from './dashboard.module.css';
import { formatDate } from '@/i18n/formatters';
import { useLocale } from '@/i18n/locale-provider';
import { translateApiError } from '@/i18n/dictionaries';

interface Note {
  id: number;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export default function Dashboard() {
  const router = useRouter();
  const { locale, t } = useLocale();
  const [user, setUser] = useState<{ id: number; email: string } | null>(null);
  const [tasks, setTasks] = useState<DashboardTask[]>([]);
  const [statuses, setStatuses] = useState<DashboardStatus[]>([]);
  const [activeTab, setActiveTab] = useState<DashboardTab>('tasks');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [notes, setNotes] = useState<Note[]>([]);
  const [notesSearch, setNotesSearch] = useState('');
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [noteContent, setNoteContent] = useState('');
  const [isNoteViewModalOpen, setIsNoteViewModalOpen] = useState(false);
  const [viewingNote, setViewingNote] = useState<Note | null>(null);
  const editorRef = useRef<HTMLDivElement>(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<DashboardTask | null>(null);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [taskNote, setTaskNote] = useState('');
  const [taskStatusId, setTaskStatusId] = useState('');
  const [taskDeadline, setTaskDeadline] = useState('');
  const [taskFormError, setTaskFormError] = useState('');

  const [statusName, setStatusName] = useState('');
  const [statusLevel, setStatusLevel] = useState<DashboardStatus['level']>('normal');
  const [statusFormError, setStatusFormError] = useState('');
  const [isStatusEditModalOpen, setIsStatusEditModalOpen] = useState(false);
  const [editingStatus, setEditingStatus] = useState<DashboardStatus | null>(null);
  const [editStatusName, setEditStatusName] = useState('');
  const [editStatusLevel, setEditStatusLevel] = useState<DashboardStatus['level']>('normal');
  const [editStatusError, setEditStatusError] = useState('');

  const fetchTasks = async () => {
    const response = await fetch('/api/tasks');
    const data = await response.json();
    if (data.success) setTasks(data.tasks);
  };

  const fetchStatuses = async () => {
    const response = await fetch('/api/statuses');
    const data = await response.json();
    if (data.success) setStatuses(data.statuses);
  };

  const fetchNotes = async () => {
    const response = await fetch('/api/notes');
    const data = await response.json();
    if (data.success) setNotes(data.notes);
  };

  useEffect(() => {
    const initDashboard = async () => {
      try {
        const meResponse = await fetch('/api/auth/me');
        if (!meResponse.ok) {
          router.push('/login');
          return;
        }

        const meData = await meResponse.json();
        setUser(meData.user);
        await Promise.all([fetchTasks(), fetchStatuses(), fetchNotes()]);
      } catch (loadError) {
        console.error(loadError);
        setError(t('error.loadDashboard'));
      } finally {
        setLoading(false);
      }
    };

    initDashboard();
  }, [router, t]);

  useEffect(() => {
    if (!isNoteModalOpen) return;
    const timer = window.setTimeout(() => {
      if (editorRef.current) editorRef.current.innerHTML = noteContent || '';
    }, 50);
    return () => window.clearTimeout(timer);
    // The editor only needs to reset when a different note is opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isNoteModalOpen, editingNote?.id]);

  useEffect(() => {
    const anyOverlayOpen = mobileNavOpen || isTaskModalOpen || isStatusEditModalOpen || isNoteModalOpen || isNoteViewModalOpen;
    if (!anyOverlayOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setMobileNavOpen(false);
      setIsTaskModalOpen(false);
      setIsStatusEditModalOpen(false);
      setIsNoteModalOpen(false);
      setIsNoteViewModalOpen(false);
    };
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleEscape);
    };
  }, [mobileNavOpen, isTaskModalOpen, isStatusEditModalOpen, isNoteModalOpen, isNoteViewModalOpen]);

  const handleTabChange = (tab: DashboardTab) => {
    setActiveTab(tab);
    setStatusFilter('all');
  };

  const openAddNoteModal = () => {
    setEditingNote(null);
    setNoteContent('');
    setIsNoteModalOpen(true);
  };

  const openEditNoteModal = (note: Note) => {
    setEditingNote(note);
    setNoteContent(note.content);
    setIsNoteModalOpen(true);
  };

  const openViewNoteModal = (note: Note) => {
    setViewingNote(note);
    setIsNoteViewModalOpen(true);
  };

  const handleSaveNote = async () => {
    const currentContent = editorRef.current ? editorRef.current.innerHTML : noteContent;
    setSubmitting(true);
    try {
      const response = await fetch('/api/notes', {
        method: editingNote ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingNote ? { id: editingNote.id, content: currentContent } : { content: currentContent }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(translateApiError(data.error, t, 'error.saveNote'));
      await fetchNotes();
      setIsNoteModalOpen(false);
    } catch (saveError: unknown) {
      alert(saveError instanceof Error ? saveError.message : t('error.saveNote'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteNote = async (id: number) => {
    if (!confirm(t('notes.deleteConfirm'))) return;
    setSubmitting(true);
    try {
      const response = await fetch(`/api/notes?id=${id}`, { method: 'DELETE' });
      const data = await response.json();
      if (!data.success) throw new Error(translateApiError(data.error, t, 'error.deleteNote'));
      await fetchNotes();
    } catch (deleteError: unknown) {
      alert(deleteError instanceof Error ? deleteError.message : t('error.deleteNote'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormat = (command: string, value = '') => {
    document.execCommand(command, false, value);
    if (editorRef.current) setNoteContent(editorRef.current.innerHTML);
  };

  const handleLogout = async () => {
    setSubmitting(true);
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      if (response.ok) {
        router.push('/login');
        router.refresh();
      }
    } catch (logoutError) {
      console.error('Logout error:', logoutError);
    } finally {
      setSubmitting(false);
    }
  };

  const openAddTaskModal = () => {
    setEditingTask(null);
    setTaskTitle('');
    setTaskDescription('');
    setTaskNote('');
    setTaskStatusId('');
    setTaskDeadline('');
    setTaskFormError('');
    setIsTaskModalOpen(true);
  };

  const openEditTaskModal = (task: DashboardTask) => {
    setEditingTask(task);
    setTaskTitle(task.title);
    setTaskDescription(task.description || '');
    setTaskNote(task.note || '');
    setTaskStatusId(task.status_id ? task.status_id.toString() : '');

    if (task.deadline) {
      const date = new Date(task.deadline);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      setTaskDeadline(`${year}-${month}-${day}`);
    } else {
      setTaskDeadline('');
    }

    setTaskFormError('');
    setIsTaskModalOpen(true);
  };

  const handleTaskSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setTaskFormError('');
    if (!taskTitle.trim()) {
      setTaskFormError(t('tasks.titleRequired'));
      return;
    }

    const payload = {
      title: taskTitle.trim(),
      description: taskDescription.trim(),
      note: taskNote.trim(),
      status_id: taskStatusId ? parseInt(taskStatusId) : null,
      deadline: taskStatusId !== '' ? taskDeadline : '',
    };

    setSubmitting(true);
    try {
      const response = await fetch('/api/tasks', {
        method: editingTask ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingTask ? { id: editingTask.id, ...payload } : payload),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(translateApiError(data.error, t, 'error.saveTask'));
      await fetchTasks();
      setIsTaskModalOpen(false);
    } catch (taskError: unknown) {
      setTaskFormError(taskError instanceof Error ? taskError.message : t('error.saveTask'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleTaskDelete = async (id: number) => {
    if (!confirm(t('tasks.deleteConfirm'))) return;
    setSubmitting(true);
    try {
      const response = await fetch(`/api/tasks?id=${id}`, { method: 'DELETE' });
      const data = await response.json();
      if (!data.success) throw new Error(translateApiError(data.error, t, 'error.deleteTask'));
      await fetchTasks();
    } catch (deleteError: unknown) {
      alert(deleteError instanceof Error ? deleteError.message : t('error.deleteTask'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatusFormError('');
    if (!statusName.trim()) {
      setStatusFormError(t('statuses.nameRequired'));
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/statuses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: statusName.trim(), level: statusLevel }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(translateApiError(data.error, t, 'error.createStatus'));
      setStatusName('');
      setStatusLevel('normal');
      await fetchStatuses();
    } catch (statusError: unknown) {
      setStatusFormError(statusError instanceof Error ? statusError.message : t('error.createStatus'));
    } finally {
      setSubmitting(false);
    }
  };

  const openEditStatusModal = (status: DashboardStatus) => {
    setEditingStatus(status);
    setEditStatusName(status.name);
    setEditStatusLevel(status.level);
    setEditStatusError('');
    setIsStatusEditModalOpen(true);
  };

  const handleStatusEditSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setEditStatusError('');
    if (!editingStatus) return;
    if (!editStatusName.trim()) {
      setEditStatusError(t('statuses.nameRequired'));
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/statuses', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: editingStatus.id, name: editStatusName.trim(), level: editStatusLevel }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(translateApiError(data.error, t, 'error.updateStatus'));
      await Promise.all([fetchStatuses(), fetchTasks()]);
      setIsStatusEditModalOpen(false);
    } catch (statusError: unknown) {
      setEditStatusError(statusError instanceof Error ? statusError.message : t('error.updateStatus'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusDelete = async (id: number) => {
    if (!confirm(t('statuses.deleteConfirm'))) return;
    setSubmitting(true);
    try {
      const response = await fetch(`/api/statuses?id=${id}`, { method: 'DELETE' });
      const data = await response.json();
      if (!data.success) throw new Error(translateApiError(data.error, t, 'error.deleteStatus'));
      await Promise.all([fetchStatuses(), fetchTasks()]);
    } catch (deleteError: unknown) {
      alert(deleteError instanceof Error ? deleteError.message : t('error.deleteStatus'));
    } finally {
      setSubmitting(false);
    }
  };

  const getDeadlineStyle = (deadlineString: string | null) => {
    if (!deadlineString) return '';
    const deadline = new Date(deadlineString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    deadline.setHours(0, 0, 0, 0);
    const daysUntilDeadline = Math.ceil((deadline.getTime() - today.getTime()) / 86_400_000);
    return daysUntilDeadline <= 1 ? styles.deadlineUrgent : '';
  };

  const activeTasks = tasks.filter((task) => task.status_level !== 'low');
  const completedTasks = tasks.filter((task) => task.status_level === 'low');
  const filteredTasks = tasks.filter((task) => {
    if (activeTab === 'tasks' && task.status_level === 'low') return false;
    if (statusFilter === 'all') return true;
    if (statusFilter === 'unassigned') return task.status_id === null;
    return task.status_id?.toString() === statusFilter;
  });
  const filteredNotes = notes.filter((note) => note.content.toLowerCase().includes(notesSearch.toLowerCase()));

  if (loading) {
    return (
      <div className={styles.loadingScreen}>
        <div className={styles.loadingCard} role="status">
          <div className={styles.loadingSpinner} />
          <span>{t('tasks.loading')}</span>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.dashboard}>
      <TopNavbar email={user?.email} onLogout={handleLogout} onOpenMenu={() => setMobileNavOpen(true)} disabled={submitting} />

      <div className={styles.main}>
        <Sidebar
          activeTab={activeTab}
          onChange={handleTabChange}
          open={mobileNavOpen}
          onClose={() => setMobileNavOpen(false)}
          counts={{ tasks: tasks.length, notes: notes.length }}
        />

        <main className={styles.contentArea}>
          {error && <div className={styles.errorAlert}><AlertTriangle size={18} /><span>{error}</span></div>}

          {(activeTab === 'tasks' || activeTab === 'all_tasks') && (
            <section className={`${styles.view} animate-fade-in`}>
              <PageHeader
                eyebrow={t('tasks.workspace')}
                title={activeTab === 'tasks' ? t('tasks.yourTasks') : t('tasks.allTasks')}
                description={activeTab === 'tasks' ? t('tasks.yourTasksDescription') : t('tasks.allTasksDescription')}
                actions={
                  <>
                    <label className={styles.filterControl}>
                      <Filter size={16} aria-hidden="true" />
                      <span className="sr-only">{t('tasks.filterByStatus')}</span>
                      <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label={t('tasks.filterByStatus')}>
                        <option value="all">{t('tasks.allStatuses')}</option>
                        <option value="unassigned">{t('tasks.noStatus')}</option>
                        {statuses
                          .filter((status) => activeTab !== 'tasks' || status.level !== 'low')
                          .map((status) => <option key={status.id} value={status.id}>{status.name}</option>)}
                      </select>
                    </label>
                    <button type="button" onClick={openAddTaskModal} className={styles.btnPrimary}>
                      <Plus size={18} /> {t('tasks.add')}
                    </button>
                  </>
                }
              />

              <div className={styles.overviewStrip} aria-label={t('tasks.summary')}>
                <SummaryCard label={t('tasks.active')} value={activeTasks.length} tone="accent" />
                <SummaryCard label={t('tasks.completed')} value={completedTasks.length} />
                <SummaryCard label={t('tasks.total')} value={tasks.length} />
              </div>

              {filteredTasks.length > 0 ? (
                <div className={styles.taskList}>
                  <div className={styles.listHeader}>
                    <strong>{activeTab === 'tasks' ? t('tasks.activeWork') : t('tasks.taskLibrary')}</strong>
                    <span>{filteredTasks.length} {filteredTasks.length === 1 ? t('tasks.task') : t('tasks.tasks')}</span>
                  </div>
                  {filteredTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onEdit={() => openEditTaskModal(task)}
                      onDelete={() => handleTaskDelete(task.id)}
                      deadlineClass={getDeadlineStyle(task.deadline)}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  type="tasks"
                  title={statusFilter !== 'all' ? t('tasks.noMatching') : activeTab === 'tasks' && tasks.length > 0 ? t('tasks.allCaughtUp') : t('tasks.noTasks')}
                  description={statusFilter !== 'all' ? t('tasks.tryAnotherFilter') : activeTab === 'tasks' && tasks.length > 0 ? t('tasks.queueClear') : t('tasks.createFirst')}
                  action={statusFilter === 'all' ? <button type="button" onClick={openAddTaskModal} className={styles.btnPrimary}><Plus size={17} /> {t('tasks.create')}</button> : undefined}
                />
              )}
            </section>
          )}

          {activeTab === 'statuses' && (
            <section className={`${styles.view} animate-fade-in`}>
              <PageHeader eyebrow={t('statuses.eyebrow')} title={t('statuses.title')} description={t('statuses.description')} />

              <div className={styles.statusManagementGrid}>
                <div className={styles.panel}>
                  <div className={styles.panelHeader}>
                    <div>
                       <h2>{t('statuses.yourWorkflow')}</h2>
                       <p>{statuses.length} {statuses.length === 1 ? t('statuses.customStatus') : t('statuses.customStatuses')}</p>
                    </div>
                  </div>
                  {statuses.length > 0 ? (
                    <div className={styles.statusList}>
                      {statuses.map((status) => (
                        <div className={styles.statusRow} key={status.id}>
                          <div className={styles.statusIdentity}>
                            <span className={`${styles.statusDot} ${styles[`statusDot_${status.level}`]}`} />
                           <div><strong>{status.name}</strong><span>{t(`priority.${status.level}`)} {t('statuses.priority')}</span></div>
                          </div>
                          <StatusBadge status={status} />
                           <ActionMenu onEdit={() => openEditStatusModal(status)} onDelete={() => handleStatusDelete(status.id)} editLabel={t('statuses.edit')} deleteLabel={t('statuses.delete')} />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState type="statuses" title={t('statuses.noStatuses')} description={t('statuses.emptyDescription')} />
                  )}
                </div>

                <aside className={styles.statusCard}>
                  <h2 className={styles.statusFormTitle}>{t('statuses.addTitle')}</h2>
                  <p className={styles.statusFormIntro}>{t('statuses.addDescription')}</p>
                  {statusFormError && <div className={styles.errorAlert}><AlertTriangle size={17} />{statusFormError}</div>}
                  <form onSubmit={handleStatusSubmit} className={styles.form}>
                    <div className={styles.formGroup}>
                      <label htmlFor="statusName" className={styles.label}>{t('statuses.name')}</label>
                      <input id="statusName" type="text" placeholder={t('statuses.namePlaceholder')} value={statusName} onChange={(event) => setStatusName(event.target.value)} required />
                    </div>
                    <div className={styles.formGroup}>
                      <label htmlFor="statusLevel" className={styles.label}>{t('statuses.level')}</label>
                      <select id="statusLevel" value={statusLevel} onChange={(event) => setStatusLevel(event.target.value as DashboardStatus['level'])}>
                        <option value="critical">{t('priority.critical')}</option>
                        <option value="high">{t('priority.high')}</option>
                        <option value="normal">{t('priority.normal')}</option>
                        <option value="low">{t('priority.low')}</option>
                      </select>
                      <span className={styles.helperText}>{t('statuses.lowHint')}</span>
                    </div>
                    <button type="submit" className={styles.btnPrimary} disabled={submitting}><Plus size={17} /> {t('statuses.create')}</button>
                  </form>
                </aside>
              </div>
            </section>
          )}

          {activeTab === 'notes' && (
            <section className={`${styles.view} animate-fade-in`}>
              <PageHeader
                eyebrow={t('notes.eyebrow')}
                title={t('notes.title')}
                description={t('notes.description')}
                actions={
                  <>
                    <label className={styles.searchControl}>
                      <Search size={16} aria-hidden="true" />
                      <span className="sr-only">{t('notes.search')}</span>
                      <input type="search" placeholder={t('notes.searchPlaceholder')} value={notesSearch} onChange={(event) => setNotesSearch(event.target.value)} />
                    </label>
                    <button type="button" onClick={openAddNoteModal} className={styles.btnPrimary}><Plus size={18} /> {t('notes.add')}</button>
                  </>
                }
              />

              {filteredNotes.length > 0 ? (
                <div className={styles.notesGrid}>
                  {filteredNotes.map((note) => (
                    <article className={styles.noteCard} key={note.id}>
                      <div className={styles.noteCardTop}>
                        <span className={styles.noteIcon}><FileText size={18} /></span>
                         <ActionMenu onEdit={() => openEditNoteModal(note)} onDelete={() => handleDeleteNote(note.id)} editLabel={t('notes.edit')} deleteLabel={t('notes.delete')} />
                       </div>
                       <button type="button" className={styles.noteContentButton} onClick={() => openViewNoteModal(note)} aria-label={t('notes.open')}>
                         <div className={styles.noteContentArea} dangerouslySetInnerHTML={{ __html: note.content || t('common.noContent') }} />
                      </button>
                      <div className={styles.noteCardFooter}>
                         <CalendarClock size={14} /> {t('notes.updated')} {formatDate(note.updated_at, locale)}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <EmptyState
                  type="notes"
                   title={notesSearch ? t('notes.noMatching') : t('notes.noNotes')}
                   description={notesSearch ? t('notes.tryDifferentSearch') : t('notes.createFirst')}
                   action={!notesSearch ? <button type="button" onClick={openAddNoteModal} className={styles.btnPrimary}><Plus size={17} /> {t('notes.create')}</button> : undefined}
                />
              )}
            </section>
          )}
        </main>
      </div>

      {isTaskModalOpen && (
        <ModalShell
          title={editingTask ? t('tasks.editTitle') : t('tasks.createTitle')}
          description={editingTask ? t('tasks.editDescription') : t('tasks.createDescription')}
          onClose={() => setIsTaskModalOpen(false)}
        >
          {taskFormError && <div className={styles.errorAlert}><AlertTriangle size={17} />{taskFormError}</div>}
          <form onSubmit={handleTaskSubmit} className={styles.form}>
            <div className={styles.formGroup}>
              <label htmlFor="taskTitle" className={styles.label}>{t('tasks.title')}</label>
              <input id="taskTitle" type="text" placeholder={t('tasks.titlePlaceholder')} value={taskTitle} onChange={(event) => setTaskTitle(event.target.value)} required autoFocus />
            </div>
            <div className={styles.formGroup}>
              <label htmlFor="taskDescription" className={styles.label}>{t('tasks.description')} <span className={styles.helperText}>{t('common.optional')}</span></label>
              <textarea id="taskDescription" placeholder={t('tasks.descriptionPlaceholder')} value={taskDescription} onChange={(event) => setTaskDescription(event.target.value)} rows={3} />
            </div>
            <div className={styles.formGroup}>
              <label htmlFor="taskNote" className={styles.label}>{t('tasks.note')} <span className={styles.helperText}>{t('common.optional')}</span></label>
              <textarea id="taskNote" placeholder={t('tasks.notePlaceholder')} value={taskNote} onChange={(event) => setTaskNote(event.target.value)} rows={2} />
            </div>
            <div className={styles.formGrid}>
              <div className={styles.formGroup}>
                <label htmlFor="taskStatus" className={styles.label}>{t('tasks.status')}</label>
                <select id="taskStatus" value={taskStatusId} onChange={(event) => setTaskStatusId(event.target.value)}>
                  <option value="">{t('common.noStatus')}</option>
                  {statuses.map((status) => <option key={status.id} value={status.id}>{status.name} ({t(`priority.${status.level}`)})</option>)}
                </select>
              </div>
              {taskStatusId !== '' && (
                <div className={`${styles.formGroup} animate-fade-in`}>
                  <label htmlFor="taskDeadline" className={styles.label}>{t('tasks.deadline')} <span className={styles.helperText}>{t('common.optional')}</span></label>
                  <input id="taskDeadline" type="date" value={taskDeadline} onChange={(event) => setTaskDeadline(event.target.value)} />
                </div>
              )}
            </div>
            <span className={styles.helperText}>{t('tasks.statusDeadlineHint')}</span>
            <div className={styles.modalActions}>
              <button type="button" onClick={() => setIsTaskModalOpen(false)} className={styles.btnSecondary}>{t('common.cancel')}</button>
              <button type="submit" className={styles.btnPrimary} disabled={submitting}>{editingTask ? t('common.saveChanges') : t('tasks.create')}</button>
            </div>
          </form>
        </ModalShell>
      )}

      {isStatusEditModalOpen && editingStatus && (
        <ModalShell title={t('statuses.editTitle')} description={t('statuses.editDescription')} onClose={() => setIsStatusEditModalOpen(false)}>
          {editStatusError && <div className={styles.errorAlert}><AlertTriangle size={17} />{editStatusError}</div>}
          <form onSubmit={handleStatusEditSubmit} className={styles.form}>
            <div className={styles.formGroup}>
              <label htmlFor="editStatusName" className={styles.label}>{t('statuses.name')}</label>
              <input id="editStatusName" type="text" value={editStatusName} onChange={(event) => setEditStatusName(event.target.value)} required autoFocus />
            </div>
            <div className={styles.formGroup}>
              <label htmlFor="editStatusLevel" className={styles.label}>{t('statuses.level')}</label>
              <select id="editStatusLevel" value={editStatusLevel} onChange={(event) => setEditStatusLevel(event.target.value as DashboardStatus['level'])}>
                <option value="critical">{t('priority.critical')}</option>
                <option value="high">{t('priority.high')}</option>
                <option value="normal">{t('priority.normal')}</option>
                <option value="low">{t('priority.low')}</option>
              </select>
            </div>
            <div className={styles.modalActions}>
              <button type="button" onClick={() => setIsStatusEditModalOpen(false)} className={styles.btnSecondary}>{t('common.cancel')}</button>
              <button type="submit" className={styles.btnPrimary} disabled={submitting}>{t('common.saveChanges')}</button>
            </div>
          </form>
        </ModalShell>
      )}

      {isNoteModalOpen && (
        <ModalShell
          title={editingNote ? t('notes.editTitle') : t('notes.createTitle')}
          description={t('notes.descriptionModal')}
          onClose={() => setIsNoteModalOpen(false)}
          wide
        >
          <form onSubmit={(event) => { event.preventDefault(); handleSaveNote(); }} className={styles.form}>
            <div className={styles.formGroup}>
              <label className={styles.label}>{t('notes.content')}</label>
              <div className={styles.editorToolbar} role="toolbar" aria-label={t('notes.formatting')}>
                <button type="button" onClick={() => handleFormat('bold')} className={styles.toolbarBtn} aria-label={t('notes.bold')} title={t('notes.bold')}><Bold size={16} /></button>
                <button type="button" onClick={() => handleFormat('italic')} className={styles.toolbarBtn} aria-label={t('notes.italic')} title={t('notes.italic')}><Italic size={16} /></button>
                <button type="button" onClick={() => handleFormat('underline')} className={styles.toolbarBtn} aria-label={t('notes.underline')} title={t('notes.underline')}><Underline size={16} /></button>
                <span className={styles.toolbarSeparator} />
                <button type="button" onClick={() => handleFormat('insertUnorderedList')} className={styles.toolbarBtn} aria-label={t('notes.bulletList')} title={t('notes.bulletList')}><List size={16} /></button>
                <button type="button" onClick={() => handleFormat('insertOrderedList')} className={styles.toolbarBtn} aria-label={t('notes.numberedList')} title={t('notes.numberedList')}><ListOrdered size={16} /></button>
                <span className={styles.toolbarSeparator} />
                <button type="button" onClick={() => handleFormat('formatBlock', '<blockquote>')} className={styles.toolbarBtn} aria-label={t('notes.quote')} title={t('notes.quote')}><Quote size={16} /></button>
                <select onChange={(event) => handleFormat('formatBlock', event.target.value)} className={styles.toolbarSelect} defaultValue="<p>" aria-label={t('notes.textStyle')}>
                  <option value="<p>">{t('notes.normalText')}</option>
                  <option value="<h1>">{t('notes.heading1')}</option>
                  <option value="<h2>">{t('notes.heading2')}</option>
                </select>
                <span className={styles.toolbarSeparator} />
                <label className={styles.toolbarColorGroup} title={t('notes.textColor')}>
                  <Palette size={16} />
                  <input type="color" onChange={(event) => handleFormat('foreColor', event.target.value)} className={styles.toolbarColorInput} aria-label={t('notes.textColor')} />
                </label>
              </div>
              <div
                ref={editorRef}
                contentEditable
                className={styles.editorArea}
                onInput={(event) => setNoteContent(event.currentTarget.innerHTML)}
                data-placeholder={t('notes.startWriting')}
                role="textbox"
                aria-multiline="true"
              />
            </div>
            <div className={styles.modalActions}>
              <button type="button" onClick={() => setIsNoteModalOpen(false)} className={styles.btnSecondary}>{t('common.cancel')}</button>
              <button type="submit" className={styles.btnPrimary} disabled={submitting}>{editingNote ? t('common.saveChanges') : t('notes.create')}</button>
            </div>
          </form>
        </ModalShell>
      )}

      {isNoteViewModalOpen && viewingNote && (
        <ModalShell title={t('notes.note')} description={`${t('notes.updated')} ${formatDate(viewingNote.updated_at, locale)}`} onClose={() => setIsNoteViewModalOpen(false)} wide>
          <div className={styles.noteViewer} dangerouslySetInnerHTML={{ __html: viewingNote.content || t('common.noContent') }} />
          <div className={styles.modalActions}>
            <button type="button" onClick={() => setIsNoteViewModalOpen(false)} className={styles.btnSecondary}>{t('common.close')}</button>
            <button type="button" onClick={() => { setIsNoteViewModalOpen(false); openEditNoteModal(viewingNote); }} className={styles.btnPrimary}>{t('notes.editNote')}</button>
          </div>
        </ModalShell>
      )}

      {submitting && (
        <div className="loading-overlay" role="status" aria-live="polite">
          <div className="spinner" />
          <div className="loading-text">{t('tasks.saving')}</div>
        </div>
      )}
    </div>
  );
}
