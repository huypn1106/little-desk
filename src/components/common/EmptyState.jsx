export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-sand-strong bg-sand/60 px-6 py-12 text-center">
      {Icon ? (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-paper text-charcoal-muted shadow-xs">
          <Icon className="h-5 w-5" strokeWidth={1.75} />
        </div>
      ) : null}
      <h2 className="text-sm font-semibold text-charcoal">{title}</h2>
      {description ? (
        <p className="mt-1 max-w-sm text-sm text-charcoal-muted">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
