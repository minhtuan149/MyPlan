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

interface Note {
  id: number;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export default function Dashboard() {
  const router = useRouter();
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
        setError('Failed to load dashboard data. Please refresh and try again.');
      } finally {
        setLoading(false);
      }
    };

    initDashboard();
  }, [router]);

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
      if (!response.ok || !data.success) throw new Error(data.error || 'Failed to save note.');
      await fetchNotes();
      setIsNoteModalOpen(false);
    } catch (saveError: unknown) {
      alert(saveError instanceof Error ? saveError.message : 'Error saving note.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteNote = async (id: number) => {
    if (!confirm('Are you sure you want to delete this note?')) return;
    setSubmitting(true);
    try {
      const response = await fetch(`/api/notes?id=${id}`, { method: 'DELETE' });
      const data = await response.json();
      if (!data.success) throw new Error(data.error || 'Failed to delete note.');
      await fetchNotes();
    } catch (deleteError: unknown) {
      alert(deleteError instanceof Error ? deleteError.message : 'Error deleting note.');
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
      setTaskFormError('Task title is required.');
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
      if (!response.ok || !data.success) throw new Error(data.error || 'Failed to save task.');
      await fetchTasks();
      setIsTaskModalOpen(false);
    } catch (taskError: unknown) {
      setTaskFormError(taskError instanceof Error ? taskError.message : 'Error saving task.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTaskDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    setSubmitting(true);
    try {
      const response = await fetch(`/api/tasks?id=${id}`, { method: 'DELETE' });
      const data = await response.json();
      if (!data.success) throw new Error(data.error || 'Failed to delete task.');
      await fetchTasks();
    } catch (deleteError: unknown) {
      alert(deleteError instanceof Error ? deleteError.message : 'Error deleting task.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatusFormError('');
    if (!statusName.trim()) {
      setStatusFormError('Status name is required.');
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
      if (!response.ok || !data.success) throw new Error(data.error || 'Failed to create status.');
      setStatusName('');
      setStatusLevel('normal');
      await fetchStatuses();
    } catch (statusError: unknown) {
      setStatusFormError(statusError instanceof Error ? statusError.message : 'Error creating status.');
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
      setEditStatusError('Status name is required.');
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
      if (!response.ok || !data.success) throw new Error(data.error || 'Failed to update status.');
      await Promise.all([fetchStatuses(), fetchTasks()]);
      setIsStatusEditModalOpen(false);
    } catch (statusError: unknown) {
      setEditStatusError(statusError instanceof Error ? statusError.message : 'Error updating status.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusDelete = async (id: number) => {
    if (!confirm('Warning: Deleting this status will set all tasks with this status to "No Status". Continue?')) return;
    setSubmitting(true);
    try {
      const response = await fetch(`/api/statuses?id=${id}`, { method: 'DELETE' });
      const data = await response.json();
      if (!data.success) throw new Error(data.error || 'Failed to delete status.');
      await Promise.all([fetchStatuses(), fetchTasks()]);
    } catch (deleteError: unknown) {
      alert(deleteError instanceof Error ? deleteError.message : 'Error deleting status.');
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
          <span>Loading your workspace…</span>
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
                eyebrow="My workspace"
                title={activeTab === 'tasks' ? 'Your Tasks' : 'All Tasks'}
                description={activeTab === 'tasks' ? 'Focus on what is active and keep your day moving.' : 'Review every task, including completed work.'}
                actions={
                  <>
                    <label className={styles.filterControl}>
                      <Filter size={16} aria-hidden="true" />
                      <span className="sr-only">Filter by status</span>
                      <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter tasks by status">
                        <option value="all">All Statuses</option>
                        <option value="unassigned">No Status</option>
                        {statuses
                          .filter((status) => activeTab !== 'tasks' || status.level !== 'low')
                          .map((status) => <option key={status.id} value={status.id}>{status.name}</option>)}
                      </select>
                    </label>
                    <button type="button" onClick={openAddTaskModal} className={styles.btnPrimary}>
                      <Plus size={18} /> Add Task
                    </button>
                  </>
                }
              />

              <div className={styles.overviewStrip} aria-label="Task summary">
                <SummaryCard label="Active" value={activeTasks.length} tone="accent" />
                <SummaryCard label="Completed" value={completedTasks.length} />
                <SummaryCard label="Total tasks" value={tasks.length} />
              </div>

              {filteredTasks.length > 0 ? (
                <div className={styles.taskList}>
                  <div className={styles.listHeader}>
                    <strong>{activeTab === 'tasks' ? 'Active work' : 'Task library'}</strong>
                    <span>{filteredTasks.length} {filteredTasks.length === 1 ? 'task' : 'tasks'}</span>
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
                  title={statusFilter !== 'all' ? 'No matching tasks' : activeTab === 'tasks' && tasks.length > 0 ? 'You are all caught up' : 'No tasks yet'}
                  description={statusFilter !== 'all' ? 'Try another status filter to find what you are looking for.' : activeTab === 'tasks' && tasks.length > 0 ? 'Your active queue is clear. Completed tasks are available in All Tasks.' : 'Create your first task and start planning your day.'}
                  action={statusFilter === 'all' ? <button type="button" onClick={openAddTaskModal} className={styles.btnPrimary}><Plus size={17} /> Create Task</button> : undefined}
                />
              )}
            </section>
          )}

          {activeTab === 'statuses' && (
            <section className={`${styles.view} animate-fade-in`}>
              <PageHeader eyebrow="Workflow settings" title="Manage Statuses" description="Shape the workflow labels used across your tasks." />

              <div className={styles.statusManagementGrid}>
                <div className={styles.panel}>
                  <div className={styles.panelHeader}>
                    <div>
                      <h2>Your workflow</h2>
                      <p>{statuses.length} custom {statuses.length === 1 ? 'status' : 'statuses'}</p>
                    </div>
                  </div>
                  {statuses.length > 0 ? (
                    <div className={styles.statusList}>
                      {statuses.map((status) => (
                        <div className={styles.statusRow} key={status.id}>
                          <div className={styles.statusIdentity}>
                            <span className={`${styles.statusDot} ${styles[`statusDot_${status.level}`]}`} />
                            <div><strong>{status.name}</strong><span>{status.level} priority</span></div>
                          </div>
                          <StatusBadge status={status} />
                          <ActionMenu onEdit={() => openEditStatusModal(status)} onDelete={() => handleStatusDelete(status.id)} editLabel="Edit status" deleteLabel="Delete status" />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState type="statuses" title="No statuses yet" description="Create a status to organize tasks into a workflow." />
                  )}
                </div>

                <aside className={styles.statusCard}>
                  <h2 className={styles.statusFormTitle}>Add a new status</h2>
                  <p className={styles.statusFormIntro}>Create a label and set its urgency level. Your tasks can use it immediately.</p>
                  {statusFormError && <div className={styles.errorAlert}><AlertTriangle size={17} />{statusFormError}</div>}
                  <form onSubmit={handleStatusSubmit} className={styles.form}>
                    <div className={styles.formGroup}>
                      <label htmlFor="statusName" className={styles.label}>Status name</label>
                      <input id="statusName" type="text" placeholder="e.g. In review" value={statusName} onChange={(event) => setStatusName(event.target.value)} required />
                    </div>
                    <div className={styles.formGroup}>
                      <label htmlFor="statusLevel" className={styles.label}>Priority level</label>
                      <select id="statusLevel" value={statusLevel} onChange={(event) => setStatusLevel(event.target.value as DashboardStatus['level'])}>
                        <option value="critical">Critical</option>
                        <option value="high">High</option>
                        <option value="normal">Normal</option>
                        <option value="low">Low</option>
                      </select>
                      <span className={styles.helperText}>Low-priority statuses are treated as completed in the Tasks view.</span>
                    </div>
                    <button type="submit" className={styles.btnPrimary} disabled={submitting}><Plus size={17} /> Create Status</button>
                  </form>
                </aside>
              </div>
            </section>
          )}

          {activeTab === 'notes' && (
            <section className={`${styles.view} animate-fade-in`}>
              <PageHeader
                eyebrow="Knowledge space"
                title="Your Notes"
                description="Capture context, ideas and details beside your work."
                actions={
                  <>
                    <label className={styles.searchControl}>
                      <Search size={16} aria-hidden="true" />
                      <span className="sr-only">Search notes</span>
                      <input type="search" placeholder="Search notes…" value={notesSearch} onChange={(event) => setNotesSearch(event.target.value)} />
                    </label>
                    <button type="button" onClick={openAddNoteModal} className={styles.btnPrimary}><Plus size={18} /> Add Note</button>
                  </>
                }
              />

              {filteredNotes.length > 0 ? (
                <div className={styles.notesGrid}>
                  {filteredNotes.map((note) => (
                    <article className={styles.noteCard} key={note.id}>
                      <div className={styles.noteCardTop}>
                        <span className={styles.noteIcon}><FileText size={18} /></span>
                        <ActionMenu onEdit={() => openEditNoteModal(note)} onDelete={() => handleDeleteNote(note.id)} editLabel="Edit note" deleteLabel="Delete note" />
                      </div>
                      <button type="button" className={styles.noteContentButton} onClick={() => openViewNoteModal(note)} aria-label="Open note">
                        <div className={styles.noteContentArea} dangerouslySetInnerHTML={{ __html: note.content || 'No content yet' }} />
                      </button>
                      <div className={styles.noteCardFooter}>
                        <CalendarClock size={14} /> Updated {new Date(note.updated_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <EmptyState
                  type="notes"
                  title={notesSearch ? 'No matching notes' : 'No notes yet'}
                  description={notesSearch ? 'Try a different search term.' : 'Create your first note to capture an idea or important context.'}
                  action={!notesSearch ? <button type="button" onClick={openAddNoteModal} className={styles.btnPrimary}><Plus size={17} /> Create Note</button> : undefined}
                />
              )}
            </section>
          )}
        </main>
      </div>

      {isTaskModalOpen && (
        <ModalShell
          title={editingTask ? 'Edit task' : 'Create a new task'}
          description={editingTask ? 'Update the task details and keep your plan current.' : 'Add the details that will help you move this work forward.'}
          onClose={() => setIsTaskModalOpen(false)}
        >
          {taskFormError && <div className={styles.errorAlert}><AlertTriangle size={17} />{taskFormError}</div>}
          <form onSubmit={handleTaskSubmit} className={styles.form}>
            <div className={styles.formGroup}>
              <label htmlFor="taskTitle" className={styles.label}>Task title</label>
              <input id="taskTitle" type="text" placeholder="What needs to be done?" value={taskTitle} onChange={(event) => setTaskTitle(event.target.value)} required autoFocus />
            </div>
            <div className={styles.formGroup}>
              <label htmlFor="taskDescription" className={styles.label}>Description <span className={styles.helperText}>(optional)</span></label>
              <textarea id="taskDescription" placeholder="Add useful context or a short outcome…" value={taskDescription} onChange={(event) => setTaskDescription(event.target.value)} rows={3} />
            </div>
            <div className={styles.formGroup}>
              <label htmlFor="taskNote" className={styles.label}>Task note <span className={styles.helperText}>(optional)</span></label>
              <textarea id="taskNote" placeholder="Add a quick note…" value={taskNote} onChange={(event) => setTaskNote(event.target.value)} rows={2} />
            </div>
            <div className={styles.formGrid}>
              <div className={styles.formGroup}>
                <label htmlFor="taskStatus" className={styles.label}>Status</label>
                <select id="taskStatus" value={taskStatusId} onChange={(event) => setTaskStatusId(event.target.value)}>
                  <option value="">No Status</option>
                  {statuses.map((status) => <option key={status.id} value={status.id}>{status.name} ({status.level})</option>)}
                </select>
              </div>
              {taskStatusId !== '' && (
                <div className={`${styles.formGroup} animate-fade-in`}>
                  <label htmlFor="taskDeadline" className={styles.label}>Deadline <span className={styles.helperText}>(optional)</span></label>
                  <input id="taskDeadline" type="date" value={taskDeadline} onChange={(event) => setTaskDeadline(event.target.value)} />
                </div>
              )}
            </div>
            <span className={styles.helperText}>Assigning a status unlocks the optional deadline.</span>
            <div className={styles.modalActions}>
              <button type="button" onClick={() => setIsTaskModalOpen(false)} className={styles.btnSecondary}>Cancel</button>
              <button type="submit" className={styles.btnPrimary} disabled={submitting}>{editingTask ? 'Save Changes' : 'Create Task'}</button>
            </div>
          </form>
        </ModalShell>
      )}

      {isStatusEditModalOpen && editingStatus && (
        <ModalShell title="Edit status" description="Update this workflow label without changing the tasks assigned to it." onClose={() => setIsStatusEditModalOpen(false)}>
          {editStatusError && <div className={styles.errorAlert}><AlertTriangle size={17} />{editStatusError}</div>}
          <form onSubmit={handleStatusEditSubmit} className={styles.form}>
            <div className={styles.formGroup}>
              <label htmlFor="editStatusName" className={styles.label}>Status name</label>
              <input id="editStatusName" type="text" value={editStatusName} onChange={(event) => setEditStatusName(event.target.value)} required autoFocus />
            </div>
            <div className={styles.formGroup}>
              <label htmlFor="editStatusLevel" className={styles.label}>Priority level</label>
              <select id="editStatusLevel" value={editStatusLevel} onChange={(event) => setEditStatusLevel(event.target.value as DashboardStatus['level'])}>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="normal">Normal</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div className={styles.modalActions}>
              <button type="button" onClick={() => setIsStatusEditModalOpen(false)} className={styles.btnSecondary}>Cancel</button>
              <button type="submit" className={styles.btnPrimary} disabled={submitting}>Save Changes</button>
            </div>
          </form>
        </ModalShell>
      )}

      {isNoteModalOpen && (
        <ModalShell
          title={editingNote ? 'Edit note' : 'Create a note'}
          description="Use simple formatting to keep important context easy to scan."
          onClose={() => setIsNoteModalOpen(false)}
          wide
        >
          <form onSubmit={(event) => { event.preventDefault(); handleSaveNote(); }} className={styles.form}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Content</label>
              <div className={styles.editorToolbar} role="toolbar" aria-label="Note formatting">
                <button type="button" onClick={() => handleFormat('bold')} className={styles.toolbarBtn} aria-label="Bold" title="Bold"><Bold size={16} /></button>
                <button type="button" onClick={() => handleFormat('italic')} className={styles.toolbarBtn} aria-label="Italic" title="Italic"><Italic size={16} /></button>
                <button type="button" onClick={() => handleFormat('underline')} className={styles.toolbarBtn} aria-label="Underline" title="Underline"><Underline size={16} /></button>
                <span className={styles.toolbarSeparator} />
                <button type="button" onClick={() => handleFormat('insertUnorderedList')} className={styles.toolbarBtn} aria-label="Bullet list" title="Bullet list"><List size={16} /></button>
                <button type="button" onClick={() => handleFormat('insertOrderedList')} className={styles.toolbarBtn} aria-label="Numbered list" title="Numbered list"><ListOrdered size={16} /></button>
                <span className={styles.toolbarSeparator} />
                <button type="button" onClick={() => handleFormat('formatBlock', '<blockquote>')} className={styles.toolbarBtn} aria-label="Quote" title="Quote"><Quote size={16} /></button>
                <select onChange={(event) => handleFormat('formatBlock', event.target.value)} className={styles.toolbarSelect} defaultValue="<p>" aria-label="Text style">
                  <option value="<p>">Normal text</option>
                  <option value="<h1>">Heading 1</option>
                  <option value="<h2>">Heading 2</option>
                </select>
                <span className={styles.toolbarSeparator} />
                <label className={styles.toolbarColorGroup} title="Text color">
                  <Palette size={16} />
                  <input type="color" onChange={(event) => handleFormat('foreColor', event.target.value)} className={styles.toolbarColorInput} aria-label="Text color" />
                </label>
              </div>
              <div
                ref={editorRef}
                contentEditable
                className={styles.editorArea}
                onInput={(event) => setNoteContent(event.currentTarget.innerHTML)}
                data-placeholder="Start writing your note…"
                role="textbox"
                aria-multiline="true"
              />
            </div>
            <div className={styles.modalActions}>
              <button type="button" onClick={() => setIsNoteModalOpen(false)} className={styles.btnSecondary}>Cancel</button>
              <button type="submit" className={styles.btnPrimary} disabled={submitting}>{editingNote ? 'Save Changes' : 'Create Note'}</button>
            </div>
          </form>
        </ModalShell>
      )}

      {isNoteViewModalOpen && viewingNote && (
        <ModalShell title="Note" description={`Updated ${new Date(viewingNote.updated_at).toLocaleDateString()}`} onClose={() => setIsNoteViewModalOpen(false)} wide>
          <div className={styles.noteViewer} dangerouslySetInnerHTML={{ __html: viewingNote.content || 'No content' }} />
          <div className={styles.modalActions}>
            <button type="button" onClick={() => setIsNoteViewModalOpen(false)} className={styles.btnSecondary}>Close</button>
            <button type="button" onClick={() => { setIsNoteViewModalOpen(false); openEditNoteModal(viewingNote); }} className={styles.btnPrimary}>Edit Note</button>
          </div>
        </ModalShell>
      )}

      {submitting && (
        <div className="loading-overlay" role="status" aria-live="polite">
          <div className="spinner" />
          <div className="loading-text">Saving your changes…</div>
        </div>
      )}
    </div>
  );
}
