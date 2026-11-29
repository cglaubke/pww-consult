import {Config} from '@remotion/cli/config';

Config.setVideoImageFormat('png');
Config.setChromiumOpenGlRenderer('swangle');
Config.setConcurrency(1);
Config.setBrowserExecutable('/opt/pw-browsers/chromium');
