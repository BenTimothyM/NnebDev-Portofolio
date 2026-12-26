export function HeroSkeleton() {
  return (
    <div className="flex flex-col items-center gap-10 md:grid md:grid-cols-[1fr_220px] md:items-start">
      <div className="order-2 w-full space-y-4 md:order-1">
        <div className="skeleton-flat mx-auto h-4 w-32 rounded-none md:mx-0" />
        <div className="skeleton-flat mx-auto h-12 w-3/4 rounded-none md:mx-0" />
        <div className="skeleton-flat mx-auto h-4 w-full max-w-xl rounded-none md:mx-0" />
        <div className="skeleton-flat mx-auto h-4 w-5/6 max-w-lg rounded-none md:mx-0" />
        <div className="flex justify-center gap-3 pt-2 md:justify-start">
          <div className="skeleton-flat h-9 w-32 rounded-xs" />
          <div className="skeleton-flat h-9 w-32 rounded-xs" />
        </div>
      </div>
      <div className="skeleton-flat order-1 mx-auto aspect-square w-44 rounded-none md:order-2 md:mx-0 md:w-full" />
    </div>
  );
}

export function TimelineSkeleton({ count = 2 }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card space-y-2.5 p-5">
          <div className="flex justify-between gap-4">
            <div className="skeleton-flat h-5 w-48 rounded-none" />
            <div className="skeleton-flat h-4 w-24 rounded-none" />
          </div>
          <div className="skeleton-flat h-4 w-36 rounded-none" />
          <div className="skeleton-flat h-3.5 w-full rounded-none" />
        </div>
      ))}
    </div>
  );
}

export function SkillsSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="card space-y-3 p-5">
          <div className="skeleton-flat h-4 w-32 rounded-none" />
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 5 }).map((__, j) => (
              <div key={j} className="skeleton-flat h-6 w-16 rounded-none" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProjectsSkeleton({ count = 4 }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card space-y-3 p-5">
          <div className="flex justify-between gap-3">
            <div className="skeleton-flat h-5 w-40 rounded-none" />
            <div className="skeleton-flat h-4 w-20 rounded-none" />
          </div>
          <div className="skeleton-flat h-3.5 w-full rounded-none" />
          <div className="skeleton-flat h-3.5 w-4/5 rounded-none" />
          <div className="flex gap-2 pt-2">
            <div className="skeleton-flat h-8 w-24 rounded-xs" />
            <div className="skeleton-flat h-8 w-28 rounded-xs" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CertificatesSkeleton({ count = 3 }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card overflow-hidden">
          <div className="skeleton-flat aspect-[4/3] w-full rounded-none" />
          <div className="space-y-2 p-4">
            <div className="skeleton-flat h-3.5 w-20 rounded-none" />
            <div className="skeleton-flat h-4 w-4/5 rounded-none" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function AdminTableSkeleton({ rows = 4 }) {
  return (
    <div className="card divide-y divide-hairline">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-4 p-4">
          <div className="space-y-2 flex-1">
            <div className="skeleton-flat h-4 w-48 rounded-none" />
            <div className="skeleton-flat h-3 w-72 max-w-full rounded-none" />
          </div>
          <div className="skeleton-flat h-8 w-20 rounded-xs" />
        </div>
      ))}
    </div>
  );
}
