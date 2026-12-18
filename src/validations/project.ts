import { z } from 'zod';

import { NO_NULL_BYTES_MESSAGE, noNullBytes } from './common';

export const projectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { message: 'validation.projectName' })
    .max(80, { message: 'validation.projectName' })
    .refine(noNullBytes, NO_NULL_BYTES_MESSAGE),
  description: z
    .string()
    .trim()
    .max(500, { message: 'validation.projectDescription' })
    .refine(noNullBytes, NO_NULL_BYTES_MESSAGE),
  status: z.enum(['active', 'archived']),
});

export type ProjectFormInput = z.infer<typeof projectSchema>;

export const createProjectSchema = projectSchema.extend({ orgSlug: z.string().min(1) });
export const updateProjectSchema = createProjectSchema.extend({ id: z.string().min(1) });
export const deleteProjectSchema = z.object({ orgSlug: z.string().min(1), id: z.string().min(1) });
export const projectListQuerySchema = z.object({
  q: z.string().trim().max(80, { message: 'validation.projectSearch' }).optional(),
  status: z.enum(['active', 'archived']).optional(),
  view: z.enum(['grid', 'list']).optional(),
  page: z
    .string()
    .regex(/^[0-9]+$/u, { message: 'validation.invalid' })
    .transform(Number)
    .pipe(z.number().int().min(1).max(Number.MAX_SAFE_INTEGER))
    .optional(),
});

export type CreateProjectInput = z.output<typeof createProjectSchema>;
export type UpdateProjectInput = z.output<typeof updateProjectSchema>;
export type DeleteProjectInput = z.output<typeof deleteProjectSchema>;
