export function PageSkeleton() {
  return (
    <div className="min-h-screen w-full bg-canvas">
      <div className="mx-auto flex max-w-[1480px] gap-5 px-4 py-4 lg:px-6 lg:py-5 animate-pulse">
        {/* Left rail placeholder */}
        <div className="hidden lg:block w-[68px] h-[calc(100vh-2.5rem)] rounded-[24px] bg-white/80 shrink-0" />

        {/* Main area placeholder */}
        <div className="flex-1 space-y-5 min-w-0">
          <div className="h-16 rounded-[22px] bg-white/80" />
          <div className="h-72 rounded-[24px] bg-white/80" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-4 h-80 rounded-[24px] bg-white/80" />
            <div className="lg:col-span-4 h-80 rounded-[24px] bg-white/80" />
            <div className="lg:col-span-4 h-80 rounded-[24px] bg-white/80" />
          </div>
        </div>
      </div>
    </div>
  );
}
