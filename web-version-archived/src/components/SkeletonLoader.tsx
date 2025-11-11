import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export const CardSkeleton = () => (
  <Card className="glass-panel p-6 space-y-4">
    <Skeleton className="h-8 w-3/4" />
    <Skeleton className="h-4 w-full" />
    <Skeleton className="h-4 w-5/6" />
    <div className="flex gap-2 pt-4">
      <Skeleton className="h-10 w-24" />
      <Skeleton className="h-10 w-24" />
    </div>
  </Card>
);

export const GameSkeleton = () => (
  <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-evening-navy via-background to-fairway-green/20 p-4">
    <div className="w-full max-w-4xl space-y-6">
      <Card className="glass-panel p-6 space-y-4">
        <Skeleton className="h-6 w-32 mx-auto" />
        <div className="grid grid-cols-3 gap-4 py-8">
          {[...Array(9)].map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-lg" />
          ))}
        </div>
        <div className="flex justify-between pt-4">
          <Skeleton className="h-10 w-32" />
          <Skeleton className="h-10 w-32" />
        </div>
      </Card>
    </div>
  </div>
);

export const AdminSkeleton = () => (
  <div className="min-h-screen p-4 bg-gradient-to-br from-evening-navy via-background to-fairway-green/20">
    <div className="max-w-6xl mx-auto pt-20 space-y-6">
      <Skeleton className="h-10 w-48 mb-4" />
      <Card className="glass-panel p-6 space-y-6">
        <div className="space-y-2 text-center">
          <Skeleton className="h-10 w-64 mx-auto" />
          <Skeleton className="h-4 w-96 mx-auto" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
        <div className="space-y-4 pt-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="p-4 space-y-2">
              <Skeleton className="h-6 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </Card>
          ))}
        </div>
      </Card>
    </div>
  </div>
);

export const ListSkeleton = ({ count = 5 }: { count?: number }) => (
  <div className="space-y-4">
    {[...Array(count)].map((_, i) => (
      <Card key={i} className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-8 w-20" />
        </div>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <div className="flex gap-2 pt-2">
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-8 w-16" />
        </div>
      </Card>
    ))}
  </div>
);
