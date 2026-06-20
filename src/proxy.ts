import { NextResponse, NextRequest } from 'next/server';
import { verifyJWT } from '@/lib/auth';

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Static assets and API exceptions
  if (
    pathname.startsWith('/_next') ||
    pathname.includes('.') || 
    pathname.startsWith('/api/db/init')
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get('session')?.value;
  const verified = token ? await verifyJWT(token) : null;

  // Public pages
  const isAuthPage = pathname.startsWith('/login') || pathname.startsWith('/signup');
  const isAuthApi = pathname.startsWith('/api/auth');

  // If not logged in and not on public routes, redirect to login
  if (!verified && !isAuthPage && !isAuthApi) {
    if (pathname.startsWith('/api')) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. Please login.' },
        { status: 401 }
      );
    }
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // If logged in and attempting to view login/signup page, redirect to home
  if (verified && isAuthPage) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  return NextResponse.next();
}

export default proxy;

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
