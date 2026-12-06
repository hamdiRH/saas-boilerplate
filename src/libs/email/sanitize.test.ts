import { expect, it } from 'vitest';

import { escapeHtml, singleLine } from './sanitize';

it('removes line breaks so nobody can inject extra headers', () => {
  expect(singleLine('Ada\r\nBcc: victim@example.com')).toBe('Ada Bcc: victim@example.com');
  expect(singleLine('  a\nb  ')).toBe('a b');
});

it('escapes HTML', () => {
  expect(escapeHtml(`<script>alert("x")</script> & 'y'`)).toBe(
    '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;y&#39;',
  );
});
