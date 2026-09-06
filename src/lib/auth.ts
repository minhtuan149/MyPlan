import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';

const SECRET_KEY = new TextEncoder().encode(
  process.env.JWT_SECRET || 'a-default-long-secret-key-that-is-secure-enough-for-local'
);

export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return await bcrypt.hash(password, salt);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return await bcrypt.compare(password, hash);
}

export async function signJWT(payload: { userId: number; email: string }): Promise<string> {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d') // 7 days session
    .sign(SECRET_KEY);
}

export async function verifyJWT(token: string): Promise<{ userId: number; email: string } | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET_KEY);
    return payload as unknown as { userId: number; email: string };
  } catch {
    return null;
  }
}

export async function getUserFromSession(request: Request): Promise<{ userId: number; email: string } | null> {
  const requestWithCookies = request as Request & {
    cookies: { get(name: string): { value?: string } | undefined };
  };
  const token = requestWithCookies.cookies.get('session')?.value;
  if (!token) return null;
  return await verifyJWT(token);
}
