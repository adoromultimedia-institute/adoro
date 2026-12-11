/**
 * Adoro AI Voice Agent — separate add-on for Adoro College of Multimedia.
 * Distinct from the floating chat widget: full-page, hands-free, Google TTS.
 */

export const VOICE_AGENT_META = {
  id: "adoro-voice-agent",
  name: "Adoro Voice Agent",
  shortName: "Voice Agent",
  institute: "Adoro College of Multimedia",
  tagline: "Speak with Adoro — courses, admissions & campuses",
  description:
    "Real-time Google-powered voice agent for Adoro College of Multimedia. Ask about courses, admissions, campuses, fees counselling, and placement — hands-free.",
  path: "/ai-voice-agent",
  phone: "0422-4370439",
  enquiryHref: "/enquiry.php",
  contactHref: "/contact.php",
  collegeHref: "/adorocollege/",
  /** Google prebuilt Gemini TTS voice (warm, clear counselor tone). */
  googleVoice: "Kore",
  stylePrompt:
    "Warm, clear Indian admissions counselor for a multimedia college. Friendly, concise, never robotic.",
} as const;

export type VoiceAgentStatus =
  | "idle"
  | "listening"
  | "thinking"
  | "speaking"
  | "error";
