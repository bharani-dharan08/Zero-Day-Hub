import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isSafeMediaOrLinkUrl,
  isValidE164Phone,
  isValidEmail,
  isValidSlug,
  mapAuthErrorMessage,
  sanitizeStringList,
  slugify,
  validateContactForm,
  validateContentBase,
  validateEventSchedule,
} from './validation';

test('slugify creates URL-safe slugs matching blueprint regex', () => {
  const slug = slugify('Embedded Linux & Hardware Security 101!');
  assert.equal(slug, 'embedded-linux-hardware-security-101');
  assert.equal(isValidSlug(slug), true);
  assert.equal(isValidSlug('Invalid Slug!'), false);
});

test('isSafeMediaOrLinkUrl allows https and local asset paths and blocks XSS schemes', () => {
  assert.equal(isSafeMediaOrLinkUrl('https://github.com/zerodayhub/kit-docs'), true);
  assert.equal(isSafeMediaOrLinkUrl('/src/assets/images/hero.jpg'), true);
  assert.equal(isSafeMediaOrLinkUrl('javascript:alert(1)'), false);
  assert.equal(isSafeMediaOrLinkUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeMediaOrLinkUrl('/src/assets/../../etc/passwd'), false);
});

test('validates email and E.164 phone formats', () => {
  assert.equal(isValidEmail('learner@zerodayhub.org'), true);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(isValidE164Phone('+919876543210'), true);
  assert.equal(isValidE164Phone('9876543210'), false);
});

test('validateContactForm rejects short or malformed inputs and accepts valid submissions', () => {
  const invalid = validateContactForm({
    name: 'A',
    email: 'bad',
    topic: '',
    message: 'short',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.message);

  const valid = validateContactForm({
    name: 'Priya Nair',
    email: 'priya@example.edu',
    topic: 'Hardware Kits',
    message: 'Requesting syllabus alignment details for our embedded lab cohort.',
  });
  assert.equal(valid.valid, true);
});

test('validateContentBase and validateEventSchedule enforce schema boundaries', () => {
  const badContent = validateContentBase({
    title: 'Hi',
    slug: 'BAD',
    description: 'Too short',
    imageUrl: 'javascript:void(0)',
    status: 'draft',
  });
  assert.equal(badContent.valid, false);
  assert.ok(badContent.errors.title);
  assert.ok(badContent.errors.slug);
  assert.ok(badContent.errors.imageUrl);

  const badEvent = validateEventSchedule({
    startTime: '2026-12-20T14:00:00Z',
    endTime: '2026-12-20T12:00:00Z',
    timeZone: 'Asia/Kolkata',
    eventType: 'Workshop',
    capacity: 60,
  });
  assert.equal(badEvent.valid, false);
  assert.ok(badEvent.errors.endTime);
});

test('sanitizeStringList caps array length and trims whitespace', () => {
  const result = sanitizeStringList(' C++, Rust , , FreeRTOS, ESP-IDF ', 3);
  assert.deepEqual(result, ['C++', 'Rust', 'FreeRTOS']);
});

test('mapAuthErrorMessage safely translates provider conflict without leaking internals', () => {
  const msg = mapAuthErrorMessage({ code: 'auth/account-exists-with-different-credential' });
  assert.ok(msg.includes('different sign-in provider'));
});
