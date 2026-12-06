/** Header injection guard: user input that ends up in a subject or address must stay on one line. */
export const singleLine = (value: string) => value.replaceAll(/[\r\n\u2028\u2029]+/gu, ' ').trim();

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export const escapeHtml = (value: string) =>
  value.replaceAll(/[&<>"']/gu, (char) => HTML_ESCAPES[char] ?? char);
