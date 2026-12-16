// Shimmer skeleton while a category's products load.
export default function CategoryLoading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-10">
      <div className="shimmer mb-4 h-4 w-40 rounded" />
      <div className="shimmer mb-6 h-9 w-56 rounded" />
      <div className="mb-6 flex gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="shimmer h-8 w-28 rounded-full" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="overflow-hidden rounded-[--radius-card] border border-line bg-surface"
          >
            <div className="shimmer aspect-square w-full" />
            <div className="flex flex-col gap-2 p-3.5">
              <div className="shimmer h-4 w-3/4 rounded" />
              <div className="shimmer h-3 w-1/3 rounded" />
              <div className="shimmer mt-2 h-4 w-1/2 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
