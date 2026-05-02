import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import StatusBadge from "@/components/StatusBadge";
import { ClipboardList, Boxes, Workflow, AlertTriangle, TrendingUp, Package } from "lucide-react";
import { Link } from "react-router-dom";

const Metric = ({ icon: Icon, label, value, sub, accent }) => (
  <div className="bg-white border border-slate-200 crisp p-5" data-testid={`metric-${label.toLowerCase().replace(/\s/g,'-')}`}>
    <div className="flex items-start justify-between">
      <div>
        <p className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold">{label}</p>
        <p className="font-display text-3xl font-bold text-slate-900 mt-2">{value}</p>
        {sub && <p className="text-xs text-slate-500 mt-1">{sub}</p>}
      </div>
      <div className={`w-10 h-10 flex items-center justify-center crisp ${accent || "bg-slate-100 text-slate-700"}`}>
        <Icon className="w-5 h-5" />
      </div>
    </div>
  </div>
);

export default function Dashboard() {
  const [s, setS] = useState(null);

  useEffect(() => {
    api.get("/dashboard/stats").then(r => setS(r.data)).catch(() => {});
  }, []);

  if (!s) return <div className="p-8 text-sm text-slate-500">Loading...</div>;

  return (
    <>
      <PageHeader
        kicker="Operations Overview"
        title="Factory Dashboard"
        subtitle="Real-time view of POs, production pipeline, and vendor activity."
      />
      <div className="p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Metric icon={ClipboardList} label="Active POs" value={s.active_pos} sub={`of ${s.total_pos} total`} accent="bg-blue-50 text-blue-700" />
          <Metric icon={Boxes} label="Fabric Stock" value={`${s.fabric_in_stock_m}m`} sub="ready + in-stock" accent="bg-amber-50 text-amber-700" />
          <Metric icon={Workflow} label="Pieces in Production" value={s.pieces_in_production} accent="bg-violet-50 text-violet-700" />
          <Metric icon={Package} label="Packed / Sold" value={`${s.pieces_packed} / ${s.pieces_sold}`} accent="bg-emerald-50 text-emerald-700" />
        </div>

        {/* Pipeline */}
        <div className="bg-white border border-slate-200 crisp p-5">
          <p className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold mb-4">Production Pipeline</p>
          <div className="flex items-center gap-6 overflow-x-auto pb-2">
            {[
              { l: "Fabric In-Stock", v: s.fabric_in_stock_m + "m" },
              { l: "At Vendor", v: s.pending_at_vendors.length },
              { l: "In Production", v: s.pieces_in_production },
              { l: "Packed", v: s.pieces_packed },
              { l: "Sold", v: s.pieces_sold },
            ].map((st, i) => (
              <div key={i} className="pipe-step relative flex-shrink-0 min-w-[140px] border-l-2 border-blue-600 pl-3 pr-3">
                <p className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold">{st.l}</p>
                <p className="font-display text-xl font-bold text-slate-900 mt-1">{st.v}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Recent POs */}
          <div className="lg:col-span-2 bg-white border border-slate-200 crisp">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <p className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold">Recent Active POs</p>
              <Link to="/pos" className="text-xs text-blue-700 hover:text-blue-900 font-medium">View all →</Link>
            </div>
            <table className="w-full tbl-dense" data-testid="recent-pos-table">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left px-4">PO #</th>
                  <th className="text-left px-4">Color / Design</th>
                  <th className="text-right px-4">Fabric (m)</th>
                  <th className="text-right px-4">Pieces</th>
                  <th className="text-left px-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {s.recent_pos.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-500 text-sm">No POs yet. Create your first one.</td></tr>
                )}
                {s.recent_pos.slice(0, 8).map((p) => {
                  const total_pieces = (p.pieces_cut?.S || 0) + (p.pieces_cut?.M || 0) + (p.pieces_cut?.L || 0) + (p.pieces_cut?.XL || 0);
                  return (
                    <tr key={p.id} className="even:bg-slate-50/60 hover:bg-blue-50/30">
                      <td className="px-4 font-mono text-xs">{p.po_number}</td>
                      <td className="px-4">
                        <div className="text-sm font-medium">{p.color}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{p.design_code}</div>
                      </td>
                      <td className="px-4 text-right font-mono text-sm">{p.fabric_meters}</td>
                      <td className="px-4 text-right font-mono text-sm">{total_pieces}</td>
                      <td className="px-4"><StatusBadge status={p.status} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Alerts */}
          <div className="bg-white border border-slate-200 crisp">
            <div className="p-4 border-b border-slate-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-600" />
              <p className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold">Wastage Alerts (&gt;5%)</p>
            </div>
            <div className="p-2 max-h-[400px] overflow-y-auto">
              {s.wastage_alerts.length === 0 ? (
                <p className="text-xs text-slate-500 p-4">All vendors within wastage threshold.</p>
              ) : (
                s.wastage_alerts.map(a => (
                  <div key={a.id} className="border-l-4 border-red-500 bg-red-50/60 p-3 mb-2 crisp">
                    <p className="text-xs font-mono">{a.challan_no}</p>
                    <p className="text-sm font-medium">{a.vendor_name}</p>
                    <p className="text-xs text-red-700 font-bold mt-1">Wastage {a.wastage_pct}% · {a.wastage_meters}m</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
