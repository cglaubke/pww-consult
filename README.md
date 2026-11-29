# pww-consult

Videoprojekt auf Basis von [Remotion](https://www.remotion.dev/).

## Befehle

```bash
npm install        # Abhängigkeiten installieren
npm run dev        # Remotion Studio im Browser starten
npm run render -- MyComp out/video.mp4   # Video rendern
npm run lint       # ESLint + TypeScript prüfen
npm run upgrade    # Remotion aktualisieren
```

## Struktur

- `src/index.ts` – Einstiegspunkt, registriert die Root-Komponente
- `src/Root.tsx` – Liste aller Kompositionen (Videos)
- `src/Composition.tsx` – die erste (leere) Komposition
- `public/` – statische Assets (Bilder, Audio, Fonts), per `staticFile()` nutzbar
- `remotion.config.ts` – CLI-Konfiguration
