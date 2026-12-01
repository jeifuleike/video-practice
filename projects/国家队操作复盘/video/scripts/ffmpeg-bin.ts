import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')

function findCompositorDir(): string | null {
  const direct = path.join(ROOT, 'node_modules', '@remotion', 'compositor-win32-x64-msvc')
  if (fs.existsSync(direct)) return direct
  const pnpmDir = path.join(ROOT, 'node_modules', '.pnpm')
  if (fs.existsSync(pnpmDir)) {
    for (const entry of fs.readdirSync(pnpmDir)) {
      if (entry.startsWith('@remotion+compositor-')) {
        const pkgName = entry.split('@')[1].replace('+', path.sep)
        const candidate = path.join(pnpmDir, entry, 'node_modules', '@' + pkgName)
        if (fs.existsSync(candidate)) return candidate
      }
    }
  }
  return null
}

function findTool(name: 'ffmpeg' | 'ffprobe'): string {
  try {
    execFileSync(name, ['-version'], { stdio: 'ignore' })
    return name
  } catch {
    // fallback to Remotion's bundled compositor binary
  }
  const dir = findCompositorDir()
  if (dir) {
    const exe = path.join(dir, process.platform === 'win32' ? `${name}.exe` : name)
    if (fs.existsSync(exe)) return exe
  }
  throw new Error(`${name} not found on PATH or in @remotion/compositor.`)
}

export const ffmpegBin = () => findTool('ffmpeg')
export const ffprobeBin = () => findTool('ffprobe')
