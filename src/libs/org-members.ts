/** Better Auth stores roles as a string; several roles may be comma-separated. */
export const rolesOf = (role: string | null | undefined): string[] =>
  (role ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

export const hasRole = (role: string | null | undefined, wanted: string): boolean =>
  rolesOf(role).includes(wanted);
