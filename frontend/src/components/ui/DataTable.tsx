import type { ReactNode } from 'react';

export function DataTable<T>({
  columns,
  rows,
  keyOf,
  caption,
}: {
  columns: { key: string; header: string; render: (row: T) => ReactNode }[];
  rows: T[];
  keyOf: (row: T, i: number) => string;
  caption?: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <thead>
          <tr className="border-b border-slate-100">
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={keyOf(row, i)}
              className="border-b border-slate-50 last:border-0 hover:bg-slate-50/70"
            >
              {columns.map((c) => (
                <td key={c.key} className="px-4 py-3 align-top text-slate-800">
                  {c.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
