export type ProjectMetric = {
  label: string;
  value: string;
};

export const projectTints = ["mint", "ice", "sand", "lime", "lilac"] as const;
export type ProjectTint = (typeof projectTints)[number];

export const projectFrames = ["browser", "phone"] as const;
export type ProjectFrame = (typeof projectFrames)[number];

export type ProjectImageInfo = { caption?: string; frame?: ProjectFrame };

export type Project = {
  slug: string;
  title: string;
  clientLine: string;
  category: string;
  industry: string;
  year: string;
  featured: boolean;
  summary: string;
  challenge: string;
  approach: string;
  outcome: string;
  role: string;
  /** Problem state before engagement (case study strip). */
  before?: string;
  /** Shipped surface after engagement (case study strip). */
  after?: string;
  metrics: ProjectMetric[];
  tech: string[];
  images: string[];
  liveUrl?: string;
  /** One short result shown on cards. Falls back to the summary. */
  proofLine?: string;
  /** Background colour behind the screens. */
  tint?: ProjectTint;
  /** Caption and device frame per image address. */
  imageInfo?: Record<string, ProjectImageInfo>;
};

export const projects: Project[] = [
  {
    slug: "bfrench",
    title: "B-FRENCH",
    clientLine: "TORC Digital",
    category: "EdTech / LMS",
    industry: "EdTech",
    year: "2024–2025",
    featured: true,
    proofLine: "1,312 students preparing for French and civic exams on one platform.",
    summary:
      "A learning platform for Bangla speakers in France, with recorded courses, live Zoom classes, mock exams and the admin panel that runs it all.",
    challenge:
      "Bangla speakers settling in France need French and the civic exam for their residence papers. B-French was teaching both, but classes, enrolments and practice exams sat in separate tools, with nothing that learners or staff could treat as one product.",
    approach:
      "We designed and built one platform around three tracks: French language, civic exam and live classes. Learners find a course, follow the lessons and take timed mock exams on a computer or phone, in English, Bangla or French. Staff manage users, courses, enrolments, grades and exam banks from one admin panel.",
    outcome:
      "The platform holds 1,312 students and 1,059 active enrolments, with 22 courses published. The web version is live today. The mobile app comes next on Google Play and the App Store.",
    role: "Product design and full-stack engineering",
    metrics: [
      { value: "1,312", label: "Students on the platform" },
      { value: "1,059", label: "Active enrolments" },
      { value: "919", label: "Lessons" },
      { value: "3", label: "Languages: English, Bangla, French" },
    ],
    tech: ["Next.js", "Flutter", "Node.js", "REST API"],
    images: [
      "/projects/bfrench/popular.webp",
      "/projects/bfrench/phone-course.webp",
      "/projects/bfrench/tracks.webp",
      "/projects/bfrench/course.webp",
      "/projects/bfrench/admin.webp",
      "/projects/bfrench/books.webp",
      "/projects/bfrench/phone-home.webp",
      "/projects/bfrench/phone-popular.webp",
    ],
    imageInfo: {
      "/projects/bfrench/popular.webp": { caption: "Popular courses, with lesson counts and ratings" },
      "/projects/bfrench/phone-course.webp": { caption: "Course page", frame: "phone" },
      "/projects/bfrench/tracks.webp": { caption: "Learners start by choosing what they need to prepare for" },
      "/projects/bfrench/course.webp": { caption: "Each course shows its lessons, quizzes and video hours before enrolment" },
      "/projects/bfrench/admin.webp": { caption: "Staff see students, enrolments and courses on one screen" },
      "/projects/bfrench/books.webp": { caption: "The institute’s own books sit next to its courses" },
      "/projects/bfrench/phone-home.webp": { caption: "Home", frame: "phone" },
      "/projects/bfrench/phone-popular.webp": { caption: "Popular courses", frame: "phone" },
    },
    tint: "lilac",
    liveUrl: "https://b-french-web.vercel.app/en",
  },
  {
    slug: "primexn",
    title: "PrimexN",
    clientLine: "TORC Digital",
    category: "SaaS / Inventory",
    industry: "SaaS",
    year: "2025",
    featured: false,
    proofLine: "Stock, invoices, customers and margins for a French food wholesaler, in one workspace.",
    summary:
      "Operations software for a food wholesaler in France: stock, invoices, customers, suppliers and margin reports in one place.",
    challenge:
      "PRIMEX N supplies restaurants with food, drinks and packaging. Stock, prices, invoices and customer balances lived in spreadsheets and separate tools, so nobody could see at a glance what was in stock, what was still owed or which products made money.",
    approach:
      "We built one operations workspace. Staff receive and issue stock, raise invoices, credit notes, quotations and delivery notes, and record payments and wastage. Every product carries its purchase price, selling price and VAT, so the reports show revenue, costs and margins by product, customer and category, ready to export as CSV or PDF.",
    outcome:
      "PRIMEX N runs its daily operations on primexn.fr, in English or French: its product catalogue, customer accounts and every invoice now sit in one place.",
    role: "Product engineering and operations UI",
    metrics: [
      { value: "69", label: "Products in the catalogue" },
      { value: "4", label: "Document types: invoice, credit note, quotation, delivery note" },
      { value: "2", label: "Languages: English, French" },
      { value: "CSV · PDF", label: "Every report exports" },
    ],
    tech: ["Next.js", "TypeScript", "Dashboard UX", "Inventory workflows"],
    images: [
      "/projects/primexn/overview.webp",
      "/projects/primexn/reports.webp",
      "/projects/primexn/customers.webp",
      "/projects/primexn/documents.webp",
      "/projects/primexn/products.webp",
    ],
    imageInfo: {
      "/projects/primexn/overview.webp": { caption: "Stock in and out, and the day’s actions, from the first screen" },
      "/projects/primexn/reports.webp": { caption: "Revenue, costs, VAT and margins for any period" },
      "/projects/primexn/customers.webp": { caption: "Each customer’s sales, margin and open balance" },
      "/projects/primexn/documents.webp": { caption: "Invoices show what is still due, with payment collection one click away" },
      "/projects/primexn/products.webp": { caption: "Every product with its prices, VAT and stock" },
    },
    tint: "ice",
    liveUrl: "https://primexn.fr/",
  },
  {
    slug: "prepcivic",
    title: "Prep-Civique",
    clientLine: "TORC Digital",
    category: "EdTech / Mobile",
    industry: "EdTech",
    year: "2026",
    featured: false,
    proofLine: "Practice and timed mock exams for the French citizenship test, live on Google Play.",
    summary:
      "An Android app that prepares candidates for the French naturalisation exam, with six practice themes, timed mock exams and progress by category.",
    challenge:
      "Candidates for French citizenship must pass an exam on the Republic, its history, values and institutions. Many are still learning French, so practising only in French slows them down. TORC Digital wanted an app that lets them practise in a language they understand, then rehearse under real exam conditions.",
    approach:
      "We built the app around six themes: the Republic, history, values, situations, society and institutions. While practising, candidates can read each question in English, Arabic, Bengali, Pashto or Urdu. The mock exam runs in French only, with 40 questions in 45 minutes, as on the day. Statistics show the average score and how much of each category has been covered.",
    outcome:
      "Prep-Civique has been live on Google Play since August 2026, published by TORC Digital, with premium plans and a refer-a-friend reward built in.",
    role: "Mobile product engineering",
    metrics: [
      { value: "6", label: "Practice themes" },
      { value: "45 min", label: "Mock exam of 40 questions, as on the day" },
      { value: "5", label: "Languages for practice questions" },
      { value: "Google Play", label: "Live since August 2026" },
    ],
    tech: ["Flutter", "Mobile UX", "Exam engine", "Play Store"],
    images: [
      "/projects/prepcivic/home.webp",
      "/projects/prepcivic/practice.webp",
      "/projects/prepcivic/mock-exam.webp",
      "/projects/prepcivic/profile.webp",
    ],
    imageInfo: {
      "/projects/prepcivic/home.webp": { caption: "Start a mock exam or pick up practice", frame: "phone" },
      "/projects/prepcivic/practice.webp": { caption: "Six practice themes", frame: "phone" },
      "/projects/prepcivic/mock-exam.webp": { caption: "40 questions in 45 minutes", frame: "phone" },
      "/projects/prepcivic/profile.webp": { caption: "Progress by category", frame: "phone" },
    },
    tint: "sand",
    liveUrl:
      "https://play.google.com/store/apps/details?id=com.torcdigital.prepcivique&hl=en",
  },
  {
    slug: "urbanride",
    title: "UrbanRide",
    clientLine: "Urban mobility operator — rider booking and live tracking",
    category: "Ride-sharing",
    industry: "Mobility",
    year: "2024",
    featured: false,
    summary:
      "A Flutter booking app for urban rides: destination search, saved places, live maps, and payments without two native codebases.",
    challenge:
      "The operator needed rider booking, live tracking, and payments in market quickly. Building and maintaining separate iOS and Android apps would have delayed launch and split the product.",
    approach:
      "We designed the rider home around destination search, recents, and saved places, then implemented the stack in Flutter with Firebase and maps. Booking, tracking, and wallet-adjacent payment flows sit in one release train.",
    outcome:
      "A production ride-hailing client covering onboarding, home, journey, and pickup — ready for an operator to run rider and trip flows on both stores.",
    before:
      "A need for rider booking on both stores without funding two native teams.",
    after:
      "One Flutter client: search, booking, live maps, and trip flows for iOS and Android.",
    role: "Product design and mobile engineering",
    metrics: [
      { value: "1 codebase", label: "iOS and Android" },
      { value: "Live maps", label: "Booking and trip tracking" },
      { value: "4 screens", label: "Core rider journey shipped" },
    ],
    tech: ["Flutter", "Firebase", "Maps API", "Real-time DB"],
    images: [
      "/projects/Home.png",
      "/projects/Onboarding.png",
      "/projects/Journey.png",
      "/projects/pickup-1.png",
    ],
    imageInfo: {
      "/projects/Home.png": { caption: "Home", frame: "phone" },
      "/projects/Onboarding.png": { caption: "Onboarding", frame: "phone" },
      "/projects/Journey.png": { caption: "Journey completed", frame: "phone" },
      "/projects/pickup-1.png": { caption: "Live trip on the map", frame: "phone" },
    },
  },
  {
    slug: "livira-fashion",
    title: "Livira Fashion",
    clientLine: "Specialty fashion retailer — conversion-focused storefront",
    category: "Retail / Web",
    industry: "Retail",
    year: "2025",
    featured: false,
    summary:
      "A Next.js fashion storefront built for catalog merchandising, fast page loads, and a clean path from arrival to bag.",
    challenge:
      "A specialty fashion brand needed a storefront that treated photography as the product — not a sluggish theme with generic grids. Cart, wishlist, and merchandising had to feel native to a modern Next.js stack.",
    approach:
      "We built a high-contrast catalog in Next.js, React, and Tailwind with image-led product cards, collection navigation, and a checkout-ready bag. Stripe covers payment; the storefront stays static-friendly for speed.",
    outcome:
      "A production e-commerce surface the retailer can merchandise without fighting the theme layer — catalog, new arrivals, and cart UX on a single fast web app.",
    role: "Storefront engineering and UI implementation",
    metrics: [
      { value: "Next.js", label: "Storefront, not a heavy theme" },
      { value: "Catalog → bag", label: "Merchandising path shipped" },
      { value: "Stripe", label: "Checkout-ready payments" },
    ],
    tech: ["Next.js", "React", "Tailwind CSS", "Stripe"],
    images: ["/projects/e-comm1.jpg", "/projects/e-comm2.jpg"],
  },
];

export function getProject(slug: string) {
  return projects.find((project) => project.slug === slug);
}

export function getRelatedProjects(slug: string, count = 2) {
  return projects.filter((project) => project.slug !== slug).slice(0, count);
}
