// Remotion-Konfiguration. Gilt nur für CLI-Befehle (studio, render),
// nicht für serverseitiges Rendern über die Node-APIs.
// Alle Optionen: https://remotion.dev/docs/config

import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
// WebGL für @remotion/three
Config.setChromiumOpenGlRenderer("angle");
