import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { getUserFromSession } from '@/lib/auth';

// GET: Fetch all statuses for the authenticated user
export async function GET(request: Request) {
  try {
    const user = await getUserFromSession(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const result = await query(
      'SELECT * FROM statuses WHERE user_id = $1 ORDER BY id ASC',
      [user.userId]
    );

    return NextResponse.json({ success: true, statuses: result.rows });
  } catch (error: unknown) {
    console.error('Error fetching statuses:', error);
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Internal Server Error' }, { status: 500 });
  }
}

// POST: Create a new status
export async function POST(request: Request) {
  try {
    const user = await getUserFromSession(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { name, level } = await request.json();
    if (!name || !level) {
      return NextResponse.json(
        { success: false, error: 'Name and level are required.' },
        { status: 400 }
      );
    }

    const trimmedName = name.trim();
    if (!trimmedName) {
      return NextResponse.json({ success: false, error: 'Name cannot be empty.' }, { status: 400 });
    }

    // Insert new status
    const result = await query(
      'INSERT INTO statuses (user_id, name, level) VALUES ($1, $2, $3) RETURNING *',
      [user.userId, trimmedName, level]
    );

    return NextResponse.json({ success: true, status: result.rows[0] });
  } catch (error: unknown) {
    console.error('Error creating status:', error);
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Internal Server Error' }, { status: 500 });
  }
}

// PUT: Update an existing status
export async function PUT(request: Request) {
  try {
    const user = await getUserFromSession(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { id, name, level } = await request.json();
    if (!id || !name || !level) {
      return NextResponse.json(
        { success: false, error: 'ID, name, and level are required.' },
        { status: 400 }
      );
    }

    const trimmedName = name.trim();
    if (!trimmedName) {
      return NextResponse.json({ success: false, error: 'Name cannot be empty.' }, { status: 400 });
    }

    // Update status
    const result = await query(
      'UPDATE statuses SET name = $1, level = $2 WHERE id = $3 AND user_id = $4 RETURNING *',
      [trimmedName, level, id, user.userId]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Status not found or not owned by user.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, status: result.rows[0] });
  } catch (error: unknown) {
    console.error('Error updating status:', error);
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Internal Server Error' }, { status: 500 });
  }
}

// DELETE: Remove a status
export async function DELETE(request: Request) {
  try {
    const user = await getUserFromSession(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ success: false, error: 'Status ID is required.' }, { status: 400 });
    }

    const result = await query(
      'DELETE FROM statuses WHERE id = $1 AND user_id = $2 RETURNING *',
      [id, user.userId]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Status not found or not owned by user.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Status deleted successfully',
      deletedStatus: result.rows[0],
    });
  } catch (error: unknown) {
    console.error('Error deleting status:', error);
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : 'Internal Server Error' }, { status: 500 });
  }
}
