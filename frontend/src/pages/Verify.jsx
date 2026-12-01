import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import AuthCard from "../components/AuthCard";
import Loading from "../components/Loading";
import { api } from "../config/axios-config";

const Verify = () => {
  const { token } = useParams();
  const verifiedTokenRef = useRef(null);

  const [status, setStatus] = useState(token ? "loading" : "error");
  const [message, setMessage] = useState(
    token ? "" : "Verification token is missing."
  );
  const [verifiedUser, setVerifiedUser] = useState(null);

  useEffect(() => {
    if (!token) return;
    if (verifiedTokenRef.current === token) return;
    verifiedTokenRef.current = token;

    const verifyAccount = async () => {
      try {
        const { data } = await api.get(
          `/api/v1/verify/${encodeURIComponent(token)}`
        );
        const successMsg =
          data.message || "Email verified successfully! Your account has been created.";
        setVerifiedUser(data.user || null);
        setMessage(successMsg);
        setStatus("success");
        toast.success(successMsg);
      } catch (error) {
        const backendMessage = error.response?.data?.message;
        const errorMsg =
          typeof backendMessage === "object" && backendMessage !== null
            ? Object.values(backendMessage).flat()[0]
            : backendMessage || "Verification link is invalid or expired.";
        setMessage(errorMsg);
        setStatus("error");
        toast.error(errorMsg);
      }
    };

    verifyAccount();
  }, [token]);

  if (status === "loading") {
    return <Loading message="Verifying your email..." />;
  }

  const isSuccess = status === "success";

  return (
    <AuthCard
      title={isSuccess ? "Registration Successful" : "Verification Failed"}
      subtitle={message}
      footerText={isSuccess ? "Want to return home?" : "Already have an account?"}
      footerLinkText={isSuccess ? "Home" : "Login"}
      footerLinkTo={isSuccess ? "/" : "/login"}
    >
      <div
        role={isSuccess ? "status" : "alert"}
        className="flex flex-col items-center gap-5 text-center"
      >
        <div
          className={`flex h-16 w-16 items-center justify-center rounded-full ring-1 ${
            isSuccess
              ? "bg-emerald-500/15 text-emerald-400 ring-emerald-500/30"
              : "bg-rose-500/15 text-rose-400 ring-rose-500/30"
          }`}
        >
          {isSuccess ? (
            <svg
              aria-hidden="true"
              className="h-8 w-8"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 13l4 4L19 7"
              />
            </svg>
          ) : (
            <svg
              aria-hidden="true"
              className="h-8 w-8"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          )}
        </div>

        {isSuccess && verifiedUser && (
          <div className="w-full rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-sm text-slate-300">
            <p className="font-medium text-white">{verifiedUser.name}</p>
            <p className="mt-0.5 text-xs text-slate-400">{verifiedUser.email}</p>
          </div>
        )}

        <Link
          to={isSuccess ? "/login" : "/register"}
          className="mt-1 w-full rounded-xl bg-indigo-600 px-5 py-2.5 text-center text-sm font-medium text-white shadow-lg shadow-indigo-500/30 transition-all duration-200 hover:bg-indigo-500 hover:shadow-indigo-500/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-slate-950"
        >
          {isSuccess ? "Proceed to Login" : "Back to Register"}
        </Link>
      </div>
    </AuthCard>
  );
};

export default Verify;
