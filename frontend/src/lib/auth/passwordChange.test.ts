import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { mapError } from './authService';

const accountService = readFileSync(join(import.meta.dir, 'accountService.ts'), 'utf8');
const migration = readFileSync(
  join(import.meta.dir, '../../../../supabase/migrations/20261222133000_require_recent_signin_for_password_change.sql'),
  'utf8'
);

describe('SEC-001 password change', () => {
  test('changePassword sends the current password to Auth, so a stolen session cannot omit it', () => {
    const start = accountService.indexOf('export async function changePassword');
    const end = accountService.indexOf('export async function sendSetPasswordEmail');
    const body = accountService.slice(start, end);

    expect(start).toBeGreaterThan(-1);
    expect(body).toContain('verifyCurrentPassword(current.email, input.current)');
    expect(body).toContain('current_password: input.current');
    expect(body).toContain('password: input.next');
  });

  test('Auth rejection of a missing or wrong current password is not treated as success', () => {
    expect(mapError({ code: 'current_password_required' }).code).toBe('reauth_required');
    expect(mapError({ code: 'current_password_invalid' }).code).toBe('wrong_current_password');
    expect(mapError({ code: 'reauthentication_needed' }).code).toBe('reauth_required');
  });

  test('migration blocks a password hash change without a recent sign-in and documents rollback', () => {
    expect(migration).toContain('new.encrypted_password is distinct from old.encrypted_password');
    expect(migration).toContain("old.last_sign_in_at < now() - interval '10 minutes'");
    expect(migration).toContain('raise exception \'reauth_required\'');
    expect(migration).toContain(
      'drop trigger if exists enforce_recent_signin_for_password_change on auth.users;'
    );
    expect(migration).toContain(
      'drop function if exists public.enforce_recent_signin_for_password_change();'
    );
  });
});
