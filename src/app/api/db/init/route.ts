import { NextResponse } from 'next/server';
import { ensureDatabase } from '@/lib/db';

export async function GET() {
  try {
    await ensureDatabase();

    return NextResponse.json({
      success: true,
      message: 'Database ready. Tables users, statuses, tasks, and notes are available; existing data is preserved.',
    });
  } catch (error: unknown) {
    const err = error as Error;
    console.error('Database initialization error:', err);
    return NextResponse.json(
      {
        success: false,
        error: err.message || 'Internal Server Error',
      },
      { status: 500 }
    );
  }
}
