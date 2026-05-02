const map = {
  Active: "bg-blue-50 text-blue-800 border-blue-200",
  "In-Progress": "bg-amber-50 text-amber-800 border-amber-200",
  Completed: "bg-emerald-50 text-emerald-800 border-emerald-200",
  "Pending Receipt": "bg-amber-50 text-amber-800 border-amber-200",
  Received: "bg-emerald-50 text-emerald-800 border-emerald-200",
  Issued: "bg-blue-50 text-blue-800 border-blue-200",
  "Partial Received": "bg-amber-50 text-amber-800 border-amber-200",
  Allotted: "bg-blue-50 text-blue-800 border-blue-200",
  Pending: "bg-slate-100 text-slate-700 border-slate-200",
  "In Progress": "bg-amber-50 text-amber-800 border-amber-200",
  "Ready to Pack": "bg-emerald-50 text-emerald-800 border-emerald-200",
  Packed: "bg-violet-50 text-violet-800 border-violet-200",
  "Pending Next": "bg-slate-100 text-slate-700 border-slate-200",
};

export default function StatusBadge({ status, danger }) {
  const cls = danger ? "bg-red-50 text-red-800 border-red-200" : map[status] || "bg-slate-100 text-slate-700 border-slate-200";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 text-[11px] font-semibold border crisp uppercase tracking-wide ${cls}`}>
      {status}
    </span>
  );
}
