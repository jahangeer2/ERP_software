import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { Toaster } from "@/components/ui/sonner";

import LoginPage from "@/pages/LoginPage";
import AuthCallback from "@/pages/AuthCallback";
import ProtectedRoute from "@/components/ProtectedRoute";
import Layout from "@/components/Layout";

import Dashboard from "@/pages/Dashboard";
import POMaster from "@/pages/POMaster";
import JobWork from "@/pages/JobWork";
import Cutting from "@/pages/Cutting";
import Embroidery from "@/pages/Embroidery";
import Stitching from "@/pages/Stitching";
import Finishing from "@/pages/Finishing";
import Billing from "@/pages/Billing";
import Ledgers from "@/pages/Ledgers";
import MasterParty from "@/pages/MasterParty";

function AppRouter() {
  const location = useLocation();
  if (location.hash?.includes("session_id=")) {
    return <AuthCallback />;
  }
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/pos" element={<POMaster />} />
        <Route path="/jobwork" element={<JobWork />} />
        <Route path="/cutting" element={<Cutting />} />
        <Route path="/embroidery" element={<Embroidery />} />
        <Route path="/stitching" element={<Stitching />} />
        <Route path="/finishing" element={<Finishing />} />
        <Route path="/billing" element={<Billing />} />
        <Route path="/ledgers" element={<Ledgers />} />
        <Route path="/vendors" element={<MasterParty kind="vendors" title="Vendors" />} />
        <Route path="/customers" element={<MasterParty kind="customers" title="Customers" />} />
        <Route path="/tailors" element={<MasterParty kind="tailors" title="Tailors" />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <AuthProvider>
          <AppRouter />
          <Toaster position="top-right" richColors />
        </AuthProvider>
      </BrowserRouter>
    </div>
  );
}
