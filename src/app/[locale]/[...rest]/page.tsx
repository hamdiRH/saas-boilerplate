import { notFound } from 'next/navigation';

// This route only renders the localized 404; there is no UI to validate for instant navigation.
export const instant = false;

export default function CatchAllPage() {
  notFound();
}
