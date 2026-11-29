# Explosionsansicht – Mikrofon, zerlegt

Remotion-Video, 1080 × 1920, 30 fps, 150 Frames. 3D über `@remotion/three`, Geometrie komplett aus three.js-Grundformen.

```bash
npm install
npm run studio   # Vorschau
npm run stills   # Frames 15, 30, 45, 60, 120 → out/
npm run render   # → out/explosion.mp4
```

- `src/layout.ts`: Teile, Explosion, Schweben, Kamera und Projektion (rein frame-basiert, wird von 3D und Beschriftung gemeinsam genutzt)
- `src/Parts.tsx`: die fünf Bauteile
- `src/materials.ts`: matte Materialien, gebürstete Textur, Spiegelungs-Shader
- `src/Explosion.tsx`: Szene, Licht, Beschriftungen, Titel

Hinweis: `remotion.config.ts` nutzt das vorinstallierte Chromium unter `/opt/pw-browsers` und rendert mit Concurrency 1. Mit 2 parallelen Tabs gab es in dieser Umgebung vereinzelt kaputte Screenshots. Lokal ggf. `setBrowserExecutable` entfernen.
