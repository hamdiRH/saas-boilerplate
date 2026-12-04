import { Skeleton } from '@/components/ui/skeleton';

export default function NewOrganizationLoading() {
  return (
    <div className="mx-auto max-w-md space-y-6" aria-hidden="true">
      <div className="space-y-2">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-full" />
      </div>
      <Skeleton className="h-40 w-full" />
    </div>
  );
}
