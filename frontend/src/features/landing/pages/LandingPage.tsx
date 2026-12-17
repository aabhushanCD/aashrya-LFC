import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  FileCheck2,
  Heart,
  HeartHandshake,
  Search,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { useAuth } from "@/features/auth/context/AuthContext";
import { roleHome } from "@/shared/utils/format";

const steps = [
  {
    icon: UserPlus,
    title: "Create your account",
    text: "Join as a careseeker or a caretaker using your phone number.",
  },
  {
    icon: Briefcase,
    title: "Post or find a role",
    text: "Careseekers describe the care they need. Caretakers browse and apply.",
  },
  {
    icon: FileCheck2,
    title: "Review and connect",
    text: "Compare applicants, review documents, and choose the right match.",
  },
];

function LandingPage() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const primaryTarget = isAuthenticated ? roleHome(user?.role) : "/sign-up?role=careseeker";
  const secondaryTarget = isAuthenticated ? roleHome(user?.role) : "/sign-up?role=caretaker";
  const careseekerTarget = isAuthenticated
    ? user?.role === "careseeker" ? "/careseeker/post-create" : roleHome(user?.role)
    : "/sign-up?role=careseeker";
  const caretakerTarget = isAuthenticated
    ? user?.role === "caretaker" ? "/caretaker/jobs" : roleHome(user?.role)
    : "/sign-up?role=caretaker";

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Heart size={18} fill="currentColor" />
            </span>
            <span className="text-xl font-bold tracking-tight">Aashrya</span>
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
            <a href="#how-it-works" className="hover:text-slate-900">How it works</a>
            <a href="#for-careseekers" className="hover:text-slate-900">For careseekers</a>
            <a href="#for-caretakers" className="hover:text-slate-900">For caretakers</a>
          </nav>

          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <Link to={roleHome(user?.role)} className="btn-primary">
                Go to dashboard <ArrowRight size={16} />
              </Link>
            ) : (
              <>
                <Link to="/sign-in" className="btn-ghost hidden sm:inline-flex">Sign in</Link>
                <Link to="/sign-up" className="btn-primary">Get started</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden bg-linear-to-b from-blue-50/70 via-white to-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-semibold text-blue-700">
              <ShieldCheck size={14} /> A simpler way to arrange care
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Care that fits your family.{" "}
              <span className="text-blue-600">Work that fits your life.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Aashrya brings careseekers and caretakers together in one place — post a care
              need, find opportunities, and manage applications from one clear dashboard.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button type="button" className="btn-primary h-12 px-6 text-base" onClick={() => navigate(primaryTarget)}>
                {isAuthenticated ? "Open dashboard" : "I need care"} <ArrowRight size={18} />
              </button>
              {!isAuthenticated && (
                <button type="button" className="btn-secondary h-12 px-6 text-base" onClick={() => navigate(secondaryTarget)}>
                  I provide care
                </button>
              )}
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
              <span className="inline-flex items-center gap-2"><CheckCircle2 size={16} className="text-emerald-500" /> Free to join</span>
              <span className="inline-flex items-center gap-2"><CheckCircle2 size={16} className="text-emerald-500" /> Document review</span>
              <span className="inline-flex items-center gap-2"><CheckCircle2 size={16} className="text-emerald-500" /> Clear application status</span>
            </div>
          </div>

          <div className="relative">
            <div className="card relative ml-auto max-w-md p-6 shadow-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                    <Briefcase size={19} />
                  </span>
                  <div>
                    <p className="text-sm font-semibold">Elderly care caregiver</p>
                    <p className="text-xs text-slate-500">Kathmandu · Full-time</p>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">Open</span>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-600">
                Looking for a compassionate caretaker to support daily activities and medication reminders.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {["2+ years experience", "First aid", "Live-out"].map((tag) => (
                  <span key={tag} className="rounded-lg bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700">{tag}</span>
                ))}
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <span className="text-lg font-bold text-slate-900">Rs. 25,000 <span className="text-xs font-normal text-slate-500">/ month</span></span>
                <span className="btn-primary pointer-events-none h-9">Apply</span>
              </div>
            </div>
            <div className="card absolute -left-2 -top-6 hidden w-48 p-4 shadow-lg sm:block">
              <div className="flex items-center gap-2 text-emerald-600">
                <BadgeCheck size={18} />
                <span className="text-xs font-semibold">Application accepted</span>
              </div>
              <p className="mt-2 text-xs text-slate-500">You'll be notified in your dashboard.</p>
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">How it works</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight">From sign-up to the right match</h2>
          <p className="mt-3 text-slate-600">Three straightforward steps, with every update visible in your account.</p>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <div key={step.title} className="card p-6">
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                    <Icon size={21} />
                  </span>
                  <span className="text-sm font-bold text-slate-300">0{index + 1}</span>
                </div>
                <h3 className="mt-4 font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{step.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-slate-50 py-16 lg:py-20">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 sm:px-6 lg:grid-cols-2">
          <div id="for-careseekers" className="card p-7">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <HeartHandshake size={22} />
            </span>
            <h2 className="mt-4 text-2xl font-bold tracking-tight">For careseekers</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Describe the support you need, publish it as a vacancy, and review people who apply.
            </p>
            <ul className="mt-5 space-y-3 text-sm text-slate-700">
              <li className="flex gap-2.5"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-500" /> Post and update care vacancies</li>
              <li className="flex gap-2.5"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-500" /> See applicant experience, rates, and messages</li>
              <li className="flex gap-2.5"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-500" /> Accept or decline applications from your dashboard</li>
            </ul>
            <Link to={careseekerTarget} className="btn-primary mt-6">
              {!isAuthenticated
                ? "Join as a careseeker"
                : user?.role === "careseeker"
                  ? "Post a vacancy"
                  : "Go to your dashboard"} <ArrowRight size={16} />
            </Link>
          </div>

          <div id="for-caretakers" className="card p-7">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <Search size={22} />
            </span>
            <h2 className="mt-4 text-2xl font-bold tracking-tight">For caretakers</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Build your professional profile, upload verification documents, and apply to open roles.
            </p>
            <ul className="mt-5 space-y-3 text-sm text-slate-700">
              <li className="flex gap-2.5"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-violet-500" /> Browse open care vacancies in one list</li>
              <li className="flex gap-2.5"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-violet-500" /> Apply with a short message and track every application</li>
              <li className="flex gap-2.5"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-violet-500" /> Keep your profile, rate, and documents up to date</li>
            </ul>
            <Link to={caretakerTarget} className="btn-secondary mt-6">
              {!isAuthenticated
                ? "Join as a caretaker"
                : user?.role === "caretaker"
                  ? "Find jobs"
                  : "Go to your dashboard"} <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-100 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-slate-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <Heart size={16} className="text-blue-600" fill="currentColor" />
            <span className="font-semibold text-slate-700">Aashrya</span>
            <span>· Care built on trust</span>
          </div>
          <div className="flex gap-5">
            <Link to="/sign-in" className="hover:text-slate-800">Sign in</Link>
            <Link to="/sign-up" className="hover:text-slate-800">Create account</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
