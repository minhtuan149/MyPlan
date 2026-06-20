import { NextResponse } from 'next/server';
import { getUserFromSession } from '@/lib/auth';

import { query } from '@/lib/db';

export async function GET(request: Request) {
  const user = await getUserFromSession(request);
  if (!user) {
    return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
  }

  try {
    // Verify user exists in the database
    const dbUser = await query('SELECT id FROM users WHERE id = $1', [user.userId]);
    if (dbUser.rows.length === 0) {
      const response = NextResponse.json({ success: false, error: 'Session user no longer exists.' }, { status: 401 });
      response.cookies.set({
        name: 'session',
        value: '',
        httpOnly: true,
        path: '/',
        maxAge: 0,
      });
      return response;
    }
  } catch (err: any) {
    return NextResponse.json({ success: false, error: 'Database connection error' }, { status: 500 });
  }

  return NextResponse.json({ success: true, user });
}
