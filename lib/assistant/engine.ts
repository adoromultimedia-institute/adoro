import {
  ASSISTANT_META,
  KNOWLEDGE,
  QUICK_PROMPTS,
  type KnowledgeEntry,
} from "./knowledge";

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type AssistantReply = {
  reply: string;
  links: { label: string; href: string }[];
  suggestions: string[];
  matchedIds: string[];
  source: "internal-knowledge";
};

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s/-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(text: string): string[] {
  return normalize(text)
    .split(" ")
    .filter((t) => t.length > 1);
}

function scoreEntry(query: string, tokens: string[], entry: KnowledgeEntry): number {
  const hay = normalize(`${entry.title} ${entry.tags.join(" ")} ${entry.summary} ${entry.details}`);
  let score = 0;

  for (const tag of entry.tags) {
    const t = normalize(tag);
    if (!t) continue;
    if (query.includes(t)) score += t.includes(" ") ? 14 : 10;
  }

  for (const token of tokens) {
    if (token.length < 3) continue;
    if (hay.includes(token)) score += 2;
    for (const tag of entry.tags) {
      if (normalize(tag).includes(token)) score += 3;
    }
  }

  // Light phrase boosts
  if (/3d|maya|vfx|animation/.test(query) && entry.id === "course-3d") score += 8;
  if (/ui\s*\/?\s*ux|figma|wireframe/.test(query) && entry.id === "course-uiux") score += 8;
  if (/graphic|logo|brand|photoshop|illustrator/.test(query) && entry.id === "course-graphic")
    score += 8;
  if (/full\s*-?\s*stack|php|mysql|javascript|html|css|web design/.test(query) && entry.id === "course-web")
    score += 8;
  if (/fee|fees|cost|price|tuition/.test(query) && entry.id === "fees") score += 12;
  if (/hour|timing|open|sunday|schedule/.test(query) && entry.id === "hours") score += 12;
  if (/place(ment)?|job|career|internship/.test(query) && entry.id === "placement") score += 10;
  if (/certificate|verify|verification/.test(query) && entry.id === "certificate") score += 12;
  if (/admission|enroll|enrol|apply|eligibility|document/.test(query) && entry.id === "college-admissions")
    score += 10;
  if (/contact|phone|email|address|campus|location|coimbatore|bangalore|bengaluru/.test(query) && entry.id === "contact")
    score += 10;
  if (/online|remote|from home/.test(query) && entry.id === "online") score += 10;
  if (/recruit|faculty|vacancy|work at/.test(query) && entry.id === "recruitment") score += 10;
  if (/tool|software|autodesk|adobe/.test(query) && entry.id === "tools") score += 8;
  if (/viscom|mass com|mass communication/.test(query) && entry.id === "course-viscom") score += 10;

  return score;
}

function isGreeting(query: string): boolean {
  return /^(hi|hello|hey|hii|hola|namaste|good (morning|afternoon|evening)|yo)\b/.test(query);
}

function isThanks(query: string): boolean {
  return /^(thanks|thank you|thx|ok thanks|cool thanks)\b/.test(query);
}

function isHelp(query: string): boolean {
  return /^(help|menu|options|what can you do)\b/.test(query) || query === "hi" || query === "hello";
}

function rankEntries(message: string): KnowledgeEntry[] {
  const query = normalize(message);
  const tokens = tokenize(message);
  return KNOWLEDGE.map((entry) => ({ entry, score: scoreEntry(query, tokens, entry) }))
    .filter((x) => x.score >= 8)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.entry);
}

function uniqueLinks(entries: KnowledgeEntry[]) {
  const seen = new Set<string>();
  const links: { label: string; href: string }[] = [];
  for (const entry of entries) {
    for (const link of entry.links ?? []) {
      if (seen.has(link.href)) continue;
      seen.add(link.href);
      links.push(link);
    }
  }
  return links.slice(0, 4);
}

function suggestionsFor(entries: KnowledgeEntry[]): string[] {
  if (entries.length === 0) return [...QUICK_PROMPTS.slice(0, 4)];
  const id = entries[0]?.id;
  const map: Record<string, string[]> = {
    "courses-overview": [
      "Tell me about 3D Animation",
      "Tell me about UI/UX",
      "How do I apply for admissions?",
    ],
    "course-3d": ["What tools will I learn?", "How does placement work?", "Book counselling"],
    "course-uiux": ["What courses do you offer?", "Where is the Coimbatore campus?", "How do I apply?"],
    "course-graphic": ["Tell me about Web Design", "What are the fees?", "Enquire about admissions"],
    "course-web": ["Tell me about Full-Stack", "Opening hours?", "Contact Bangalore campus"],
    "college-admissions": [
      "What documents do I need?",
      "Do you offer online classes?",
      "Where can I enquire?",
    ],
    contact: ["What are your opening hours?", "Do you have online classes?", "What courses do you offer?"],
    fees: ["Book free counselling", "What courses do you offer?", "Call admissions"],
    placement: ["Show student gallery path", "What courses help with jobs?", "Contact placement"],
    hours: ["Where is Gandhipuram campus?", "Can I study online?", "How do I enquire?"],
  };
  return map[id] ?? [...QUICK_PROMPTS.slice(0, 3)];
}

function composeFromEntries(entries: KnowledgeEntry[]): string {
  if (entries.length === 1) {
    const e = entries[0]!;
    return `${e.summary}\n\n${e.details}`;
  }
  const lead = entries
    .map((e, i) => `${i + 1}. ${e.title} — ${e.summary}`)
    .join("\n");
  const deep = entries[0]!;
  return `Here’s what matches your question:\n\n${lead}\n\nMore on ${deep.title}:\n${deep.details}`;
}

function fallbackReply(message: string): AssistantReply {
  return {
    reply: `I’m ${ASSISTANT_META.name}, Adoro’s free internal guide. I can help with courses, admissions, campuses, hours, placement, certificates, and careers — without any paid AI API.\n\nI didn’t find a precise match for “${message.trim().slice(0, 120)}”. Try one of the suggestions below, or ask about a course name (Maya, UI/UX, Full-Stack), a campus (Coimbatore / Bangalore), or admissions.`,
    links: [
      { label: "All courses", href: "/course.php" },
      { label: "Enquiry", href: "/enquiry.php" },
      { label: "Contact", href: "/contact.php" },
    ],
    suggestions: [...QUICK_PROMPTS.slice(0, 4)],
    matchedIds: [],
    source: "internal-knowledge",
  };
}

/** Pure in-process assistant — free forever, no network AI calls. */
export function generateAssistantReply(
  message: string,
  _history: ChatMessage[] = [],
): AssistantReply {
  const trimmed = message.trim();
  if (!trimmed) {
    return {
      reply: `Hi — I’m ${ASSISTANT_META.name}. Ask me about Adoro courses, admissions, campuses, fees counselling, placement, or opening hours.`,
      links: [
        { label: "Courses", href: "/course.php" },
        { label: "Enquiry", href: "/enquiry.php" },
      ],
      suggestions: [...QUICK_PROMPTS.slice(0, 4)],
      matchedIds: [],
      source: "internal-knowledge",
    };
  }

  const query = normalize(trimmed);

  if (isThanks(query)) {
    return {
      reply:
        "You’re welcome! If you need course guidance or campus details later, I’m here — free on this site forever.",
      links: [{ label: "Enquire", href: "/enquiry.php" }],
      suggestions: ["What courses do you offer?", "Where is the Coimbatore campus?"],
      matchedIds: [],
      source: "internal-knowledge",
    };
  }

  if (isGreeting(query) || isHelp(query)) {
    return {
      reply: `Hello! I’m ${ASSISTANT_META.name} — ${ASSISTANT_META.tagline}.\n\nI run entirely inside this Adoro site (no paid chatbot subscription). Ask in text or tap the mic for voice.\n\nI can help with:\n• Courses (3D/VFX, UI/UX, Graphic, Web, Viscom)\n• Admissions & documents\n• Coimbatore / Bangalore / Online campuses\n• Hours, placement, certificates, careers`,
      links: [
        { label: "Courses", href: "/course.php" },
        { label: "Admissions", href: "/adorocollege/admissions.php" },
        { label: "Contact", href: "/contact.php" },
      ],
      suggestions: [...QUICK_PROMPTS.slice(0, 4)],
      matchedIds: ["about"],
      source: "internal-knowledge",
    };
  }

  // Soft intent redirects phrased as actions
  if (/book (free )?counselling|enquire|inquiry|enquiry form/.test(query)) {
    return {
      reply:
        "You can start a course enquiry online or call admissions for free counselling. Share your name, preferred course, and campus (Coimbatore, Bangalore, or Online) for the fastest response.",
      links: [
        { label: "Enquiry form", href: "/enquiry.php" },
        { label: "Call 0422-4370439", href: "tel:+914224370439" },
        { label: "Email team", href: "mailto:info@adoromultimedia.com" },
      ],
      suggestions: ["What courses do you offer?", "What documents do I need?", "Opening hours?"],
      matchedIds: ["college-admissions", "contact"],
      source: "internal-knowledge",
    };
  }

  const matches = rankEntries(trimmed);
  if (matches.length === 0) return fallbackReply(trimmed);

  return {
    reply: composeFromEntries(matches),
    links: uniqueLinks(matches),
    suggestions: suggestionsFor(matches),
    matchedIds: matches.map((m) => m.id),
    source: "internal-knowledge",
  };
}

export function getAssistantBootstrap() {
  return {
    name: ASSISTANT_META.name,
    tagline: ASSISTANT_META.tagline,
    welcome: `Hi! I’m ${ASSISTANT_META.name}. Ask about courses, admissions, campuses, or tap the mic to talk.`,
    suggestions: [...QUICK_PROMPTS],
    source: "internal-knowledge" as const,
  };
}
