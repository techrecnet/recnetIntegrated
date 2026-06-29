import type { ReactNode } from "react";

interface TableProps {
  headers: string[];
  rows: Array<Array<ReactNode>>;
}

export const Table = ({ headers, rows }: TableProps) => {
  return (
    <div className="overflow-hidden rounded-lg border border-border-light bg-white shadow-sm">
      <table className="w-full text-left text-sm" style={{ tableLayout: 'fixed' }}>
        <thead className="bg-background-light text-xs uppercase text-text-secondary">
          <tr>
            {headers.map((header) => (
              <th key={header} className="px-4 py-3 font-bold text-text-primary whitespace-normal break-words">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border-light">
          {rows.map((row, rowIndex) => (
            <tr
              key={`row-${rowIndex}`}
              className={`transition hover:bg-primary-50 ${
                rowIndex % 2 === 0 ? "bg-white" : "bg-background-light/60"
              }`}
            >
              {row.map((cell, cellIndex) => (
                <td key={`cell-${rowIndex}-${cellIndex}`} className="px-4 py-3 whitespace-normal break-words">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
