/**
 * Production sets NEXT_PUBLIC_APP_URL explicitly (custom domain). Preview deployments leave it unset and
 * get the deployment's own host from Vercel, so sign-in cookies, trusted origins and links point at THAT preview.
 */
export function resolveAppUrl({
  appUrl,
  vercelUrl,
}: {
  appUrl?: string | undefined;
  vercelUrl?: string | undefined;
}): string | undefined {
  if (appUrl) {
    return appUrl;
  }
  if (vercelUrl) {
    return `https://${vercelUrl}`;
  }
  // Nothing to derive from: .env.local supplies the URL locally, and validation fails loudly elsewhere
  return undefined;
}
