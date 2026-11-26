import { spawn } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const reportDir = path.join(root, 'lighthouse-reports')
const baseUrl = process.env.LIGHTHOUSE_BASE_URL ?? 'http://127.0.0.1:4174'
const lighthouseCli = path.join(root, 'node_modules/lighthouse/cli/index.js')
const viteCli = path.join(root, 'node_modules/vite/bin/vite.js')
const config = {
  categories: ['performance', 'accessibility', 'best-practices', 'seo'],
  pages: { home: '/', nftDetail: '/nft/kurio-001' },
  profiles: ['mobile', 'desktop'],
  repetitions: 3,
  throttlingMethod: 'simulate',
  chromeFlags: '--headless --no-sandbox',
}

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: root, stdio: 'inherit', ...options })
    child.once('error', reject)
    child.once('exit', (code) => code === 0 ? resolve() : reject(new Error(`${command} terminou com código ${code}`)))
  })
}

async function medianPreviewReady(url) {
  const deadline = Date.now() + 60_000
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url)
      if (response.ok) return
    } catch {
      // The preview server is still starting.
    }
    await sleep(500)
  }
  throw new Error(`Preview não respondeu em ${url}`)
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

await mkdir(reportDir, { recursive: true })
let preview
let shouldStopPreview = false
if (!process.env.LIGHTHOUSE_BASE_URL) {
  preview = spawn(process.execPath, [viteCli, 'preview', '--host', '127.0.0.1', '--port', '4174', '--strictPort'], { cwd: root, stdio: 'inherit' })
  shouldStopPreview = true
}

try {
  await medianPreviewReady(baseUrl)
  const results = []
  for (const [pageName, route] of Object.entries(config.pages)) {
    for (const profile of config.profiles) {
      for (let runNumber = 1; runNumber <= config.repetitions; runNumber += 1) {
        const outputBase = path.join(reportDir, `${pageName}-${profile}-${runNumber}`)
        const profileArgs = profile === 'desktop' ? ['--preset=desktop'] : ['--form-factor=mobile']
        await run(process.execPath, [
          lighthouseCli,
          `${baseUrl}${route}`,
          ...profileArgs,
          `--only-categories=${config.categories.join(',')}`,
          `--throttling-method=${config.throttlingMethod}`,
          `--chrome-flags=${config.chromeFlags}`,
          '--output=html,json',
          `--output-path=${outputBase}`,
          '--quiet',
        ])
        const report = JSON.parse(await readFile(`${outputBase}.report.json`, 'utf8'))
        const audits = report.audits
        results.push({
          page: pageName,
          profile,
          run: runNumber,
          reportHtml: path.relative(root, `${outputBase}.report.html`),
          reportJson: path.relative(root, `${outputBase}.report.json`),
          scores: Object.fromEntries(config.categories.map((category) => [category, report.categories[category].score * 100])),
          metrics: {
            lcpMs: audits['largest-contentful-paint'].numericValue,
            cls: audits['cumulative-layout-shift'].numericValue,
            tbtMs: audits['total-blocking-time'].numericValue,
          },
          environment: { lighthouseVersion: report.lighthouseVersion, chromeVersion: report.userAgent },
        })
      }
    }
  }

  const medians = {}
  for (const page of Object.keys(config.pages)) {
    for (const profile of config.profiles) {
      const key = `${page}-${profile}`
      const runs = results.filter((result) => result.page === page && result.profile === profile)
      medians[key] = {
        scores: Object.fromEntries(config.categories.map((category) => [category, median(runs.map((result) => result.scores[category]))])),
        metrics: {
          lcpMs: median(runs.map((result) => result.metrics.lcpMs)),
          cls: median(runs.map((result) => result.metrics.cls)),
          tbtMs: median(runs.map((result) => result.metrics.tbtMs)),
        },
      }
    }
  }
  const summary = {
    generatedAt: new Date().toISOString(),
    baseUrl,
    config,
    nodeVersion: process.version,
    environment: {
      platform: `${process.platform}-${process.arch}`,
      cpu: os.cpus()[0]?.model ?? 'unknown',
      cpuCount: os.cpus().length,
      memoryGiB: Number((os.totalmem() / 1024 ** 3).toFixed(1)),
    },
    medians,
    runs: results,
  }
  await writeFile(path.join(reportDir, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`)
  console.log(`Lighthouse reports saved to ${path.relative(root, reportDir)}`)
  console.log(JSON.stringify(medians, null, 2))
} finally {
  if (shouldStopPreview && preview && !preview.killed) preview.kill('SIGTERM')
}
