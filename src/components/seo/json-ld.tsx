/* oxlint-disable react/no-danger -- JSON-LD is inert and the serializer escapes "<" before insertion. */
import { serializeJsonLd } from '@/libs/json-ld';

export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
