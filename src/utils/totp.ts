/** Extracts the base32 secret from an otpauth:// URI, grouped in 4s for manual entry. */
export function secretFromTotpUri(uri: string): string {
  const secret = new URL(uri).searchParams.get('secret') ?? '';
  return (secret.match(/.{1,4}/gu) ?? []).join(' ');
}
