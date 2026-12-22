import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const source = readFileSync(join(import.meta.dir, 'NewsletterSignup.tsx'), 'utf8');

describe('NewsletterSignup', () => {
  test('asks only for email, optional first name and unchecked consent', () => {
    expect(source).toContain('id="newsletter-email"');
    expect(source).toContain('προαιρετικό');
    expect(source).toContain('useState(false)');
    expect(source).toContain('15 ετών και άνω');
    expect(source).toContain('/privacy-policy');
    expect(source).toContain('website');
    expect(source).not.toContain('defaultChecked');
  });
});
