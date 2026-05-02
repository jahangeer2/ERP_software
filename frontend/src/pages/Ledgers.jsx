import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

function LedgerTable({ rows, partyKey }) {
  return (
    <div className="bg-white border border-slate-200 crisp">
      <table className="w-full tbl-dense">
        <thead className="bg-slate-50">
          <tr>
            <th className="text-left px-4">Date</th>
            <th className="text-left px-4">Party</th>
            <th className="text-left px-4">Ref</th>
            <th className="text-left px-4">Description</th>
            <th className="text-left px-4">Type</th>
            <th className="text-right px-4">Amount</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-slate-500 text-sm">No entries yet.</td></tr>}
          {rows.map(r => (
            <tr key={r.id} className="even:bg-slate-50/60 border-t border-slate-100">
              <td className="px-4 text-xs text-slate-600">{r.created_at?.slice(0, 10)}</td>
              <td className="px-4 text-sm">{r[partyKey]}</td>
              <td className="px-4 font-mono text-xs">{r.ref}</td>
              <td className="px-4 text-sm text-slate-600">{r.description}</td>
              <td className="px-4">
                <span className={`text-[10px] uppercase tracking-wider font-bold ${r.type === "DEBIT" ? "text-red-700" : "text-emerald-700"}`}>
                  {r.type}
                </span>
              </td>
              <td className="px-4 text-right font-mono text-sm font-bold">₹{r.amount.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Ledgers() {
  const [vendor, setVendor] = useState([]);
  const [tailor, setTailor] = useState([]);

  useEffect(() => {
    api.get("/ledgers/vendors").then(r => setVendor(r.data));
    api.get("/ledgers/tailors").then(r => setTailor(r.data));
  }, []);

  return (
    <>
      <PageHeader kicker="Ledgers" title="Vendor & Tailor Accounts" subtitle="Auto-updated from job work, embroidery and stitching transactions." />
      <div className="p-8">
        <Tabs defaultValue="vendors">
          <TabsList className="crisp bg-white border border-slate-200 p-0 h-auto">
            <TabsTrigger value="vendors" className="crisp px-6 py-2 text-sm" data-testid="tab-vendors">Vendor Ledger ({vendor.length})</TabsTrigger>
            <TabsTrigger value="tailors" className="crisp px-6 py-2 text-sm" data-testid="tab-tailors">Tailor Ledger ({tailor.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="vendors" className="mt-4"><LedgerTable rows={vendor} partyKey="vendor_name" /></TabsContent>
          <TabsContent value="tailors" className="mt-4"><LedgerTable rows={tailor} partyKey="tailor_name" /></TabsContent>
        </Tabs>
      </div>
    </>
  );
}
