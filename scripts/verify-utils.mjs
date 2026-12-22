import assert from 'node:assert/strict';
import {
  getDeviceType,
  getStoragePathFromUrl,
  isValidEmail,
  isValidHttpUrl,
  parseLanguagesInput,
  sanitizeHref,
} from '../src/lib/utils.js';

// URL validation & XSS protocol blocking
assert.equal(isValidHttpUrl('https://nneb.is-a.dev/'), true);
assert.equal(isValidHttpUrl('http://localhost:5173'), true);
assert.equal(isValidHttpUrl('javascript:alert(1)'), false);
assert.equal(isValidHttpUrl('data:text/html,<script>alert(1)</script>'), false);
assert.equal(isValidHttpUrl('not-a-url'), false);

// sanitizeHref
assert.equal(sanitizeHref('#contact', { allowHash: true }), '#contact');
assert.equal(sanitizeHref('#contact', { allowHash: false }), null);
assert.equal(sanitizeHref('javascript:void(0)', { allowHash: true }), null);
assert.equal(sanitizeHref('https://github.com/BenTimothyM'), 'https://github.com/BenTimothyM');

// Email validation
assert.equal(isValidEmail('ben@nneb.dev'), true);
assert.equal(isValidEmail('bad-email'), false);
assert.equal(isValidEmail('a@b'), false);

// Storage path extraction
assert.equal(
  getStoragePathFromUrl(
    'https://abc.supabase.co/storage/v1/object/public/portfolio-assets/certificates/my%20cert.webp',
  ),
  'certificates/my cert.webp',
);
assert.equal(getStoragePathFromUrl('https://example.com/image.png'), null);

// Device type detection
assert.equal(getDeviceType('Mozilla/5.0 (iPhone)', 390), 'mobile');
assert.equal(getDeviceType('Mozilla/5.0 (iPad)', 820), 'tablet');
assert.equal(getDeviceType('Mozilla/5.0 (Windows NT 10.0)', 1440), 'desktop');

// Project languages parser
assert.deepEqual(parseLanguagesInput('TypeScript, Python, typescript, , Go '), [
  'TypeScript',
  'Python',
  'Go',
]);
assert.deepEqual(parseLanguagesInput(''), []);

console.log('verify-utils: all assertions passed');
