import type { Metadata } from "next";
import Services from "@/components/Services";
import StartHere from "@/components/StartHere";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata(
  "/services",
  "Services",
  "Flutter and Next.js development, custom LMS builds, SEO, Meta Ads, AI integrations, and embedded engineers from Liminova Labs in Dhaka.",
);

export default function ServicesIndexPage() {
  return (
    <main className="bg-white pb-24">
      <div className="shell pt-16">
        <p className="text-sm font-bold uppercase tracking-wider text-emerald-600 mb-4">
          Services
        </p>
        <h1 className="display-section text-ink mb-6">
          What we take on
        </h1>
        <p className="text-lg text-slate-600 max-w-2xl mb-14">
          Build, grow, or embed an expert. You can buy one lane — or the whole
          loop from evaluation to demand.
        </p>
      </div>
      <Services bare />
      <StartHere />
    </main>
  );
}
