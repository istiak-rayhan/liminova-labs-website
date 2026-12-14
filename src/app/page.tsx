import type { Metadata } from "next";
import Hero from "@/components/Hero";
import TechMarquee from "@/components/TechMarquee";
import Services from "@/components/Services";
import Portfolio from "@/components/Portfolio";
import Industries from "@/components/Industries";
import AiSection from "@/components/AiSection";
import UiShowcase, { type Shot } from "@/components/UiShowcase";
import { altOf, frameOf } from "@/components/ProjectStage";
import Process from "@/components/Process";
import WhyUs from "@/components/WhyUs";
import Testimonials from "@/components/Testimonials";
import FAQ from "@/components/FAQ";
import Contact from "@/components/Contact";
import { homepageFaqs } from "@/data/faqs";
import { getPublishedProjects } from "@/lib/cms";
import { site } from "@/data/site";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata("/", site.title, site.description);

export default async function Home() {
  const projects = await getPublishedProjects();

  // Screens for the floating showcase: one from each project first, then the rest.
  const shots: Shot[] = [];
  for (let round = 0; round < 4 && shots.length < 9; round += 1) {
    for (const project of projects) {
      // Phone screens are too tall for the landscape slots.
      const src = project.images.filter((image) => frameOf(project, image) !== "phone")[round];
      if (src && shots.length < 9) shots.push({ src, alt: altOf(project, src) });
    }
  }

  return (
    <>
      <Hero />
      <TechMarquee />
      <Services />
      <Portfolio projects={projects} />
      <Industries />
      <AiSection />
      <UiShowcase shots={shots} />
      <Process />
      <WhyUs />
      <Testimonials />
      <FAQ />
      <Contact />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: homepageFaqs.map((faq) => ({
              "@type": "Question",
              name: faq.question,
              acceptedAnswer: { "@type": "Answer", text: faq.answer },
            })),
          }),
        }}
      />
    </>
  );
}
