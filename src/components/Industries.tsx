import { industries } from "@/data/proof";

export default function Industries() {
  return (
    <section id="industries" className="section-pad bg-mint">
      <div className="shell grid gap-12 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-20">
        <div className="flex flex-col gap-8 lg:sticky lg:top-28 lg:self-start">
          <h2 className="display-section text-ink">
            Industries
            <br />
            <span className="text-grad">we ship in</span>
          </h2>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/art/06-industries.svg"
            alt=""
            loading="lazy"
            className="floaty w-full max-w-[44rem]"
            style={{ "--float-speed": "9s" } as React.CSSProperties}
          />
        </div>

        <ul className="flex flex-col">
          {industries.map((industry) => (
            <li
              key={industry.title}
              className="flex flex-col gap-2 border-t-[1.5px] border-emerald-900/15 py-7 last:border-b-[1.5px]"
            >
              <h3 className="title-item text-ink">{industry.title}</h3>
              <p className="max-w-[46rem] text-lg leading-7 text-body">{industry.description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
