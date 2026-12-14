import { PillLink, SectionHead } from "@/components/ui";
import { homepageFaqs } from "@/data/faqs";

export default function FAQ() {
  return (
    <section id="faq" className="section-pad bg-lime">
      <div className="shell flex flex-col gap-12 lg:gap-16">
        <SectionHead first="Questions" second="before you book.">
          Pricing, IP, communication, and what we will not take.
        </SectionHead>
        <div className="grid items-start gap-x-10 lg:grid-cols-2">
          {homepageFaqs.map((faq) => (
            <details key={faq.question} className="group border-t-[1.5px] border-emerald-900/15">
              <summary className="title-item flex min-h-20 cursor-pointer list-none items-center justify-between gap-6 py-5 text-ink">
                {faq.question}
                <span
                  aria-hidden="true"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-emerald-900/20 bg-white text-2xl font-normal leading-none transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="max-w-[44rem] pb-7 text-lg leading-7 text-body">{faq.answer}</p>
            </details>
          ))}
        </div>
        <div>
          <PillLink href="/faq" variant="secondary">
            See all FAQs
          </PillLink>
        </div>
      </div>
    </section>
  );
}
