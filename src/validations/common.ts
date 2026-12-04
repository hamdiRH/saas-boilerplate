/** Reject text PostgreSQL cannot store before it reaches the database driver. */
export const noNullBytes = (value: string) => !value.includes('\u0000');
export const NO_NULL_BYTES_MESSAGE = { message: 'validation.invalid' } as const;
