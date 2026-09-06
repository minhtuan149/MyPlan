import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getUserFromSession } from '@/lib/auth';

// GET: Fetch all tasks for the authenticated user, joined with their status
export async function GET(request: Request) {
  try {
    const user = await getUserFromSession(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const result = await query(
      `SELECT t.id, t.title, t.description, t.note, t.status_id, t.deadline, t.created_at,
              s.name as status_name, s.level as status_level
       FROM tasks t
       LEFT JOIN statuses s ON t.status_id = s.id
       WHERE t.user_id = $1
       ORDER BY t.created_at DESC`,
      [user.userId]
    );

    return NextResponse.json({ success: true, tasks: result.rows });
  } catch (error: unknown) {
    console.error('Error fetching tasks:', error);
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Internal Server Error' }, { status: 500 });
  }
}

// POST: Create a new task
export async function POST(request: Request) {
  try {
    const user = await getUserFromSession(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { title, description, note, status_id, deadline } = await request.json();
    if (!title) {
      return NextResponse.json({ success: false, error: 'Title is required.' }, { status: 400 });
    }

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      return NextResponse.json({ success: false, error: 'Title cannot be empty.' }, { status: 400 });
    }

    // Verify status belongs to the user if provided
    const statusIdVal = status_id ? parseInt(status_id) : null;
    if (statusIdVal) {
      const statusCheck = await query(
        'SELECT id FROM statuses WHERE id = $1 AND user_id = $2',
        [statusIdVal, user.userId]
      );
      if (statusCheck.rows.length === 0) {
        return NextResponse.json(
          { success: false, error: 'Invalid status selected.' },
          { status: 400 }
        );
      }
    }

    // Handle deadline: convert empty strings to null
    const deadlineVal = deadline && deadline.trim() !== '' ? new Date(deadline) : null;

    // Insert task
    const result = await query(
      `INSERT INTO tasks (user_id, title, description, note, status_id, deadline)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [user.userId, trimmedTitle, description || null, note || null, statusIdVal, deadlineVal]
    );

    return NextResponse.json({ success: true, task: result.rows[0] });
  } catch (error: unknown) {
    console.error('Error creating task:', error);
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Internal Server Error' }, { status: 500 });
  }
}

// PUT: Update an existing task
export async function PUT(request: Request) {
  try {
    const user = await getUserFromSession(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { id, title, description, note, status_id, deadline } = await request.json();
    if (!id) {
      return NextResponse.json({ success: false, error: 'Task ID is required.' }, { status: 400 });
    }

    if (title !== undefined) {
      const trimmedTitle = title.trim();
      if (!trimmedTitle) {
        return NextResponse.json({ success: false, error: 'Title cannot be empty.' }, { status: 400 });
      }
    }

    // Verify task ownership
    const taskCheck = await query('SELECT id FROM tasks WHERE id = $1 AND user_id = $2', [id, user.userId]);
    if (taskCheck.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Task not found or not owned by user.' },
        { status: 404 }
      );
    }

    // Verify status ownership if provided
    const statusIdVal = status_id !== undefined ? (status_id ? parseInt(status_id) : null) : undefined;
    if (statusIdVal) {
      const statusCheck = await query(
        'SELECT id FROM statuses WHERE id = $1 AND user_id = $2',
        [statusIdVal, user.userId]
      );
      if (statusCheck.rows.length === 0) {
        return NextResponse.json(
          { success: false, error: 'Invalid status selected.' },
          { status: 400 }
        );
      }
    }

    // Handle deadline: convert empty strings to null
    const deadlineVal = deadline !== undefined ? (deadline && deadline.trim() !== '' ? new Date(deadline) : null) : undefined;

    // Build dynamic update query
    const updates: string[] = [];
    const params: unknown[] = [id, user.userId];
    let paramIndex = 3;

    if (title !== undefined) {
      updates.push(`title = $${paramIndex++}`);
      params.push(title.trim());
    }
    if (description !== undefined) {
      updates.push(`description = $${paramIndex++}`);
      params.push(description || null);
    }
    if (note !== undefined) {
      updates.push(`note = $${paramIndex++}`);
      params.push(note || null);
    }
    if (statusIdVal !== undefined) {
      updates.push(`status_id = $${paramIndex++}`);
      params.push(statusIdVal);
    }
    if (deadlineVal !== undefined) {
      updates.push(`deadline = $${paramIndex++}`);
      params.push(deadlineVal);
    }

    if (updates.length === 0) {
      return NextResponse.json({ success: false, error: 'No fields to update.' }, { status: 400 });
    }

    const queryStr = `
      UPDATE tasks 
      SET ${updates.join(', ')} 
      WHERE id = $1 AND user_id = $2 
      RETURNING *
    `;

    const result = await query(queryStr, params);

    return NextResponse.json({ success: true, task: result.rows[0] });
  } catch (error: unknown) {
    console.error('Error updating task:', error);
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Internal Server Error' }, { status: 500 });
  }
}

// DELETE: Remove a task
export async function DELETE(request: Request) {
  try {
    const user = await getUserFromSession(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, error: 'Task ID is required.' }, { status: 400 });
    }

    const result = await query(
      'DELETE FROM tasks WHERE id = $1 AND user_id = $2 RETURNING *',
      [id, user.userId]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Task not found or not owned by user.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Task deleted successfully',
      deletedTask: result.rows[0],
    });
  } catch (error: unknown) {
    console.error('Error deleting task:', error);
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Internal Server Error' }, { status: 500 });
  }
}
