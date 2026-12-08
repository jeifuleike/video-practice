import { Config } from '@remotion/cli/config'
import { webpackOverride } from './webpack-override'

Config.setVideoImageFormat('png')
Config.setColorSpace('bt709')
Config.setPixelFormat('yuv420p')
Config.overrideWebpackConfig(webpackOverride)
