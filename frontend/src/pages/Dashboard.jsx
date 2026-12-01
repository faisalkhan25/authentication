import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { AppData } from "../context/AppContext";
import { api } from "../config/axios-config";
import Loading from "../components/Loading";

const Dashboard = () => {
  const { user, isAuth, isLoading } = AppData();
  const navigate = useNavigate();

  const [verifying, setVerifying] = useState(false);
  const [serverVerified, setServerVerified] = useState(null);

  useEffect(() => {
    if (!isLoading && (!isAuth || user?.role !== "admin")) {
      navigate("/");
    }
  }, [isLoading, isAuth, user, navigate]);

  if (isLoading || !isAuth || user?.role !== "admin") {
    return <Loading message="Verifying admin access..." />;
  }

  const handleVerifyAdmin = async () => {
    setVerifying(true);
    try {
      const { data } = await api.post("/api/v1/admin");
      setServerVerified(true);
      toast.success(data.message || "Admin access verified");
    } catch (error) {
      setServerVerified(false);
      toast.error(error.response?.data?.message || "Admin verification failed");
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 py-8 text-slate-100 sm:px-6">
      <div className="w-full max-w-lg">
        {/* Top bar */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/"
            className="text-sm font-medium text-slate-400 transition-colors hover:text-indigo-400"
          >
            &larr; Back to Home
          </Link>

          <Link
            to="/"
            className="text-base font-bold tracking-tight text-white transition-colors hover:text-indigo-400 sm:text-lg"
          >
            Auth<span className="text-indigo-500">System</span>
          </Link>
        </div>

        {/* Admin Dashboard Card */}
        <section className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-6 shadow-2xl backdrop-blur-sm sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-400">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-7 w-7"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <path d="m9 12 2 2 4-4" />
              </svg>
            </div>

            <span className="mt-4 inline-block rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-400">
              Admin Only
            </span>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Admin Dashboard
            </h1>

            <p className="mt-2 text-sm text-slate-400">
              This page is restricted to administrators only. Regular users
              cannot view or access this dashboard.
            </p>
          </div>

          {/* Admin Info */}
          <div className="mt-6 space-y-3 rounded-xl border border-slate-800 bg-slate-950/60 p-4 text-sm">
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-400">Signed in as</span>
              <span className="font-medium text-white">{user.name}</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-400">Email</span>
              <span className="font-mono text-xs text-slate-200">
                {user.email}
              </span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <span className="text-slate-400">Role</span>
              <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold uppercase text-emerald-400">
                {user.role}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={handleVerifyAdmin}
              disabled={verifying}
              className="flex-1 cursor-pointer rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {verifying ? "Verifying..." : "Verify Admin API"}
            </button>

            <Link
              to="/profile"
              className="flex-1 rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-2.5 text-center text-sm font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800"
            >
              View Profile
            </Link>
          </div>

          {serverVerified !== null && (
            <p
              className={`mt-4 text-center text-xs font-medium ${
                serverVerified ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {serverVerified
                ? "Server confirmed: You have valid admin authorization (/api/v1/admin)."
                : "Server rejected admin verification."}
            </p>
          )}
        </section>
      </div>
    </div>
  );
};

export default Dashboard;
