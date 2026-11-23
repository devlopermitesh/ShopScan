export interface BarItem {
  key: string;
  label: string;
  value: number;
  hint?: string;
}

interface BarChartProps {
  title: string;
  description?: string;
  items: BarItem[];
  emptyLabel?: string;
}

export function BarChart({ title, description, items, emptyLabel }: BarChartProps) {
  const max = Math.max(1, ...items.map((item) => item.value));

  return (
    <section className="card p-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}

      {items.length === 0 || items.every((item) => item.value === 0) ? (
        <p className="mt-6 text-sm text-muted">
          {emptyLabel ?? "No scans recorded for this range."}
        </p>
      ) : (
        <>
          <div
            className="mt-6 flex h-40 items-end gap-1"
            role="img"
            aria-label={`${title}: ${items.map((item) => `${item.label}, ${item.value}`).join("; ")}`}
          >
            {items.map((item) => (
              <div
                key={item.key}
                className="flex h-full min-w-1 flex-1 items-end"
                title={`${item.label}: ${item.value}${item.hint ? ` (${item.hint})` : ""}`}
              >
                <div
                  className="w-full rounded-t bg-primary"
                  style={{
                    height: item.value > 0 ? `${Math.max(2, (item.value / max) * 100)}%` : 0,
                  }}
                />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-xs text-muted">
            <span>{items[0]?.label}</span>
            <span>{items.at(-1)?.label}</span>
          </div>
        </>
      )}

      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th scope="col">Label</th>
            <th scope="col">Estimated human scans</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.key}>
              <th scope="row">{item.label}</th>
              <td>{item.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
