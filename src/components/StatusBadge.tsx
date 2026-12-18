const COLORS: Record<string, string> = {
  active: "badge-green",
  pending: "badge-amber",
  suspended: "badge-red",
  closed: "badge-gray",
  invited: "badge-amber",
  disabled: "badge-red",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`badge ${COLORS[status] ?? "badge-gray"} capitalize`}>
      {status.replace("_", " ")}
    </span>
  );
}
