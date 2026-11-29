# Oli — Source of Illumination (ஒளி — பிரகாசத்தின் மூலம்)

**Theme:** Everyday Access for All | **Event:** Build for Bharat — Round 2

Oli is a bilingual (**Tamil & English**) voice-first daily companion built for blind and visually impaired citizens in India. Designed around one large central microphone button and four core voice or single-key actions, Oli removes visual menus, typing, and English-only barriers—guiding users with a warm, reassuring Indian female neural voice (`en-IN-NeerjaNeural` & `ta-IN-PallaviNeural`).

---

## Quick Start with Docker (Zero API Keys Required)

```bash
docker compose up --build
```

Open **http://localhost:3000** in your browser. No `.env` file or secret API keys are needed to boot and use all features.

### Local Development Startup

```bash
npm install
npm run build && npm start
```

---

## Core Voice-First Operations

1. **Where am I? (`நான் எங்கே?` | Key `1`):** Live GPS + OpenStreetMap Nominatim reverse geocoding spoken in Tamil or English.
2. **What's ahead? (`முன்னால் என்ன?` | Key `2`):** Un-mirrored 1080p camera capture with real-time object and obstacle guidance (`left`, `straight ahead`, `right`).
3. **Read text (`எழுத்தைப் படி` | Key `3`):** Reads printed signs, labels, and documents aloud—warning gently when blurry or low-light instead of guessing.
4. **Emergency SOS (`அவசர உதவி` | Key `4`):** Plays a 3-beep alert tone, speaks the live street address, and provides one-tap **WhatsApp live Google Maps pin sharing** plus **direct `112` emergency calling**.

---

## Zero-Key Hybrid Architecture

- **100% Functional Offline / Zero-Key Mode:** Runs out-of-the-box with zero secret keys using in-browser **TensorFlow.js COCO-SSD** (object detection), **Tesseract.js (`tam+eng`)** OCR with `1.3x` contrast preprocessing, browser GPS, and Web Speech recognition.
- **Optional Cloud Upgrade:** Automatically upgrades to **Gemini 2.5 Flash** (when `GEMINI_API_KEY` is set) and **Wispr Flow Voice API** (when `WISPR_API_KEY` is set).

---

## Project Links

- **Live App:** https://oli-source-of-illumination-red.vercel.app
- **Demo Video (< 3 mins):** https://youtu.be/SmkJAHqZliU?si=Z464mqP02nfcBHPU
