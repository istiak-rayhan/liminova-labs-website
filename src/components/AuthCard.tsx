import Link from "next/link";
import BrandLogo from "@/components/BrandLogo";
import { site } from "@/data/site";

export const authInput =
  "h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-ink outline-none focus:border-brand focus:ring-4 focus:ring-emerald-100";
export const authButton =
  "inline-flex h-12 w-full items-center justify-center rounded-full bg-brand px-6 font-medium text-white transition-colors hover:bg-emerald-800 disabled:opacity-60";

/** The centred card used by the sign-in and password pages. */
export default function AuthCard({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children: React.ReactNode;
}) {
  return (
    <main
      data-dashboard
      className="flex min-h-screen items-center justify-center bg-gradient-to-b from-mint to-page px-5 py-14"
    >
      <div className="w-full max-w-md rounded-[2rem] border border-line bg-white p-7 shadow-[0_30px_70px_-40px_rgba(5,59,46,0.5)] sm:p-9">
        <Link href="/" className="mb-7 inline-flex items-center gap-2.5">
          <BrandLogo size={38} priority />
          <span className="font-display text-xl font-semibold tracking-tight text-ink">
            {site.name}
          </span>
        </Link>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">{title}</h1>
        <p className="mb-6 mt-2 text-slate-600">{text}</p>
        {children}
      </div>
    </main>
  );
}
