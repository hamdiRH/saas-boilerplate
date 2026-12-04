import { Skeleton } from '@/components/ui/skeleton';

export default function OrganizationLoading() {
  return (
    <div className="mx-auto max-w-4xl space-y-6" aria-hidden="true">
      <div className="space-y-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-40" />
      </div>
      <Skeleton className="h-36 w-full" />
    </div>
  );
}
