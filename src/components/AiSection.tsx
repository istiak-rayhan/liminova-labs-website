const cards = [
  {
    title: "AI features in your product",
    body: "Search, classification and assist features with a clear job. We will not bolt a chatbot onto a product that does not need one.",
  },
  {
    title: "Agentic systems",
    body: "Agents and automations that run real business workflows, with human review and monitoring built in.",
  },
  {
    title: "Third-party AI integration",
    body: "OCR, speech, vision and language services from proven providers, wired into your platform through clean APIs.",
  },
];

export default function AiSection() {
  return (
    <section id="ai" className="section-pad">
      <div className="shell flex flex-col gap-12 lg:gap-16">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
          <div className="flex flex-col gap-8">
            <h2 className="display-section text-ink">
              Custom-built.
              <br />
              <span className="text-grad">
                AI where it earns
                <br />
                its place.
              </span>
            </h2>
            <p className="body-lg max-w-[44rem] text-body">
              Every platform is engineered by hand. AI goes in where it gives your users
              something real.
            </p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/art/07-ai.svg"
            alt=""
            loading="lazy"
            className="floaty mx-auto w-full max-w-[36rem]"
            style={{ "--float-speed": "8s" } as React.CSSProperties}
          />
        </div>

        <ul className="grid gap-5 md:grid-cols-3 xl:gap-6">
          {cards.map((card) => (
            <li
              key={card.title}
              className="flex min-h-[18rem] flex-col justify-between gap-10 rounded-[2rem] border border-line bg-white p-7 lg:min-h-[22rem] lg:p-9"
            >
              <h3 className="title-card text-ink">{card.title}</h3>
              <p className="text-lg leading-7 text-body">{card.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
