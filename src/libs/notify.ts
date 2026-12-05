import { toast } from 'sonner';
import type { ExternalToast } from 'sonner';

export const notify = {
  success: (message: string) => toast.success(message, { duration: 4000 }),
  error: (message: string) => toast.error(message, { duration: 8000 }),
  info: (message: string, options?: ExternalToast) =>
    toast(message, { duration: 5000, ...options }),
  dismiss: (id: string | number) => toast.dismiss(id),
};
