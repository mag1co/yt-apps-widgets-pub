import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { basename, dirname, extname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const GENERATOR_DIR = dirname(fileURLToPath(import.meta.url))
const ROOT = process.argv[2] ? resolve(process.argv[2]) : resolve(GENERATOR_DIR, '..')
const DOCS_DIR = join(ROOT, '.site-docs')
const REPOSITORY = process.env.GITHUB_REPOSITORY || 'mag1co/yt-apps-widgets-pub'
const REPOSITORY_NAME = REPOSITORY.split('/').at(-1)
const EXCLUDED_APPS = new Set(['adv-wkreporter'])
const TEXT_FILES = new Set(['LICENSE', 'NOTICE', 'PRIVACY'])
const MARKETPLACE_FILE = join(ROOT, '.site-generator', 'marketplace.json')
const MARKETPLACE_IDS = existsSync(MARKETPLACE_FILE) ? JSON.parse(readFileSync(MARKETPLACE_FILE, 'utf8')) : {}
const PAGE_ORDER = {
  'index.md': 0,
  'HOW_TO_USE.md': 10,
  'SETUP_S3_STORAGE.md': 20,
  'SETUP_CORS.md': 21,
  'CHANGELOG.md': 30,
  'EULA.md': 40,
  'THIRD_PARTY_NOTICES.md': 50,
}

function pageTitle(path) {
  const heading = readFileSync(path, 'utf8').split('\n').find(line => line.startsWith('# '))
  if (heading) return heading.slice(2).trim()
  return basename(path, extname(path)).replaceAll('_', ' ').replace(/\b\w/g, char => char.toUpperCase())
}

function appTitle(path) {
  return pageTitle(path).split(' — ', 1)[0].split(' for YouTrack', 1)[0]
}

function pageDescription(path) {
  const lines = readFileSync(path, 'utf8').split('\n')
  const heading = lines.findIndex(line => line.startsWith('# '))
  return lines.slice(heading + 1).find(line => line.trim() && !line.startsWith('>'))?.trim() || ''
}

function generationNames(appDir) {
  return readdirSync(appDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && existsSync(join(appDir, entry.name, 'README.md')))
    .map(entry => entry.name)
    .sort()
}

function appDescription(appDir) {
  const generations = generationNames(appDir)
  const overview = generations.length
    ? join(appDir, generations.at(-1), 'README.md')
    : join(appDir, 'README.md')
  return pageDescription(overview)
}

function rewriteLinks(text) {
  return text
    .replace(/(\]\()([^\)\s]*)README\.md(?=[\)#])/g, '$1$2index.md')
    .replace(/(\]\()((?:\.\/|\.\.\/)[^\)\s]*\/)(?=[\)#])/g, '$1$2index.md')
    .replace(/(\]\()(\.\/)?(LICENSE|NOTICE|PRIVACY)(?=[\)#])/g, '$1$2$3.txt')
}

function rewriteHtmlLinks(text) {
  return text
    .replace(/(href=["'])([^"']*?)README\.md(?=([?#][^"']*)?["'])/gi, '$1$2index.html')
    .replace(/(href=["'])([^"']*?)\.md(?=([?#][^"']*)?["'])/gi, '$1$2.html')
}

function removeMissingMarkdownGuideLinks(text) {
  return text.split('\n')
    .filter(line => !/\[[^\]]*\]\((?:\.\/|\.\.\/)*HOW_TO_USE\.md(?:#[^)]+)?\)/.test(line))
    .join('\n')
}

function removeMissingHtmlGuideLinks(text) {
  return text.replace(/<p\b[^>]*>[^\n]*href=["'][^"']*HOW_TO_USE\.html(?:[?#][^"']*)?["'][^\n]*<\/p>\s*/gi, '')
}

function appendMarketplaceFooter(content, source, html = false) {
  const id = MARKETPLACE_IDS[relative(ROOT, source).split(sep)[0]]
  if (!id) return content
  const url = `https://plugins.jetbrains.com/plugin/${id}`
  if (html) {
    const paragraph = `<p><a href="${url}">JetBrains Marketplace</a> · <a href="${url}/reviews">Leave a review</a></p>`
    if (content.includes('</body>')) return content.replace('</body>', `${paragraph}\n</body>`)
    return `${content.trimEnd()}\n${paragraph}\n`
  }
  return `${content.trimEnd()}\n\n---\n\n[JetBrains Marketplace](${url}) · [Leave a review](${url}/reviews)\n`
}

function copyDocument(source, destination) {
  mkdirSync(dirname(destination), { recursive: true })
  const hasGuide = existsSync(join(dirname(source), 'HOW_TO_USE.md'))
  if (extname(source).toLowerCase() !== '.md') {
    if (!extname(source) && TEXT_FILES.has(basename(source))) destination += '.txt'
    const publicDestination = join(DOCS_DIR, 'public', relative(DOCS_DIR, destination))
    mkdirSync(dirname(publicDestination), { recursive: true })
    if (extname(source).toLowerCase() === '.html') {
      let content = rewriteHtmlLinks(readFileSync(source, 'utf8'))
      if (!hasGuide) content = removeMissingHtmlGuideLinks(content)
      writeFileSync(publicDestination, appendMarketplaceFooter(content, source, true))
    } else {
      cpSync(source, publicDestination)
    }
    return
  }
  if (basename(source) === 'README.md') destination = join(dirname(destination), 'index.md')
  let content = rewriteLinks(readFileSync(source, 'utf8'))
  if (!hasGuide) content = removeMissingMarkdownGuideLinks(content)
  content = appendMarketplaceFooter(content, source)
  if (basename(source) === 'CHANGELOG.md') content = `---\nsearch: false\n---\n\n${content}`
  writeFileSync(destination, content)
}

function copyTree(source, destination) {
  for (const entry of readdirSync(source, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.name.startsWith('.')) continue
    const sourcePath = join(source, entry.name)
    const destinationPath = join(destination, entry.name)
    if (entry.isDirectory()) copyTree(sourcePath, destinationPath)
    else if (entry.isFile()) copyDocument(sourcePath, destinationPath)
  }
}

function minimumVersion(appDir, generation) {
  const marker = join(appDir, generation, '.min-youtrack-version')
  return existsSync(marker) ? readFileSync(marker, 'utf8').trim() : `${generation}.1`
}

function generationLabel(appDir, generations, index) {
  const minimum = minimumVersion(appDir, generations[index])
  if (index === generations.length - 1) return `YouTrack ${minimum}+`
  const [year, minor] = minimumVersion(appDir, generations[index + 1]).split('.')
  return `YouTrack ${minimum}–${year}.${Number(minor) - 1}`
}

function pageLink(app, generation, page) {
  const base = `/${app}/${generation}/`
  return page === 'index.md' ? base : `${base}${page.slice(0, -3)}.html`
}

function build() {
  rmSync(DOCS_DIR, { recursive: true, force: true })
  mkdirSync(DOCS_DIR, { recursive: true })
  symlinkSync(join(GENERATOR_DIR, 'node_modules'), join(DOCS_DIR, 'node_modules'), 'dir')
  copyDocument(join(ROOT, 'README.md'), join(DOCS_DIR, 'index.md'))

  const rootIndex = join(DOCS_DIR, 'index.md')
  const rootContent = readFileSync(rootIndex, 'utf8').split('\n')
    .filter(line => ![...EXCLUDED_APPS].some(app => line.includes(`./${app}/`)))
    .join('\n')
  writeFileSync(rootIndex, rootContent)

  const apps = readdirSync(ROOT, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !entry.name.startsWith('.') && !EXCLUDED_APPS.has(entry.name) && existsSync(join(ROOT, entry.name, 'README.md')))
    .map(entry => entry.name)
    .sort()

  const describedContent = rootContent.split('\n').map(line => {
    const app = apps.find(app => line.includes(`./${app}/`))
    if (!app) return line
    const appDir = join(ROOT, app)
    const description = appDescription(appDir)
    const latest = generationNames(appDir).at(-1)
    const linkedLine = latest ? line.replace(`./${app}/index.md`, `./${app}/${latest}/index.md`) : line
    return description ? `${linkedLine} — ${description}` : linkedLine
  }).join('\n')
  writeFileSync(rootIndex, describedContent)

  const nav = [{ text: 'Home', link: '/' }]
  const legacyLinks = []
  const sidebar = {}

  for (const app of apps) {
    const appDir = join(ROOT, app)
    copyTree(appDir, join(DOCS_DIR, app))
    const title = appTitle(join(appDir, 'README.md'))
    const appUrl = `/${app}/`
    const generations = generationNames(appDir)
    const latest = generations.at(-1)
    nav.push({ text: title, link: latest ? `${appUrl}${latest}/` : appUrl })
    if (generations.includes('2025')) legacyLinks.push({ text: title, link: `${appUrl}2025/` })

    const items = generations.map((generation, index) => {
      const pages = readdirSync(join(DOCS_DIR, app, generation), { withFileTypes: true })
        .filter(entry => entry.isFile() && extname(entry.name) === '.md')
        .map(entry => entry.name)
        .sort((a, b) => (PAGE_ORDER[a] ?? 100) - (PAGE_ORDER[b] ?? 100) || a.localeCompare(b))
      return {
        text: generationLabel(appDir, generations, index),
        collapsed: index < generations.length - 1,
        items: pages.map(page => ({
          text: page === 'index.md' ? 'Overview' : pageTitle(join(DOCS_DIR, app, generation, page)),
          link: pageLink(app, generation, page),
        })),
      }
    })
    sidebar[appUrl] = [{ text: title, link: appUrl, items }]
  }

  if (legacyLinks.length) nav.push({ text: 'YouTrack 2025', items: legacyLinks })

  const config = {
    lang: 'en-US',
    title: 'YouTrack Apps by mag1cc',
    description: 'Documentation, licenses and changelogs for YouTrack apps by mag1cc',
    base: `/${REPOSITORY_NAME}/`,
    cleanUrls: false,
    lastUpdated: false,
    markdown: { html: false },
    themeConfig: {
      nav,
      sidebar,
      search: { provider: 'local' },
      outline: { level: [2, 3], label: 'On this page' },
      externalLinkIcon: true,
      socialLinks: [{ icon: 'github', link: `https://github.com/${REPOSITORY}` }],
    },
  }
  const configDir = join(DOCS_DIR, '.vitepress')
  mkdirSync(configDir, { recursive: true })
  writeFileSync(join(configDir, 'config.mjs'), `export default ${JSON.stringify(config, null, 2)}\n`)
  console.log(`Prepared documentation for ${apps.length} apps in ${DOCS_DIR}`)
}

build()
