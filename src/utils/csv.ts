type Cell = string | number | null | undefined;

const escape = (cell: Cell): string => {
  let text = String(cell ?? '');
  // Neutralise values a spreadsheet would run as a formula.
  if (typeof cell === 'string' && /^[=+@]/.test(text)) text = `'${text}`;
  return /[",;\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/** Builds a CSV in the browser and hands it to the user as a download. */
export function downloadCsv(filename: string, headers: string[], rows: Cell[][]): void {
  const body = [headers, ...rows].map((row) => row.map(escape).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff', body], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
