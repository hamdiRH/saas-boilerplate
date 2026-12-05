'use server';

import { brand } from '@/config/brand';
import { sendEmail } from '@/libs/email';
import { escapeHtml, singleLine } from '@/libs/email/sanitize';
import { getLogger } from '@/libs/logger';
import { createAction } from '@/utils/action';
import { contactSchema } from '@/validations/contact';

const handleContact = createAction(contactSchema, async (input) => {
  if (input.website) {
    getLogger('security').info('Contact honeypot triggered');
    return { received: true as const };
  }

  const name = singleLine(input.name);
  await sendEmail({
    to: brand.supportEmail,
    replyTo: input.email,
    subject: `New contact message from ${name}`,
    text: `From: ${name} <${input.email}>\n\n${input.message}`,
    html: `<p><strong>${escapeHtml(name)}</strong> &lt;${escapeHtml(input.email)}&gt;</p><p>${escapeHtml(input.message).replaceAll('\n', '<br>')}</p>`,
    tags: { type: 'contact' },
  });

  // Never log the message content or visitor's address.
  getLogger('app').info('Contact message sent', { messageLength: input.message.length });
  return { received: true as const };
});

export async function submitContact(input: unknown) {
  const result = await handleContact(input);
  return result;
}
