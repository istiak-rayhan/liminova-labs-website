import { proofStats } from "@/data/proof";

const stats = [
  {
    value: `${proofStats[0].value}${proofStats[0].suffix}`,
    title: "Platforms in production",
    body: "Flagship products that are live and used every day.",
  },
  {
    value: `${proofStats[1].value}${proofStats[1].suffix}`,
    title: "Industries shipped",
    body: "From EdTech to operations SaaS, retail and restaurants.",
  },
  {
    value: `${proofStats[3].value}${proofStats[3].suffix}`,
    title: "Typical first response",
    body: "A reply within one business day, Dhaka time.",
  },
];

export default function WhyUs() {
  return (
    <section id="why" className="section-pad bg-deep">
      <div className="shell flex flex-col gap-12 lg:gap-16">
        <h2 className="display-section text-white">
          Why teams pick
          <br />
          <span className="text-grad-bright">Liminova Labs</span>
        </h2>
        <dl className="grid gap-12 md:grid-cols-3 md:gap-10">
          {stats.map((stat) => (
            <div key={stat.title} className="flex flex-col gap-3">
              <dt className="order-2 flex flex-col gap-2">
                <span className="title-item text-white">{stat.title}</span>
                <span className="body-lg text-emerald-100">{stat.body}</span>
              </dt>
              <dd className="display-stat order-1">
                <span className="text-grad-bright">{stat.value}</span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
