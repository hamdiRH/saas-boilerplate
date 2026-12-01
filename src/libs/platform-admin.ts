export function isPlatformAdmin(user: { role?: string | null }): boolean {
  return user.role?.split(',').some((role) => role.trim() === 'admin') ?? false;
}
