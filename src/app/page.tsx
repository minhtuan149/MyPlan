'use strict';
'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  LogOut, 
  Plus, 
  Edit, 
  Trash2, 
  Calendar, 
  ListTodo, 
  Settings, 
  X,
  AlertTriangle,
  FolderKanban,
  CheckCircle,
  Filter
} from 'lucide-react';
import styles from './dashboard.module.css';

// TypeScript Interfaces
interface Status {
  id: number;
  name: string;
  level: 'critical' | 'high' | 'normal' | 'low';
}

interface Task {
  id: number;
  title: string;
  description: string | null;
  note: string | null;
  status_id: number | null;
  status_name: string | null;
  status_level: 'critical' | 'high' | 'normal' | 'low' | null;
  deadline: string | null;
  created_at: string;
}

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<{ id: number; email: string } | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [activeTab, setActiveTab] = useState<'tasks' | 'statuses'>('tasks');
  
  // Loading and Error States
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Task Filter
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Task Form Modal States
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [taskNote, setTaskNote] = useState('');
  const [taskStatusId, setTaskStatusId] = useState<string>('');
  const [taskDeadline, setTaskDeadline] = useState('');
  const [taskFormError, setTaskFormError] = useState('');

  // Status Form States (Sidebar status creation)
  const [statusName, setStatusName] = useState('');
  const [statusLevel, setStatusLevel] = useState<'critical' | 'high' | 'normal' | 'low'>('normal');
  const [statusFormError, setStatusFormError] = useState('');

  // Status Editing Modal States
  const [isStatusEditModalOpen, setIsStatusEditModalOpen] = useState(false);
  const [editingStatus, setEditingStatus] = useState<Status | null>(null);
  const [editStatusName, setEditStatusName] = useState('');
  const [editStatusLevel, setEditStatusLevel] = useState<'critical' | 'high' | 'normal' | 'low'>('normal');
  const [editStatusError, setEditStatusError] = useState('');

  // Fetch initial data
  useEffect(() => {
    const initDashboard = async () => {
      try {
        // 1. Fetch user authentication info
        const meRes = await fetch('/api/auth/me');
        if (!meRes.ok) {
          router.push('/login');
          return;
        }
        const meData = await meRes.json();
        setUser(meData.user);

        // 2. Fetch Tasks and Statuses
        await Promise.all([fetchTasks(), fetchStatuses()]);
      } catch (err) {
        console.error(err);
        setError('Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };

    initDashboard();
  }, [router]);

  const fetchTasks = async () => {
    const res = await fetch('/api/tasks');
    const data = await res.json();
    if (data.success) {
      setTasks(data.tasks);
    }
  };

  const fetchStatuses = async () => {
    const res = await fetch('/api/statuses');
    const data = await res.json();
    if (data.success) {
      setStatuses(data.statuses);
    }
  };

  // Handle Logout
  const handleLogout = async () => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (res.ok) {
        router.push('/login');
        router.refresh();
      }
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  // --- TASK CRUD HANDLERS ---
  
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

  const openEditTaskModal = (task: Task) => {
    setEditingTask(task);
    setTaskTitle(task.title);
    setTaskDescription(task.description || '');
    setTaskNote(task.note || '');
    setTaskStatusId(task.status_id ? task.status_id.toString() : '');
    
    // Format deadline date for HTML input: YYYY-MM-DD
    if (task.deadline) {
      const date = new Date(task.deadline);
      const yyyy = date.getFullYear();
      const mm = String(date.getMonth() + 1).padStart(2, '0');
      const dd = String(date.getDate()).padStart(2, '0');
      setTaskDeadline(`${yyyy}-${mm}-${dd}`);
    } else {
      setTaskDeadline('');
    }
    
    setTaskFormError('');
    setIsTaskModalOpen(true);
  };

  const handleTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTaskFormError('');

    if (!taskTitle.trim()) {
      setTaskFormError('Task title is required.');
      return;
    }

    // Business Logic Validation: deadline is only input table when status is selected
    // Note: If no status is selected, deadline should be empty/null
    const isStatusSelected = taskStatusId !== '';
    const finalDeadline = isStatusSelected ? taskDeadline : '';

    const payload = {
      title: taskTitle.trim(),
      description: taskDescription.trim(),
      note: taskNote.trim(),
      status_id: taskStatusId ? parseInt(taskStatusId) : null,
      deadline: finalDeadline,
    };

    setSubmitting(true);
    try {
      const url = '/api/tasks';
      const method = editingTask ? 'PUT' : 'POST';
      const body = editingTask ? { id: editingTask.id, ...payload } : payload;

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save task.');
      }

      await fetchTasks();
      setIsTaskModalOpen(false);
    } catch (err: any) {
      setTaskFormError(err.message || 'Error saving task.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTaskDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/tasks?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        await fetchTasks();
      } else {
        alert(data.error || 'Failed to delete task.');
      }
    } catch (err) {
      console.error(err);
      alert('Error deleting task.');
    } finally {
      setSubmitting(false);
    }
  };

  // --- STATUS CRUD HANDLERS ---

  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusFormError('');

    if (!statusName.trim()) {
      setStatusFormError('Status name is required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/statuses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: statusName.trim(), level: statusLevel }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to create status.');
      }

      setStatusName('');
      setStatusLevel('normal');
      await fetchStatuses();
    } catch (err: any) {
      setStatusFormError(err.message || 'Error creating status.');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditStatusModal = (status: Status) => {
    setEditingStatus(status);
    setEditStatusName(status.name);
    setEditStatusLevel(status.level);
    setEditStatusError('');
    setIsStatusEditModalOpen(true);
  };

  const handleStatusEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditStatusError('');

    if (!editingStatus) return;
    if (!editStatusName.trim()) {
      setEditStatusError('Status name is required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/statuses', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingStatus.id,
          name: editStatusName.trim(),
          level: editStatusLevel,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update status.');
      }

      await fetchStatuses();
      await fetchTasks(); // Refresh tasks as status properties might have changed
      setIsStatusEditModalOpen(false);
    } catch (err: any) {
      setEditStatusError(err.message || 'Error updating status.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusDelete = async (id: number) => {
    if (!confirm('Warning: Deleting this status will set all tasks with this status to "No Status". Continue?')) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/statuses?id=${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        await fetchStatuses();
        await fetchTasks(); // Refresh tasks as they might have updated status_ids to null
      } else {
        alert(data.error || 'Failed to delete status.');
      }
    } catch (err) {
      console.error(err);
      alert('Error deleting status.');
    } finally {
      setSubmitting(false);
    }
  };

  // Helper: check if deadline is today or past due
  const getDeadlineStyle = (deadlineStr: string | null) => {
    if (!deadlineStr) return '';
    const deadline = new Date(deadlineStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    deadline.setHours(0, 0, 0, 0);

    if (deadline < today) {
      return styles.deadlineUrgent; // overdue
    }
    // Check if due today or tomorrow
    const diffTime = deadline.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays <= 1) {
      return styles.deadlineUrgent; // due soon
    }
    return '';
  };

  // Filter Tasks
  const filteredTasks = tasks.filter(task => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'unassigned') return task.status_id === null;
    return task.status_id?.toString() === statusFilter;
  });

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', flexDirection: 'column', gap: '16px' }}>
        <div style={{ width: '40px', height: '40px', border: '3px solid rgba(255, 255, 255, 0.1)', borderTopColor: '#7c3aed', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
        <span style={{ color: 'var(--text-secondary)' }}>Loading your workspace...</span>
        <style jsx global>{`
          @keyframes spin { to { transform: rotate(360deg); } }
        `}</style>
      </div>
    );
  }

  return (
    <div className={styles.dashboard}>
      {/* Header bar */}
      <header className={styles.header}>
        <div className={styles.logo}>
          <span className="text-gradient">MyPlan</span>
        </div>
        {user && (
          <div className={styles.userInfo}>
            <span className={styles.username}>Welcome, <strong>{user.email.split('@')[0]}</strong> ({user.email})</span>
            <button onClick={handleLogout} className={styles.logoutBtn}>
              <LogOut size={16} /> Logout
            </button>
          </div>
        )}
      </header>

      {/* Main Grid */}
      <div className={styles.main}>
        {/* Navigation Sidebar */}
        <aside className={`${styles.sidebar} glass-panel`}>
          <button 
            onClick={() => setActiveTab('tasks')}
            className={`${styles.navItem} ${activeTab === 'tasks' ? styles.navItemActive : ''}`}
          >
            <ListTodo size={18} />
            <span>Tasks</span>
          </button>
          <button 
            onClick={() => setActiveTab('statuses')}
            className={`${styles.navItem} ${activeTab === 'statuses' ? styles.navItemActive : ''}`}
          >
            <Settings size={18} />
            <span>Manage Statuses</span>
          </button>
        </aside>

        {/* Dynamic content dashboard tab */}
        <main className={styles.contentArea}>
          {error && (
            <div className={styles.errorAlert} style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', color: '#fc8181', padding: '16px', borderRadius: '12px', display: 'flex', gap: '12px' }}>
              <AlertTriangle />
              <span>{error}</span>
            </div>
          )}

          {/* TAB 1: TASKS LIST */}
          {activeTab === 'tasks' && (
            <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className={styles.sectionHeader}>
                <h2 className={styles.title}>Your Tasks</h2>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  {/* Status Filter */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '8px', padding: '2px 8px 2px 12px' }}>
                    <Filter size={14} style={{ color: 'var(--text-secondary)' }} />
                    <select 
                      value={statusFilter} 
                      onChange={(e) => setStatusFilter(e.target.value)}
                      style={{ background: 'transparent', border: 'none', padding: '6px 24px 6px 0', fontSize: '0.875rem' }}
                    >
                      <option value="all">All Statuses</option>
                      <option value="unassigned">No Status</option>
                      {statuses.map(st => (
                        <option key={st.id} value={st.id}>{st.name}</option>
                      ))}
                    </select>
                  </div>

                  <button onClick={openAddTaskModal} className={styles.btnPrimary}>
                    <Plus size={18} /> Add Task
                  </button>
                </div>
              </div>

              {/* Task Table (Horizontal lines only, no vertical borders) */}
              {filteredTasks.length > 0 ? (
                <div className={`${styles.tableContainer} glass-panel`}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Task Name</th>
                        <th>Status</th>
                        <th>Deadline</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTasks.map((task) => (
                        <tr key={task.id}>
                          <td>
                            <div className={styles.taskTitle}>{task.title}</div>
                            <div className={styles.taskDesc} title={task.description || ''}>
                              {task.description || 'No description'}
                            </div>
                            {task.note && (
                              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '4px', fontStyle: 'italic' }}>
                                Note: {task.note}
                              </div>
                            )}
                          </td>
                          <td>
                            {task.status_id ? (
                              <span className={`badge badge-${task.status_level}`}>
                                {task.status_name}
                              </span>
                            ) : (
                              <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontStyle: 'italic' }}>
                                None
                              </span>
                            )}
                          </td>
                          <td>
                            {task.deadline ? (
                              <div className={`${styles.deadlineCell} ${getDeadlineStyle(task.deadline)}`}>
                                <Calendar size={14} />
                                <span>{new Date(task.deadline).toLocaleDateString()}</span>
                              </div>
                            ) : (
                              <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>—</span>
                            )}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <div className={styles.actionsCell} style={{ justifyContent: 'flex-end' }}>
                              <button 
                                onClick={() => openEditTaskModal(task)} 
                                className={styles.iconBtn} 
                                title="Edit Task"
                              >
                                <Edit size={14} />
                              </button>
                              <button 
                                onClick={() => handleTaskDelete(task.id)} 
                                className={`${styles.iconBtn} styles.iconBtnDanger`} 
                                title="Delete Task"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className={styles.emptyState}>
                  <FolderKanban size={48} style={{ color: 'var(--text-muted)' }} />
                  <div>
                    <p className={styles.emptyStateTitle}>No tasks found</p>
                    <p style={{ fontSize: '0.875rem' }}>
                      {statusFilter !== 'all' 
                        ? 'No tasks match the selected filter.' 
                        : 'Create your first task to get started.'}
                    </p>
                  </div>
                  {statusFilter === 'all' && (
                    <button onClick={openAddTaskModal} className={styles.btnSecondary}>
                      Create Task
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: STATUSES MANAGEMENT */}
          {activeTab === 'statuses' && (
            <div className={`${styles.statusManagementGrid} animate-fade-in`}>
              {/* Left Column: Status Table List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div className={styles.sectionHeader}>
                  <h2 className={styles.title}>Custom Statuses</h2>
                </div>

                <div className={`${styles.tableContainer} glass-panel`}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Status Name</th>
                        <th>Level</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {statuses.length > 0 ? (
                        statuses.map((st) => (
                          <tr key={st.id}>
                            <td>
                              <span style={{ fontWeight: 500 }}>{st.name}</span>
                            </td>
                            <td>
                              <span className={`badge badge-${st.level}`}>{st.level}</span>
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <div className={styles.actionsCell} style={{ justifyContent: 'flex-end' }}>
                                <button 
                                  onClick={() => openEditStatusModal(st)} 
                                  className={styles.iconBtn} 
                                  title="Edit Status"
                                >
                                  <Edit size={14} />
                                </button>
                                <button 
                                  onClick={() => handleStatusDelete(st.id)} 
                                  className={`${styles.iconBtn} styles.iconBtnDanger`} 
                                  title="Delete Status"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={3} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '30px' }}>
                            No custom statuses created yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Right Column: Status Form Creation Card */}
              <div className={`${styles.statusCard} glass-panel`} style={{ height: 'fit-content' }}>
                <h3 className={styles.statusFormTitle}>Add New Status</h3>
                
                {statusFormError && (
                  <div className={styles.errorAlert} style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#fc8181', padding: '10px', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '16px' }}>
                    {statusFormError}
                  </div>
                )}

                <form onSubmit={handleStatusSubmit} className={styles.form}>
                  <div className={styles.formGroup}>
                    <label htmlFor="statusName" className={styles.label}>Status Name</label>
                    <input 
                      id="statusName"
                      type="text" 
                      placeholder="e.g. In Testing, Blocked" 
                      value={statusName}
                      onChange={(e) => setStatusName(e.target.value)}
                      required
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label htmlFor="statusLevel" className={styles.label}>Priority Level</label>
                    <select 
                      id="statusLevel"
                      value={statusLevel} 
                      onChange={(e) => setStatusLevel(e.target.value as any)}
                    >
                      <option value="critical">Critical</option>
                      <option value="high">High</option>
                      <option value="normal">Normal</option>
                      <option value="low">Low</option>
                    </select>
                  </div>

                  <button type="submit" className={styles.btnPrimary} style={{ width: '100%', justifyContent: 'center', marginTop: '8px' }}>
                    <Plus size={16} /> Create Status
                  </button>
                </form>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* TASK MODAL (ADD / EDIT) */}
      {isTaskModalOpen && (
        <div className={styles.modalOverlay}>
          <div className={`${styles.modalContent} glass-panel`}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>{editingTask ? 'Edit Task' : 'Add New Task'}</h3>
              <button onClick={() => setIsTaskModalOpen(false)} className={styles.closeBtn}>
                <X size={20} />
              </button>
            </div>

            {taskFormError && (
              <div className={styles.errorAlert} style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#fc8181', padding: '12px', borderRadius: '8px', fontSize: '0.875rem', marginBottom: '16px' }}>
                {taskFormError}
              </div>
            )}

            <form onSubmit={handleTaskSubmit} className={styles.form}>
              <div className={styles.formGroup}>
                <label htmlFor="taskTitle" className={styles.label}>Task Title</label>
                <input 
                  id="taskTitle"
                  type="text" 
                  placeholder="Task summary..." 
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  required
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="taskDescription" className={styles.label}>Description</label>
                <textarea 
                  id="taskDescription"
                  placeholder="Provide details about this task (optional)..." 
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                  rows={3}
                  style={{ resize: 'vertical' }}
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="taskNote" className={styles.label}>Note</label>
                <textarea 
                  id="taskNote"
                  placeholder="Additional notes for this task (optional)..." 
                  value={taskNote}
                  onChange={(e) => setTaskNote(e.target.value)}
                  rows={2}
                  style={{ resize: 'vertical' }}
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="taskStatus" className={styles.label}>Status</label>
                <select 
                  id="taskStatus"
                  value={taskStatusId} 
                  onChange={(e) => setTaskStatusId(e.target.value)}
                >
                  <option value="">No Status</option>
                  {statuses.map(st => (
                    <option key={st.id} value={st.id}>{st.name} ({st.level})</option>
                  ))}
                </select>
                <span className={styles.helperText}>
                  Assigning a status unlocks the option to define a deadline.
                </span>
              </div>

              {/* Conditional Deadline Rendering: mội task khi chọn status thì sẽ có thể thêm deadline hoặc không */}
              {taskStatusId !== '' && (
                <div className={`${styles.formGroup} animate-fade-in`}>
                  <label htmlFor="taskDeadline" className={styles.label}>Deadline (Optional)</label>
                  <div className={styles.inputWrapper}>
                    <input 
                      id="taskDeadline"
                      type="date" 
                      value={taskDeadline}
                      onChange={(e) => setTaskDeadline(e.target.value)}
                      style={{ width: '100%' }}
                    />
                  </div>
                </div>
              )}

              <div className={styles.modalActions}>
                <button type="button" onClick={() => setIsTaskModalOpen(false)} className={styles.btnSecondary}>
                  Cancel
                </button>
                <button type="submit" className={styles.btnPrimary}>
                  {editingTask ? 'Save Changes' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* STATUS EDIT MODAL */}
      {isStatusEditModalOpen && (
        <div className={styles.modalOverlay}>
          <div className={`${styles.modalContent} glass-panel`}>
            <div className={styles.modalHeader}>
              <h3 className={styles.modalTitle}>Edit Status</h3>
              <button onClick={() => setIsStatusEditModalOpen(false)} className={styles.closeBtn}>
                <X size={20} />
              </button>
            </div>

            {editStatusError && (
              <div className={styles.errorAlert} style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#fc8181', padding: '12px', borderRadius: '8px', fontSize: '0.875rem', marginBottom: '16px' }}>
                {editStatusError}
              </div>
            )}

            <form onSubmit={handleStatusEditSubmit} className={styles.form}>
              <div className={styles.formGroup}>
                <label htmlFor="editStatusName" className={styles.label}>Status Name</label>
                <input 
                  id="editStatusName"
                  type="text" 
                  value={editStatusName}
                  onChange={(e) => setEditStatusName(e.target.value)}
                  required
                />
              </div>

              <div className={styles.formGroup}>
                <label htmlFor="editStatusLevel" className={styles.label}>Priority Level</label>
                <select 
                  id="editStatusLevel"
                  value={editStatusLevel} 
                  onChange={(e) => setEditStatusLevel(e.target.value as any)}
                >
                  <option value="critical">Critical</option>
                  <option value="high">High</option>
                  <option value="normal">Normal</option>
                  <option value="low">Low</option>
                </select>
              </div>

              <div className={styles.modalActions}>
                <button type="button" onClick={() => setIsStatusEditModalOpen(false)} className={styles.btnSecondary}>
                  Cancel
                </button>
                <button type="submit" className={styles.btnPrimary}>
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {submitting && (
        <div className="loading-overlay">
          <div className="spinner" />
          <div className="loading-text">Processing request, please wait...</div>
        </div>
      )}
    </div>
  );
}
