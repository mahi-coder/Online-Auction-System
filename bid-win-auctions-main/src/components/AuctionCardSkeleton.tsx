import { Skeleton } from "./ui/skeleton";

export const AuctionCardSkeleton = () => {
  return (
    <div className="rounded-xl bg-card shadow-card overflow-hidden">
      {/* Image skeleton */}
      <Skeleton className="aspect-[4/3] w-full" />
      
      {/* Content skeleton */}
      <div className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-5 w-12" />
        </div>
        
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        
        {/* Bid info skeleton */}
        <div className="flex items-center justify-between pt-2 border-t border-border">
          <div className="space-y-1">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-7 w-24" />
            <Skeleton className="h-3 w-12" />
          </div>
          <div className="text-right space-y-1">
            <Skeleton className="h-3 w-14 ml-auto" />
            <Skeleton className="h-6 w-20 ml-auto" />
          </div>
        </div>
      </div>
    </div>
  );
};

export const AuctionGridSkeleton = ({ count = 6 }: { count?: number }) => {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <AuctionCardSkeleton key={i} />
      ))}
    </div>
  );
};
