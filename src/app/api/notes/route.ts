import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getUserFromSession } from '@/lib/auth';

// Helper to ensure notes table exists
async function ensureNotesTable() {
  await query(`
    CREATE TABLE IF NOT EXISTS notes (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title VARCHAR(255) NOT NULL,
      content TEXT NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );
  `);
}

// GET: Fetch all notes for the authenticated user
export async function GET(request: Request) {
  try {
    const user = await getUserFromSession(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    await ensureNotesTable();

    const result = await query(
      `SELECT id, title, content, created_at, updated_at
       FROM notes
       WHERE user_id = $1
       ORDER BY updated_at DESC`,
      [user.userId]
    );

    return NextResponse.json({ success: true, notes: result.rows });
  } catch (error: unknown) {
    const err = error as Error;
    console.error('Error fetching notes:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// POST: Create a new note
export async function POST(request: Request) {
  try {
    const user = await getUserFromSession(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    await ensureNotesTable();

    const { content } = await request.json();

    const result = await query(
      `INSERT INTO notes (user_id, title, content)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [user.userId, '', content || '']
    );

    return NextResponse.json({ success: true, note: result.rows[0] });
  } catch (error: unknown) {
    const err = error as Error;
    console.error('Error creating note:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// PUT: Update an existing note
export async function PUT(request: Request) {
  try {
    const user = await getUserFromSession(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    await ensureNotesTable();

    const { id, content } = await request.json();
    if (!id) {
      return NextResponse.json({ success: false, error: 'Note ID is required.' }, { status: 400 });
    }

    // Verify ownership
    const noteCheck = await query('SELECT id FROM notes WHERE id = $1 AND user_id = $2', [id, user.userId]);
    if (noteCheck.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Note not found or not owned by user.' },
        { status: 404 }
      );
    }

    const result = await query(
      `UPDATE notes
       SET content = $3, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [id, user.userId, content || '']
    );

    return NextResponse.json({ success: true, note: result.rows[0] });
  } catch (error: unknown) {
    const err = error as Error;
    console.error('Error updating note:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// DELETE: Remove a note
export async function DELETE(request: Request) {
  try {
    const user = await getUserFromSession(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    await ensureNotesTable();

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, error: 'Note ID is required.' }, { status: 400 });
    }

    const result = await query(
      'DELETE FROM notes WHERE id = $1 AND user_id = $2 RETURNING *',
      [id, user.userId]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Note not found or not owned by user.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Note deleted successfully',
      deletedNote: result.rows[0]
    });
  } catch (error: unknown) {
    const err = error as Error;
    console.error('Error deleting note:', err);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
