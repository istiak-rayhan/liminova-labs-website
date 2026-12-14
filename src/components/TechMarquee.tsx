const technologies = [
  "Flutter & Dart",
  "Next.js",
  "React",
  "TypeScript",
  "Node.js",
  "Python",
  "Tailwind CSS",
  "Firebase",
  "REST APIs",
  "Stripe",
  "Maps API",
  "C# / .NET",
  "WPF",
  "AI & ML",
  "OCR",
  "Figma",
  "SEO",
  "Meta Ads",
];

function Star() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 shrink-0 text-accent lg:h-5 lg:w-5">
      <path
        fill="currentColor"
        d="M12 1c.9 5.6 4.4 9.1 11 10-6.6.9-10.1 4.4-11 10-.9-5.6-4.4-9.1-11-10 6.6-.9 10.1-4.4 11-10Z"
      />
    </svg>
  );
}

function Row({ hidden = false }: { hidden?: boolean }) {
  return (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
      {technologies.map((tech) => (
        <li key={tech} className="flex items-center">
          <span className="title-item px-6 text-ink lg:px-9">{tech}</span>
          <Star />
        </li>
      ))}
    </ul>
  );
}

/** Scrolling technology strip. Pauses on hover; stands still for reduced motion. */
export default function TechMarquee() {
  return (
    <section
      aria-label="Technologies we build with"
      className="marquee relative overflow-hidden border-y border-line bg-white py-6 lg:py-7"
    >
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-white to-transparent lg:w-40" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-white to-transparent lg:w-40" />
      <div className="marquee-track">
        <Row />
        <Row hidden />
      </div>
    </section>
  );
}
