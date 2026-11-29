# pww-consult

Videoprojekt auf Basis von [Remotion](https://www.remotion.dev/).

## Befehle

```bash
npm install        # Abhängigkeiten installieren
npm run dev        # Remotion Studio im Browser starten
npm run render -- KartenRoute out/kartenroute.mp4   # Video rendern
npm run lint       # ESLint + TypeScript prüfen
npm run upgrade    # Remotion aktualisieren
```

## Komposition „KartenRoute“

Hochkant-Video (1080 × 1920, 30 fps, 5 s) im Stil einer 3D-Kartenroute: helle Stadt schräg von oben,
blaue Route vom Start zum Ziel, Nadel mit Zielschild und Infokarte.

Texte (Ziel, Zeit, Strecke, Stadtteile) sind `defaultProps` in `src/Root.tsx` und lassen sich im Studio ändern.

## Struktur

- `src/index.ts` – Einstiegspunkt, registriert die Root-Komponente
- `src/Root.tsx` – Komposition und Standardtexte
- `src/MapRoute/city.ts` – Stadt, Fluss, Häuser, Bäume und Route (deterministisch über `random()`)
- `src/MapRoute/camera.ts` – Kamerafahrt und Zeitplan als reine Funktion des Frames
- `src/MapRoute/Scene3D.tsx` – 3D-Szene mit `@remotion/three`
- `src/MapRoute/Overlay.tsx` – HTML-Ebene: Stadtteil-Namen, Nadel, Schild, Infokarte
- `public/` – statische Assets (Bilder, Audio, Fonts), per `staticFile()` nutzbar
- `remotion.config.ts` – CLI-Konfiguration (WebGL über ANGLE)
