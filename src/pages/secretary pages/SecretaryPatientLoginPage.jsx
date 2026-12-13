import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "react-router-dom";
import { loginSchema } from "../../schemas/loginSchema";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  UserRound,
  LogIn,
  Wallet,
  Clock,
} from "lucide-react";
import { useSecretaryLoginAsPatientMutation } from "../../repos/secretaryRepo";
import { useAuthStore } from "../../store/useAuthStore";
import logoImage from "../../assets/Medics-Logo.png";

const secretarySessionKey = "medics-secretary-session";

export default function SecretaryPatientLoginPage() {
  const navigate = useNavigate();
  const { isAuthenticated, user, token, setAuth } = useAuthStore();
  const loginMutation = useSecretaryLoginAsPatientMutation();
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    const currentRole =
      user?.role ??
      user?.attributes?.role ??
      user?.roles?.[0] ??
      user?.attributes?.roles?.[0];

    if (isAuthenticated && currentRole === "patient") {
      navigate("/patient-desk", { replace: true });
    }
  }, [isAuthenticated, navigate, user]);

  const handleLogin = async (payload) => {
    const secretaryRole =
      user?.role ??
      user?.attributes?.role ??
      user?.roles?.[0] ??
      user?.attributes?.roles?.[0];

    if (secretaryRole === "secretary" && token) {
      sessionStorage.setItem(
        secretarySessionKey,
        JSON.stringify({ user, token })
      );
    }

    const response = await loginMutation.mutateAsync(payload);
    setAuth(response.data.user, response.data.token);
    navigate("/patient-desk", { replace: true });
  };

  const getInputWrapperClass = (fieldName) => `
    flex items-center rounded-xl border transition-all duration-200 bg-medics-bg/40
    ${
      errors[fieldName]
        ? "border-red-400 ring-4 ring-red-400/10"
        : "border-medics-light focus-within:border-medics-primary focus-within:ring-4 focus-within:ring-medics-primary/10"
    }
  `;

  return (
    <div className="medics-auth flex min-h-screen font-sans overflow-hidden bg-medics-bg">
      {/* Branding */}
      <div className="medics-auth-brand hidden lg:flex flex-col justify-between w-7/12 relative overflow-hidden px-10 py-10 bg-gradient-to-br from-medics-primary via-medics-secondary to-medics-bg">
        {/* Abstract Background Shapes */}
        <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/10 pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-56 h-56 rounded-full bg-white/5 pointer-events-none" />

        {/* Brand Logo Section */}
        <div className="flex items-center gap-3 relative z-10">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-white/20">
            <UserRound className="w-6 h-6 text-white" />
          </div>
          <span className="text-white text-2xl font-black tracking-wide">
            Medics Desk
          </span>
        </div>

        {/* Hero Section */}
        <div className="medics-auth-hero relative z-10 text-center">
          <div className="flex justify-center mb-6">
            <div className="w-28 h-28 rounded-3xl flex items-center justify-center shadow-xl bg-white/20">
              <img
                className="w-16 h-16"
                src={logoImage}
                alt="Medics logo"
              />
            </div>
          </div>
          <h2 className="text-white text-4xl font-black leading-tight mb-4">
            Patient Login
            <br />
            Desk.
          </h2>
          <p className="text-white/70 text-sm max-w-xs mx-auto leading-relaxed">
            Log a patient in quickly, manage balances, and handle workflows.
          </p>
        </div>

        {/* Features List */}
        <div className="medics-auth-features relative z-10 space-y-1">
          {[
            { icon: <LogIn size={18} />, label: "Patient Login" },
            { icon: <Wallet size={18} />, label: "Wallet Balance Control" },
            { icon: <Clock size={18} />, label: "Rapid Desk Workflow" },
          ].map((f, i) => (
            <div
              key={i}
              className="flex items-center gap-3 px-2 py-2 border-b border-white/15 last:border-b-0 "
            >
              <span className="text-white/70">{f.icon}</span>
              <span className="text-white/85 font-semibold tracking-wide">
                {f.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Sign-in form */}
      <div className="medics-auth-content flex-1 flex flex-col items-center justify-center px-6 py-12 bg-gradient-to-b from-medics-bg to-medics-light/10">
        <div className="medics-auth-card w-full max-w-md bg-medics-bg/70 rounded-3xl shadow-2xl px-9 py-10 border border-medics-light backdrop-blur-sm">
          <form onSubmit={handleSubmit(handleLogin)} className="space-y-6">
            <div className="flex flex-col items-center text-center mb-8">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4 bg-gradient-to-br from-medics-primary to-medics-secondary shadow-lg shadow-medics-primary/30">
                <UserRound className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-2xl font-black text-medics-dark mb-1">
                Login as Patient
              </h1>
              <p className="text-sm font-medium text-medics-accent">
                Secretary-Assisted Portal Access
              </p>
            </div>

            {/* Email Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block text-xs font-bold text-medics-accent uppercase tracking-widest ml-1"
              >
                Email Address
              </label>
              <div className={getInputWrapperClass("email")}>
                <Mail className="ml-4 mr-2 text-medics-accent" size={18} />
                <input
                  {...register("email")}
                  id="email"
                  type="email"
                  placeholder="patient@medics.local"
                  className="min-w-0 flex-1 bg-transparent py-4 pr-4 text-sm font-medium outline-none text-medics-dark"
                  aria-invalid={errors.email ? "true" : "false"}
                />
              </div>
              {errors.email && (
                <p className="flex items-center gap-1 text-red-500 text-xs mt-1 font-semibold ml-1">
                  <AlertCircle size={12} /> {errors.email.message}
                </p>
              )}
            </div>

            {/* Password Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="block text-xs font-bold text-medics-accent uppercase tracking-widest ml-1"
              >
                Password
              </label>
              <div className={getInputWrapperClass("password")}>
                <Lock className="ml-4 mr-2 text-medics-accent" size={18} />
                <input
                  {...register("password")}
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  className="min-w-0 flex-1 bg-transparent py-4 text-sm font-medium outline-none text-medics-dark"
                  aria-invalid={errors.password ? "true" : "false"}
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword(!showPassword)}
                  className="px-4 text-medics-accent hover:text-medics-secondary transition-colors focus-visible:outline-2 focus-visible:outline-medics-accent focus-visible:outline-offset-2"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && (
                <p className="flex items-center gap-1 text-red-500 text-xs mt-1 font-semibold ml-1">
                  <AlertCircle size={12} /> {errors.password.message}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="group w-full py-4 rounded-2xl text-white text-sm font-extrabold flex items-center justify-center gap-2 transition-all bg-gradient-to-r from-medics-primary to-medics-secondary hover:shadow-xl hover:shadow-medics-primary/40 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  Sign In
                  <ArrowRight
                    size={18}
                    className="group-hover:translate-x-1 transition-transform"
                  />
                </>
              )}
            </button>

            {/* Secondary Action: Return Button */}
            <button
              type="button"
              onClick={() => navigate("/secretary/dashboard")}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-medics-light/60 bg-medics-bg/35 px-4 py-3 text-sm font-bold text-medics-dark transition-all hover:border-medics-secondary"
            >
              <ArrowLeft size={16} />
              Back to secretary dashboard
            </button>
          </form>
        </div>
        <p className="mt-8 text-xs text-medics-accent/80">
          Medics · Patient access
        </p>
      </div>
    </div>
  );
}
