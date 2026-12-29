import {Config} from '@remotion/cli/config';

// GitHub-runners hebben geen GPU. swangle rekent WebGL betrouwbaar op de processor.
Config.setChromiumOpenGlRenderer('swangle');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
