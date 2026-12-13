export type Lang = "en" | "ta"
export type Action = "location" | "obstacles" | "read" | "sos"
export type Command = Action | "color" | "guard-start" | "guard-stop" | "lang-en" | "lang-ta" | "repeat" | "stop" | "unknown"

type Bilingual = Record<Lang, string>

export const PHRASES = {
  greeting: {
    en: "I'm right here with you. I'm Oli, your friend. Do not fear at all—tap the big gold button and say location, obstacles, read, or SOS, and I'll guide you safely.",
    ta: "கவலைப்படாதீர்கள், நான் உங்களுடனேயே இருக்கிறேன். நான் உங்கள் ஒளி. தட்டிப் பேசுங்கள்: இடம், முன்னால் என்ன, எழுத்தைப் படி, அல்லது அவசர உதவி—நான் பாதுகாப்பாக வழிகாட்டுவேன்.",
  },
  switchedTa: {
    en: "மொழி தமிழுக்கு மாற்றப்பட்டது. கவலைப்படாதீர்கள், நான் உங்களுடனேயே இருக்கிறேன்.",
    ta: "மொழி தமிழுக்கு மாற்றப்பட்டது. கவலைப்படாதீர்கள், நான் உங்களுடனேயே இருக்கிறேன்.",
  },
  switchedEn: {
    en: "Switched to English. I'm right here with you, take your time.",
    ta: "Switched to English. I'm right here with you, take your time.",
  },
  notHeard: {
    en: "I didn't quite catch that. Please say location, obstacles, read, or SOS.",
    ta: "எனக்குப் புரியவில்லை. இடம், முன்னால் என்ன, படி, அல்லது உதவி என்று சொல்லுங்கள்.",
  },
  noMicSupport: {
    en: "Voice commands are not supported in this browser. Please use the four big buttons or keys one to four.",
    ta: "இந்த உலாவியில் குரல் கட்டளை இல்லை. நான்கு பெரிய பொத்தான்களை அல்லது ஒன்று முதல் நான்கு விசைகளைப் பயன்படுத்துங்கள்.",
  },
  micDenied: {
    en: "I can't hear you because microphone access is blocked. Please allow the microphone, or use keys one to four.",
    ta: "மைக்ரோஃபோன் அனுமதி இல்லாததால் கேட்க முடியவில்லை. அனுமதி கொடுங்கள், அல்லது ஒன்று முதல் நான்கு விசைகளைப் பயன்படுத்துங்கள்.",
  },
  locating: {
    en: "Finding where you are, one moment.",
    ta: "நீங்கள் இருக்கும் இடத்தைக் கண்டுபிடிக்கிறேன், ஒரு நிமிடம்.",
  },
  looking: {
    en: "Looking ahead for you.",
    ta: "உங்களுக்காக முன்னால் பார்க்கிறேன்.",
  },
  reading: {
    en: "Reading now, please hold steady.",
    ta: "படிக்கிறேன், அசையாமல் பிடியுங்கள்.",
  },
  locationDenied: {
    en: "I couldn't get your location. Please allow location access and make sure GPS is on, then try again.",
    ta: "உங்கள் இருப்பிடத்தைப் பெற முடியவில்லை. இருப்பிட அனுமதி கொடுத்து GPS-ஐ இயக்கிய பின் மீண்டும் முயலுங்கள்.",
  },
  cameraUnavailable: {
    en: "I can't see through the camera right now. Please allow camera access and try again.",
    ta: "இப்போது கேமரா மூலம் பார்க்க முடியவில்லை. கேமரா அனுமதி கொடுத்து மீண்டும் முயலுங்கள்.",
  },
  pathClear: {
    en: "The path ahead looks clear. I don't see any objects right now.",
    ta: "முன்னால் வழி தெளிவாக உள்ளது. இப்போது எந்தப் பொருளும் தெரியவில்லை.",
  },
  blurry: {
    en: "The text is blurry or not clear. Please hold steady in better light.",
    ta: "எழுத்து தெளிவாக இல்லை. நல்ல வெளிச்சத்தில் அசையாமல் பிடியுங்கள்.",
  },
  readPrefix: {
    en: "I read: ",
    ta: "இதில் எழுதியிருப்பது: ",
  },
  seePrefix: {
    en: "I see ",
    ta: "நான் பார்ப்பது: ",
  },
  visionFailed: {
    en: "Something went wrong while looking. Please try once more.",
    ta: "பார்க்கும்போது சிக்கல் ஏற்பட்டது. மீண்டும் ஒருமுறை முயலுங்கள்.",
  },
  sosStart: {
    en: "Stay calm, I'm right here with you. I'm getting your location so you can share it for help.",
    ta: "பதற்றப்படாதீர்கள், நான் உங்களுடனேயே இருக்கிறேன். உதவிக்காகப் பகிர உங்கள் இருப்பிடத்தைப் பெறுகிறேன்.",
  },
  sosNoLocation: {
    en: "I couldn't get your exact location, but help is still close. Press the red button to call 112, or the green button to message on WhatsApp.",
    ta: "சரியான இருப்பிடம் கிடைக்கவில்லை, ஆனாலும் உதவி அருகில் உள்ளது. 112 அழைக்க சிவப்பு பொத்தானை, வாட்ஸ்அப் செய்ய பச்சை பொத்தானை அழுத்துங்கள்.",
  },
  stopped: {
    en: "Okay, I've stopped.",
    ta: "சரி, நிறுத்திவிட்டேன்.",
  },
} satisfies Record<string, Bilingual>

export function sosReady(address: string, lang: Lang): string {
  return lang === "ta"
    ? `உங்கள் இருப்பிடம் தயார்: ${address}. பச்சை வாட்ஸ்அப் பொத்தானை அழுத்தி இருப்பிடத்தைப் பகிருங்கள், அல்லது சிவப்பு பொத்தானை அழுத்தி 112 அழையுங்கள். உதவி அருகில் உள்ளது.`
    : `Your location is ready: ${address}. Press the green WhatsApp button to share your live pin, or the red button to call 112. Help is close, you are not alone.`
}

export const UI = {
  tagline: { en: "Source of Illumination", ta: "பிரகாசத்தின் மூலம்" },
  zeroKey: { en: "Zero-Key Hybrid Mode", ta: "Zero-Key Hybrid Mode" },
  gemini: { en: "Gemini Enhanced Mode", ta: "Gemini Enhanced Mode" },
  start: { en: "Start Oli", ta: "ஒளியைத் தொடங்கு" },
  startHint: {
    en: "Tap anywhere on this button. Oli will ask for camera, microphone and location so it can guide you.",
    ta: "இந்த பொத்தானைத் தட்டுங்கள். வழிகாட்ட ஒளிக்கு கேமரா, மைக்ரோஃபோன், இருப்பிட அனுமதி தேவை.",
  },
  tapToSpeak: { en: "Tap to speak", ta: "தட்டிப் பேசுங்கள்" },
  holdSpace: { en: "or hold Spacebar", ta: "அல்லது Space விசையை அழுத்திப் பிடியுங்கள்" },
  listening: { en: "Listening…", ta: "கேட்கிறேன்…" },
  thinking: { en: "Working on it…", ta: "செய்கிறேன்…" },
  speaking: { en: "Speaking…", ta: "பேசுகிறேன்…" },
  oliSays: { en: "OLI SAYS", ta: "ஒளி சொல்கிறது" },
  youSaid: { en: "You said", ta: "நீங்கள் சொன்னது" },
  repeat: { en: "Repeat", ta: "மீண்டும்" },
  stopVoice: { en: "Stop voice", ta: "குரலை நிறுத்து" },
  cameraLabel: { en: "Camera view", ta: "கேமரா காட்சி" },
  cameraOff: { en: "Camera not available", ta: "கேமரா கிடைக்கவில்லை" },
  whatsapp: { en: "WhatsApp Live Pin", ta: "வாட்ஸ்அப் இருப்பிடம்" },
  call112: { en: "Call 112", ta: "112 அழை" },
  sosTitle: { en: "Emergency help", ta: "அவசர உதவி" },
  close: { en: "Close", ta: "மூடு" },
  shortcuts: {
    en: "Keys: M or Space to speak · 1 to 4 for actions · Escape to stop",
    ta: "விசைகள்: பேச M அல்லது Space · செயல்களுக்கு 1–4 · நிறுத்த Escape",
  },
} satisfies Record<string, Bilingual>

export const ACTIONS: { id: Action; key: string; label: Bilingual; hint: Bilingual }[] = [
  {
    id: "location",
    key: "1",
    label: { en: "Where am I?", ta: "நான் எங்கே?" },
    hint: { en: "Speak my street and area", ta: "தெரு, பகுதியைச் சொல்" },
  },
  {
    id: "obstacles",
    key: "2",
    label: { en: "What's ahead?", ta: "முன்னால் என்ன?" },
    hint: { en: "Find objects in my path", ta: "வழியில் உள்ளவற்றைக் காண்" },
  },
  {
    id: "read",
    key: "3",
    label: { en: "Read text", ta: "எழுத்தைப் படி" },
    hint: { en: "Read signs, labels, letters", ta: "பலகை, லேபிள் படி" },
  },
  {
    id: "sos",
    key: "4",
    label: { en: "Emergency SOS", ta: "அவசர உதவி" },
    hint: { en: "Share location, call 112", ta: "இருப்பிடம் பகிர், 112 அழை" },
  },
]

const COMMAND_KEYWORDS: [Command, string[]][] = [
  ["lang-ta", ["switch to tamil", "speak tamil", "tamil", "தமிழ் மாற்று", "தமிழ்", "டமில்"]],
  ["lang-en", ["switch to english", "speak english", "english", "ஆங்கிலம்", "இங்கிலீஷ்", "இங்கிலிஷ்"]],
  ["guard-stop", ["stop guard", "stop walking", "நிறுத்து"]],
  ["guard-start", ["watch my path", "walking mode", "guard mode", "பாதை கவனம்", "நடை முறை"]],
  ["sos", ["emergency", "sos", "s o s", "save me", "help me", "i am lost", "அவசர உதவி", "காப்பாற்றுங்கள்", "உதவி வேண்டும்", "அவசரம்", "உதவி"]],
  ["stop", ["stop", "quiet"]],
  ["repeat", ["repeat", "again", "மீண்டும்", "திரும்ப"]],
  ["color", ["what color", "what colour", "color", "colour", "என்ன நிறம்"]],
  ["obstacles", ["what's ahead", "whats ahead", "what is ahead", "obstacle", "ahead", "front", "look", "முன்னால் என்ன", "முன்னால்", "தடை"]],
  ["read", ["read text", "read", "text", "sign", "எழுத்தைப் படி", "எழுத்து", "படி"]],
  ["location", ["where am i", "location", "where", "address", "நான் எங்கே", "எங்கே", "இடம்"]],
]

export function parseCommand(transcript: string): Command {
  const text = ` ${transcript.toLowerCase().replace(/[.,!?;:]/g, " ").replace(/\s+/g, " ").trim()} `
  for (const [command, keywords] of COMMAND_KEYWORDS) {
    for (const keyword of keywords) {
      const isLatin = /^[a-z' ]+$/.test(keyword)
      if (isLatin ? text.includes(` ${keyword} `) || text.includes(` ${keyword}s `) : text.includes(keyword)) {
        return command
      }
    }
  }
  return "unknown"
}

const OBJECT_NAMES_TA: Record<string, string> = {
  person: "நபர்",
  chair: "நாற்காலி",
  "dining table": "மேசை",
  table: "மேசை",
  bottle: "பாட்டில்",
  "cell phone": "கைபேசி",
  laptop: "மடிக்கணினி",
  bag: "பை",
  handbag: "கைப்பை",
  backpack: "முதுகுப் பை",
  suitcase: "பெட்டி",
  bed: "படுக்கை",
  car: "கார்",
  motorcycle: "இருசக்கர வாகனம்",
  bicycle: "மிதிவண்டி",
  bus: "பேருந்து",
  truck: "லாரி",
  dog: "நாய்",
  cat: "பூனை",
  cow: "பசு",
  cup: "கோப்பை",
  couch: "சோபா",
  tv: "தொலைக்காட்சி",
  bench: "இருக்கை",
  "potted plant": "செடி",
  umbrella: "குடை",
  "traffic light": "போக்குவரத்து விளக்கு",
  "stop sign": "நிறுத்தக் குறி",
  "fire hydrant": "தீயணைப்புக் குழாய்",
  toilet: "கழிப்பறை",
  refrigerator: "குளிர்சாதனப் பெட்டி",
  book: "புத்தகம்",
  clock: "கடிகாரம்",
}

export function objectName(name: string, lang: Lang): string {
  return lang === "ta" ? (OBJECT_NAMES_TA[name] ?? name) : name
}

export type HorizontalPosition = "left" | "center" | "right"

const POSITION_PHRASES: Record<HorizontalPosition, Bilingual> = {
  left: { en: "on your left", ta: "உங்கள் இடதுபுறம்" },
  center: { en: "straight ahead", ta: "நேராக முன்னால்" },
  right: { en: "on your right", ta: "உங்கள் வலதுபுறம்" },
}

export function positionPhrase(position: HorizontalPosition, lang: Lang): string {
  return POSITION_PHRASES[position][lang]
}

export function closePhrase(lang: Lang): string {
  return lang === "ta" ? "மிக அருகில்" : "very close"
}
