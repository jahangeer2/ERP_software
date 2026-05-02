import { Button } from "@/components/ui/button";
import { Scissors, ShieldCheck, Boxes } from "lucide-react";

export default function LoginPage() {
  const handleLogin = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + "/dashboard";
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      {/* Left visual */}
      <div className="hidden lg:flex relative overflow-hidden bg-slate-900">
        <img
          src="https://images.unsplash.com/photo-1768746350424-ee28a364dcf5?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2OTV8MHwxfHNlYXJjaHwxfHxnYXJtZW50JTIwZmFjdG9yeSUyMHRhaWxvcmluZ3xlbnwwfHx8fDE3Nzc3MzY3Mzl8MA&ixlib=rb-4.1.0&q=85"
          alt="Garment factory"
          className="absolute inset-0 w-full h-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900/80 via-slate-900/50 to-blue-900/70" />
        <div className="relative z-10 flex flex-col justify-between p-12 text-white">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center crisp">
              <Scissors className="w-5 h-5" />
            </div>
            <span className="font-display text-xl font-bold tracking-tight">STITCHWISE</span>
            <span className="text-xs uppercase tracking-widest text-white/60 ml-2">ERP</span>
          </div>

          <div className="space-y-4">
            <h1 className="font-display text-4xl xl:text-5xl font-bold leading-tight">
              From fabric roll<br/>
              to finished piece.
            </h1>
            <p className="text-white/80 max-w-md text-base">
              The control room for garment manufacturing. Track POs, vendors, cutting,
              embroidery, stitching, finishing & billing — end to end.
            </p>
            <div className="flex gap-6 pt-4 text-sm">
              <span className="flex items-center gap-2"><ShieldCheck className="w-4 h-4" /> Audit-ready</span>
              <span className="flex items-center gap-2"><Boxes className="w-4 h-4" /> 7 Modules</span>
            </div>
          </div>

          <div className="text-xs text-white/60">© Stitchwise Industries</div>
        </div>
      </div>

      {/* Right form */}
      <div className="flex items-center justify-center p-8 lg:p-16 bg-white">
        <div className="w-full max-w-md space-y-8">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-9 h-9 bg-slate-900 text-white flex items-center justify-center crisp">
              <Scissors className="w-5 h-5" />
            </div>
            <span className="font-display text-xl font-bold">STITCHWISE</span>
          </div>

          <div>
            <p className="text-xs uppercase tracking-widest text-slate-500 font-semibold">Sign in</p>
            <h2 className="font-display text-3xl font-bold mt-2">Welcome back</h2>
            <p className="text-slate-600 mt-2 text-sm">
              Access your factory floor dashboard. We use Google authentication for security.
            </p>
          </div>

          <Button
            onClick={handleLogin}
            data-testid="google-login-btn"
            className="w-full h-12 bg-slate-900 hover:bg-slate-800 text-white crisp text-sm font-medium"
          >
            <svg className="w-5 h-5 mr-3" viewBox="0 0 24 24">
              <path fill="#fff" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" opacity=".9"/>
              <path fill="#fff" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" opacity=".7"/>
              <path fill="#fff" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" opacity=".5"/>
              <path fill="#fff" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" opacity=".3"/>
            </svg>
            Continue with Google
          </Button>

          <div className="text-xs text-slate-500 leading-relaxed">
            By continuing you agree to our terms. This system is for authorized personnel only.
            All actions are logged for compliance.
          </div>

          <div className="border-t border-slate-200 pt-6">
            <div className="grid grid-cols-3 gap-3 text-center">
              {["PO Tracking", "Vendor Ledgers", "GST Invoicing"].map((f) => (
                <div key={f} className="p-3 border border-slate-200 crisp">
                  <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">{f}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
