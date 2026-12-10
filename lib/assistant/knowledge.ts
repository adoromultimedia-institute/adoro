/** Internal Adoro knowledge base — free forever, no external AI APIs. */

export type KnowledgeEntry = {
  id: string;
  title: string;
  tags: string[];
  summary: string;
  details: string;
  links?: { label: string; href: string }[];
};

export const ASSISTANT_META = {
  name: "Adoro AI",
  tagline: "Your course & admissions voice guide",
  institute: "Adoro Institute & College of Multimedia",
  voiceId: "adoro-ai",
  voiceIntroSrc: "/ai-assistant/voices/annette-intro.mp3",
} as const;

export const KNOWLEDGE: KnowledgeEntry[] = [
  {
    id: "about",
    title: "About Adoro",
    tags: ["about", "institute", "college", "who", "adoro", "story", "mission"],
    summary:
      "Adoro is a multimedia institute and college training students in 3D animation, VFX, UI/UX, graphic design, and full-stack web.",
    details:
      "Adoro Institute & College of Multimedia delivers industry-focused creative education connected with the World Multimedia Association and Indian Multimedia Association. Campuses operate in Coimbatore and Bangalore, with online studio options. Programs span Degree, Diploma, and Master Certificate tracks with live production mentorship, portfolio building, and placement support. Over 5,200 creative graduates have trained across India.",
    links: [
      { label: "About Adoro", href: "/about.php" },
      { label: "Adoro College", href: "/adorocollege/" },
    ],
  },
  {
    id: "courses-overview",
    title: "Courses overview",
    tags: [
      "course",
      "courses",
      "program",
      "programs",
      "learn",
      "training",
      "what can i study",
      "offerings",
    ],
    summary:
      "Adoro offers Master Certificates, Degree/Diploma college tracks, and studio courses in animation, design, and web.",
    details:
      "Popular tracks include 3D Animation & VFX (Maya / 3ds Max), UI/UX Product Design, Graphic & Brand Identity, Web Design, Web & Graphic Designing, Full-Stack Web Engineering, Architectural Visualization, Motion Graphics, Viscom production labs, and Master in Multimedia Engineering. Adoro College also offers B.Sc Animation, Fine Arts (BFA), postgraduate M.Sc Animation / MFA, and 3-year diplomas.",
    links: [
      { label: "All courses", href: "/course.php" },
      { label: "Enquire", href: "/enquiry.php" },
    ],
  },
  {
    id: "course-3d",
    title: "3D Animation & VFX",
    tags: [
      "3d",
      "animation",
      "vfx",
      "maya",
      "3ds max",
      "rigging",
      "character",
      "compositing",
      "showreel",
    ],
    summary:
      "Hands-on Autodesk Maya and 3ds Max training covering modeling, rigging, lighting, dynamics, and studio showreels.",
    details:
      "The 3D Animation & Visual Effects track focuses on bringing characters, creatures, and worlds to life with Autodesk Maya, 3ds Max, lighting, rigging, particle dynamics, and compositing — culminating in a studio-grade showreel. Tools also include Adobe Photoshop for texture and look-development work.",
    links: [
      { label: "3D Animation course", href: "/3danimi.php" },
      { label: "Enquire", href: "/enquiry.php" },
    ],
  },
  {
    id: "course-uiux",
    title: "UI/UX Product Design",
    tags: ["ui", "ux", "uiux", "figma", "prototype", "wireframe", "product design", "usability"],
    summary:
      "Human-centered UX research, wireframing, UI systems, and interactive Figma prototyping.",
    details:
      "UI/UX training covers user interviews, persona mapping, user flows, usability testing, information architecture, component libraries, auto-layout, responsive design tokens, and clickable prototypes in Figma — aimed at solving real product friction and building portfolio-ready case studies.",
    links: [
      { label: "UI/UX course", href: "/uiux.php" },
      { label: "Enquire", href: "/enquiry.php" },
    ],
  },
  {
    id: "course-graphic",
    title: "Graphic Designing",
    tags: [
      "graphic",
      "graphics",
      "brand",
      "logo",
      "photoshop",
      "illustrator",
      "indesign",
      "coreldraw",
      "packaging",
    ],
    summary:
      "Brand identity, typography, packaging, and print/digital campaigns with Adobe and CorelDRAW tools.",
    details:
      "Graphic design training deep-dives into Photoshop, Illustrator, InDesign, and CorelDRAW. Students learn visual hierarchy, typography, color harmony, logo construction, brand guidelines, brochures, flyers, packaging, and agency-style portfolio craft.",
    links: [
      { label: "Graphic Design course", href: "/gd.php" },
      { label: "Enquire", href: "/enquiry.php" },
    ],
  },
  {
    id: "course-web",
    title: "Web Design & Full-Stack",
    tags: [
      "web",
      "website",
      "html",
      "css",
      "javascript",
      "php",
      "mysql",
      "full stack",
      "fullstack",
      "frontend",
      "backend",
    ],
    summary:
      "From responsive HTML/CSS/JS sites to PHP/MySQL full-stack engineering and Figma-to-browser workflows.",
    details:
      "Web Design covers semantic HTML5, modern CSS (Grid/Flexbox), interactive JavaScript, and translating Figma mockups into fast SEO-friendly sites. Full-Stack Web Engineering adds backend PHP, MySQL schema design, authentication flows, secure forms, debugging habits, and version-controlled project workflows. There is also a combined Web & Graphic Designing master track.",
    links: [
      { label: "Web Design", href: "/webdesign.php" },
      { label: "Full-Stack", href: "/fullstack.php" },
      { label: "Web & Graphics", href: "/webgraphics.php" },
    ],
  },
  {
    id: "course-viscom",
    title: "Viscom & Mass Communication",
    tags: ["viscom", "mass communication", "media", "film", "editing", "green screen"],
    summary:
      "Studio add-on training for Viscom and Mass Media students: animation, VFX, editing, UI/UX, and graphics.",
    details:
      "Viscom & Mass Communication students can complement their degree with practical studio mastery in 3D animation, VFX compositing, cinema editing, UI/UX, and graphic design using production labs and green-screen workflows.",
    links: [
      { label: "Viscom training", href: "/viscom.php" },
      { label: "Enquire", href: "/enquiry.php" },
    ],
  },
  {
    id: "college-admissions",
    title: "College admissions",
    tags: [
      "admission",
      "admissions",
      "enroll",
      "enrol",
      "apply",
      "eligibility",
      "documents",
      "degree",
      "diploma",
      "bsc",
      "bfa",
      "mfa",
      "join",
    ],
    summary:
      "Undergraduate (10+2), postgraduate (relevant bachelor), and diploma admissions with counseling support.",
    details:
      "Adoro College offers Undergraduate Degree, Postgraduate Degree, and 3-Year Diploma programs. Typical UG/diploma eligibility is 10+2; postgraduate tracks need a relevant bachelor degree (for example B.Sc Animation for related PG). Prepare: admission form, 10th & 12th mark sheets, transfer/migration certificate where applicable, passport photos, and government ID. Lateral entry and flexible morning/evening/weekend batches are available through campus counseling.",
    links: [
      { label: "Admissions guide", href: "/adorocollege/admissions.php" },
      { label: "College home", href: "/adorocollege/" },
      { label: "Enquiry form", href: "/enquiry.php" },
    ],
  },
  {
    id: "contact",
    title: "Contact & campuses",
    tags: [
      "contact",
      "phone",
      "email",
      "address",
      "campus",
      "location",
      "coimbatore",
      "bangalore",
      "bengaluru",
      "peelamedu",
      "gandhipuram",
      "call",
      "reach",
    ],
    summary:
      "Main campus in Gandhipuram (Coimbatore), branch in Peelamedu, regional office in Jayanagar (Bangalore).",
    details:
      "Gandhipuram (main): 207, Srinivasa Perumal Complex, II Floor, 100 Feet Road, Coimbatore – 641012. Phone 0422-4370439, +91-9600488861, +91-9994877861. Email info@adoromultimedia.com. Peelamedu branch: 437-B, Vennila Building, Avinashi Road, Near Anjaneyar Temple, Coimbatore – 641004 (09043023449). Bangalore: IV Floor, Ramanna Military Hotel, Jayanagar 7th Block, Bengaluru – 560070 (08050888861 / bangalore@adoromultimedia.com). Online studio classes are also available.",
    links: [
      { label: "Contact page", href: "/contact.php" },
      { label: "Call Coimbatore", href: "tel:+914224370439" },
      { label: "Email", href: "mailto:info@adoromultimedia.com" },
    ],
  },
  {
    id: "hours",
    title: "Opening hours",
    tags: ["hours", "timing", "open", "closing", "schedule", "when open", "sunday"],
    summary: "Monday–Saturday 7:30 a.m–8:30 p.m; Sunday 9:00 a.m–1:00 p.m. Online classes by convenience.",
    details:
      "Campus opening hours are Monday to Saturday from 7:30 a.m to 8:30 p.m, and Sunday from 9:00 a.m to 1:00 p.m. Online classes can be scheduled at students’ convenience. Call 0422-4370439 to confirm batch timings for a specific course.",
    links: [{ label: "Contact", href: "/contact.php" }],
  },
  {
    id: "fees",
    title: "Fees & counselling",
    tags: ["fee", "fees", "cost", "price", "tuition", "affordable", "payment", "scholarship"],
    summary:
      "Fees vary by program; Adoro emphasizes affordable industry training — book free counselling for exact quotes.",
    details:
      "Published pages do not list a single flat fee because programs (Master Certificate, Degree, Diploma, add-on Viscom tracks) differ in duration and tools. Adoro’s stated objective is quality education at a universally accessible cost. For current fee structures, instalments, and batch offers, book a free counselling call or submit an enquiry.",
    links: [
      { label: "Book counselling", href: "/enquiry.php" },
      { label: "Call admissions", href: "tel:+914224370439" },
    ],
  },
  {
    id: "placement",
    title: "Placement cell",
    tags: ["placement", "job", "career", "internship", "portfolio", "interview", "hiring"],
    summary:
      "Placement cell helps with portfolio reviews, interview prep, and studio placement guidance.",
    details:
      "The Adoro Placement Cell supports students and alumni with job assistance across animation, design, and web teams. Have course details, joining date, demo/showreel status, and an updated CV ready. Production-house internships and live studio workflows are part of the career-launch pathway.",
    links: [
      { label: "Placement Cell", href: "/placement.php" },
      { label: "Student gallery", href: "/gallery.php" },
    ],
  },
  {
    id: "certificate",
    title: "Certificate verification",
    tags: ["certificate", "verify", "verification", "credential", "authenticity"],
    summary: "Use the online certificate verification page to check Adoro credentials.",
    details:
      "Graduates completing Degree and 3-Year Diploma programs carry recognized credentials associated with Adoro’s multimedia association affiliations. Certificate authenticity can be checked on the Certificate Verification page on the website.",
    links: [{ label: "Verify certificate", href: "/onlineverification.php" }],
  },
  {
    id: "recruitment",
    title: "Careers at Adoro",
    tags: ["recruit", "recruitment", "faculty", "hiring", "job opening", "work at adoro", "vacancy"],
    summary:
      "Adoro hires faculty, production artists, counselors, branch managers, and marketing roles.",
    details:
      "Open roles typically include Faculty (3D / VFX / UI-UX / Web), Production Artist, Student Counselor, Branch Manager, Marketing Executive, and Marketing Manager across Coimbatore and Bangalore. Applicants should share qualifications, multimedia background, preferred role, experience, and CV (max 12 MB).",
    links: [{ label: "Recruitment", href: "/recruit.php" }],
  },
  {
    id: "online",
    title: "Online learning",
    tags: ["online", "remote", "distance", "virtual", "from home"],
    summary: "Online studio classes are available in addition to Coimbatore and Bangalore campuses.",
    details:
      "Adoro runs Coimbatore, Bangalore, and Online studio options. Online classes can be arranged around student convenience. Speak with admissions to confirm which courses support online or hybrid batches.",
    links: [
      { label: "Enquire about online", href: "/enquiry.php" },
      { label: "Contact", href: "/contact.php" },
    ],
  },
  {
    id: "tools",
    title: "Software & tools taught",
    tags: ["software", "tools", "autodesk", "adobe", "figma", "after effects", "tech stack"],
    summary:
      "Students train on Maya, 3ds Max, After Effects, Figma, Photoshop, Illustrator, and full-stack web stacks.",
    details:
      "Core creative tools highlighted across Adoro programs include Autodesk Maya, 3ds Max, After Effects, Figma (UI/UX), Photoshop & Illustrator, plus HTML/CSS/JavaScript/PHP/MySQL for web engineering tracks.",
    links: [{ label: "Browse courses", href: "/course.php" }],
  },
];

export const QUICK_PROMPTS = [
  "What courses do you offer?",
  "How do I apply for admissions?",
  "Where is the Coimbatore campus?",
  "Tell me about 3D Animation",
  "What are your opening hours?",
  "How does placement work?",
] as const;
