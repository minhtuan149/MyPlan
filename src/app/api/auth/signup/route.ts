import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { hashPassword, signJWT } from '@/lib/auth';

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: 'Email and password are required.' },
        { status: 400 }
      );
    }

    const trimmedEmail = email.trim().toLowerCase();
    
    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      return NextResponse.json(
        { success: false, error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { success: false, error: 'Password must be at least 6 characters.' },
        { status: 400 }
      );
    }

    // Check if user exists
    const existing = await query('SELECT id FROM users WHERE email = $1', [trimmedEmail]);
    if (existing.rows.length > 0) {
      return NextResponse.json(
        { success: false, error: 'Email is already registered.' },
        { status: 400 }
      );
    }

    // Hash password & insert
    const passwordHash = await hashPassword(password);
    const result = await query(
      'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email',
      [trimmedEmail, passwordHash]
    );
    const user = result.rows[0];

    // Seed default statuses for this user
    const defaultStatuses = [
      { name: 'To Do', level: 'normal' },
      { name: 'In Progress', level: 'normal' },
      { name: 'Urgent Review', level: 'critical' },
      { name: 'Completed', level: 'low' },
    ];

    for (const st of defaultStatuses) {
      await query(
        'INSERT INTO statuses (user_id, name, level) VALUES ($1, $2, $3)',
        [user.id, st.name, st.level]
      );
    }

    // Sign session token
    const token = await signJWT({ userId: user.id, email: user.email });

    const response = NextResponse.json({
      success: true,
      message: 'Signup successful',
      user: { id: user.id, email: user.email },
    });

    response.cookies.set({
      name: 'session',
      value: token,
      httpOnly: true,
      path: '/',
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch (error: unknown) {
    console.error('Signup error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Internal Server Error' },
      { status: 500 }
    );
  }
}
