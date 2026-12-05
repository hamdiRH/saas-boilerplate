import type { ExternalToast } from 'sonner';

export const notify = {
  success: (message: string) => {
    void import('sonner').then(({ toast: sonnerToast }) =>
      sonnerToast.success(message, { duration: 4000 }),
    );
  },
  error: (message: string) => {
    void import('sonner').then(({ toast: sonnerToast }) =>
      sonnerToast.error(message, { duration: 8000 }),
    );
  },
  info: (message: string, options?: ExternalToast) => {
    void import('sonner').then(({ toast: sonnerToast }) =>
      sonnerToast(message, { duration: 5000, ...options }),
    );
  },
  dismiss: (id: string | number) => {
    void import('sonner').then(({ toast: sonnerToast }) => sonnerToast.dismiss(id));
  },
};
