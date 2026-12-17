import { Skeleton } from '@/components/ui/skeleton';

export default function SecurityLoading() {
  return (
    <div className="space-y-6" aria-busy="true">
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="surface space-y-3 rounded-xl p-6">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-4 w-64" />
          <Skeleton className="h-9 w-full" />
        </div>
      ))}
    </div>
  );
}
