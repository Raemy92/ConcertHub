#!/usr/bin/env node
// Collects raw dependency / runtime / supply-chain facts for the
// /dependency-check skill and prints them as one JSON document.
// Read-only: never installs, updates or writes anything.
//
// Usage: node .claude/skills/dependency-check/collect.mjs [--out <full-report.json>]
// Run it from the repo root. stdout gets a compact JSON summary; --out gets
// the full report (advisory details, raw ranges, homepages).

import { exec } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()

function run(cmd, cwd = root, timeout = 180_000) {
  return new Promise((done) => {
    exec(
      cmd,
      { cwd, timeout, maxBuffer: 64 * 1024 * 1024, windowsHide: true },
      (error, stdout, stderr) => {
        done({
          code: error ? (error.code ?? 1) : 0,
          stdout: stdout.trim(),
          stderr: stderr.trim()
        })
      }
    )
  })
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch {
    return null
  }
}

function readText(path) {
  try {
    return readFileSync(path, 'utf8')
  } catch {
    return null
  }
}

function parseJsonOutput(res) {
  try {
    return res.stdout ? JSON.parse(res.stdout) : null
  } catch {
    return null
  }
}

const major = (v) => {
  const m = /^(\d+)\./.exec(String(v ?? '').replace(/^[^\d]*/, ''))
  return m ? Number(m[1]) : null
}
const minor = (v) => {
  const m = /^\d+\.(\d+)\./.exec(String(v ?? '').replace(/^[^\d]*/, ''))
  return m ? Number(m[1]) : null
}

function bumpKind(from, to) {
  if (!from || !to || from === to) return 'none'
  if (major(from) !== major(to)) return 'major'
  // 0.x: a minor bump is breaking by semver convention
  if (major(from) === 0 && minor(from) !== minor(to)) return 'major (0.x minor)'
  if (minor(from) !== minor(to)) return 'minor'
  return 'patch'
}

async function pool(items, size, fn) {
  const out = []
  let i = 0
  const workers = Array.from({ length: size }, async () => {
    while (i < items.length) {
      const idx = i++
      out[idx] = await fn(items[idx])
    }
  })
  await Promise.all(workers)
  return out
}

// ---------- package directories ----------

const packageDirs = ['.']
for (const entry of readdirSync(root, { withFileTypes: true })) {
  if (
    !entry.isDirectory() ||
    entry.name.startsWith('.') ||
    entry.name === 'node_modules'
  )
    continue
  if (existsSync(join(root, entry.name, 'package.json')))
    packageDirs.push(entry.name)
}

function summariseAudit(json) {
  if (!json) return null
  if (json.error) return { error: json.error.summary ?? json.error }
  const vulns = Object.values(json.vulnerabilities ?? {}).map((v) => ({
    name: v.name,
    severity: v.severity,
    isDirect: v.isDirect,
    range: v.range,
    fixAvailable: v.fixAvailable,
    advisories: (v.via ?? [])
      .filter((x) => typeof x === 'object')
      .map((x) => ({
        title: x.title,
        url: x.url,
        severity: x.severity,
        range: x.range
      })),
    viaPackages: (v.via ?? []).filter((x) => typeof x === 'string')
  }))
  return {
    counts: json.metadata?.vulnerabilities ?? null,
    vulnerabilities: vulns
  }
}

async function inspectPackage(dir) {
  const cwd = join(root, dir)
  const pkg = readJson(join(cwd, 'package.json')) ?? {}
  const hasLock = existsSync(join(cwd, 'package-lock.json'))
  const hasModules = existsSync(join(cwd, 'node_modules'))
  const deps = pkg.dependencies ?? {}
  const devDeps = pkg.devDependencies ?? {}

  const result = {
    dir,
    name: pkg.name,
    engines: pkg.engines ?? null,
    hasLockfile: hasLock,
    hasNodeModules: hasModules,
    lockfileVersion: hasLock
      ? readJson(join(cwd, 'package-lock.json'))?.lockfileVersion
      : null
  }
  if (!hasLock) {
    result.note = 'no package-lock.json: audit/outdated skipped'
    return result
  }

  const [auditAll, auditProd, outdated, signatures, ls, scripts] =
    await Promise.all([
      run('npm audit --json', cwd),
      run('npm audit --omit=dev --json', cwd),
      hasModules
        ? run('npm outdated --json --long', cwd)
        : Promise.resolve(null),
      hasModules ? run('npm audit signatures', cwd) : Promise.resolve(null),
      hasModules ? run('npm ls --depth=0 --json', cwd) : Promise.resolve(null),
      // npm >= 11.20: dependency install scripts not yet approved/denied in allowScripts
      hasModules ? run('npm install-scripts ls', cwd) : Promise.resolve(null)
    ])

  result.audit = summariseAudit(parseJsonOutput(auditAll))
  const prod = summariseAudit(parseJsonOutput(auditProd))
  result.auditProdOnly = prod
    ? { counts: prod.counts, names: prod.vulnerabilities.map((v) => v.name) }
    : null

  const installed = parseJsonOutput(ls)?.dependencies ?? {}
  result.lsProblems = parseJsonOutput(ls)?.problems ?? []
  result.allowScripts = pkg.allowScripts ?? null
  result.unreviewedInstallScripts = scripts
    ? scripts.code === 0 || /unreviewed|allowScripts/.test(scripts.stdout)
      ? (scripts.stdout.match(/^s+S+@S+ (.+)$/gm) ?? []).map((l) => l.trim())
      : 'npm install-scripts not supported by this npm version'
    : null

  const outdatedJson = outdated ? (parseJsonOutput(outdated) ?? {}) : {}
  result.outdated = Object.entries(outdatedJson).map(([name, o]) => ({
    name,
    type:
      name in deps
        ? 'prod'
        : name in devDeps
          ? 'dev'
          : (o.type ?? 'transitive'),
    declared: deps[name] ?? devDeps[name] ?? null,
    current: o.current ?? null,
    wanted: o.wanted,
    latest: o.latest,
    toWanted: bumpKind(o.current, o.wanted),
    toLatest: bumpKind(o.current, o.latest),
    homepage: o.homepage ?? null
  }))

  // Deprecation status of every direct dependency at its installed version.
  const direct = Object.keys({ ...deps, ...devDeps })
  const deprecated = await pool(direct, 8, async (name) => {
    const version = installed[name]?.version
    if (!version) return null
    const res = await run(
      `npm view "${name}@${version}" deprecated --json`,
      cwd,
      60_000
    )
    const msg = parseJsonOutput(res)
    return msg ? { name, version, message: msg } : null
  })
  result.deprecatedDirect = deprecated.filter(Boolean)

  if (signatures) {
    const sigText = `${signatures.stdout}
${signatures.stderr}`
    result.auditSignatures = {
      exitCode: signatures.code,
      // FETCH_ERROR = registry/network problem while fetching keys or
      // attestations, NOT an invalid signature. Retry before escalating.
      status:
        signatures.code === 0
          ? 'ok'
          : /FETCH_ERROR|ETIMEDOUT|ECONNRESET|EAI_AGAIN/.test(sigText)
            ? 'fetch-error'
            : 'signature-problem',
      output: (signatures.stdout || signatures.stderr)
        .split('\n')
        .slice(0, 20)
        .join('\n')
    }
  }
  return result
}

// ---------- runtime / Node versions ----------

async function nodeRuntime() {
  const firebase = readJson(join(root, 'firebase.json'))
  const fnConfigs = [firebase?.functions ?? []].flat()
  const workflows = []
  const wfDir = join(root, '.github', 'workflows')
  if (existsSync(wfDir)) {
    for (const f of readdirSync(wfDir).filter((f) => /\.ya?ml$/.test(f))) {
      const text = readText(join(wfDir, f)) ?? ''
      workflows.push({
        file: `.github/workflows/${f}`,
        nodeVersions: [
          ...text.matchAll(/node-version:\s*['"]?([^'"\n]+)['"]?/g)
        ].map((m) => m[1].trim()),
        actions: [...text.matchAll(/uses:\s*([^\s#]+)/g)].map((m) => m[1])
      })
    }
  }

  const [npmVersion, firebaseCli] = await Promise.all([
    run('npm -v'),
    run('npx --no-install firebase --version')
  ])

  let schedule = null
  let scheduleError = null
  try {
    const res = await fetch(
      'https://raw.githubusercontent.com/nodejs/Release/main/schedule.json',
      {
        signal: AbortSignal.timeout(15_000)
      }
    )
    const raw = await res.json()
    const today = new Date().toISOString().slice(0, 10)
    schedule = Object.entries(raw)
      .filter(([, s]) => s.end >= today)
      .map(([version, s]) => ({
        version,
        start: s.start,
        lts: s.lts ?? null,
        maintenance: s.maintenance ?? null,
        end: s.end,
        status:
          s.start > today
            ? 'unreleased'
            : s.maintenance && s.maintenance <= today
              ? 'maintenance-lts'
              : s.lts && s.lts <= today
                ? 'active-lts'
                : 'current'
      }))
  } catch (e) {
    scheduleError = String(e)
  }

  return {
    today: new Date().toISOString().slice(0, 10),
    localNode: process.version,
    localNpm: npmVersion.stdout,
    firebaseCli:
      firebaseCli.code === 0
        ? firebaseCli.stdout
        : 'not installed locally (npx --no-install failed)',
    nvmrc: readText(join(root, '.nvmrc'))?.trim() ?? null,
    nodeVersionFile: readText(join(root, '.node-version'))?.trim() ?? null,
    firebaseFunctionsRuntime: fnConfigs.map((c) => ({
      source: c.source,
      runtime: c.runtime ?? null
    })),
    workflows,
    nodeReleaseSchedule: schedule,
    nodeReleaseScheduleError: scheduleError
  }
}

// ---------- repo hygiene ----------

function hygiene() {
  const gh = join(root, '.github')
  const npmrc = readText(join(root, '.npmrc'))
  return {
    dependabot:
      existsSync(join(gh, 'dependabot.yml')) ||
      existsSync(join(gh, 'dependabot.yaml')),
    renovate: [
      'renovate.json',
      '.renovaterc',
      '.renovaterc.json',
      '.github/renovate.json'
    ].some((f) => existsSync(join(root, f))),
    npmrc
  }
}

// Compact view for stdout: one entry per vulnerable package, no duplicated
// advisory bodies. The full report goes to --out for drilling down.
function compact(pkg) {
  if (!pkg.audit?.vulnerabilities) return pkg
  const prodNames = new Set(pkg.auditProdOnly?.names ?? [])
  const fix = (f) =>
    f === true
      ? 'npm audit fix'
      : f === false
        ? 'none'
        : `${f.name}@${f.version}${f.isSemVerMajor ? ' (MAJOR)' : ''}`
  return {
    ...pkg,
    audit: {
      counts: pkg.audit.counts,
      vulnerabilities: pkg.audit.vulnerabilities.map((v) => ({
        name: v.name,
        severity: v.severity,
        direct: v.isDirect,
        prod: prodNames.has(v.name),
        fix: fix(v.fixAvailable),
        ghsa: v.advisories.map((a) => a.url?.split('/').pop()).filter(Boolean),
        title:
          v.advisories[0]?.title?.slice(0, 110) ??
          `via ${v.viaPackages.join(', ')}`
      }))
    },
    auditProdOnly: pkg.auditProdOnly?.counts ?? null,
    outdated: pkg.outdated?.map(({ homepage: _h, ...o }) => o)
  }
}

const outIdx = process.argv.indexOf('--out')
const outFile = outIdx > -1 ? process.argv[outIdx + 1] : null

const [runtime, ...packages] = await Promise.all([
  nodeRuntime(),
  ...packageDirs.map(inspectPackage)
])
const trackedEnv = await run(
  'git ls-files -- "environments/*" ".env*" "**/.env*"'
)
const report = {
  root,
  runtime,
  packages,
  hygiene: {
    ...hygiene(),
    trackedEnvFiles: trackedEnv.stdout.split('\n').filter(Boolean)
  }
}

if (outFile) writeFileSync(outFile, JSON.stringify(report, null, 2))
console.log(
  JSON.stringify({
    ...report,
    packages: packages.map(compact),
    fullReport: outFile
  })
)
