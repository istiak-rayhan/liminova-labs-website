import { Chip, SectionHead } from "@/components/ui";
import { processSteps } from "@/data/process";
import { engagementModels } from "@/data/proof";

export default function Process() {
  return (
    <section id="process" className="section-pad">
      <div className="shell flex flex-col gap-12 lg:gap-16">
        <SectionHead first="Four steps," second="one accountable team.">
          We do not take orders. We map the business, design the system, build it, and only then
          grow it.
        </SectionHead>

        <ol className="grid gap-10 sm:grid-cols-2 xl:grid-cols-4">
          {processSteps.map((step) => (
            <li key={step.id} className="flex flex-col gap-5 border-t-2 border-ink pt-7">
              <span className="title-item inline-flex h-16 w-16 items-center justify-center rounded-[1.125rem] border border-line bg-mint text-brand">
                {step.id}
              </span>
              <h3 className="title-item text-ink">{step.title}</h3>
              <p className="text-lg leading-7 text-body">{step.description}</p>
            </li>
          ))}
        </ol>

        <div className="flex flex-wrap items-center gap-3">
          <span className="mr-1 text-[1.0625rem] font-medium text-ink">Ways to engage</span>
          {engagementModels.map((model) => (
            <Chip key={model.title}>
              {model.title} · {model.duration}
            </Chip>
          ))}
        </div>
      </div>
    </section>
  );
}
