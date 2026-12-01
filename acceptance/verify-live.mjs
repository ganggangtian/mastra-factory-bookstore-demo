import assert from 'node:assert/strict';
import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const { GITHUB_REPOSITORY: repo, GITHUB_SHA: sha, GH_TOKEN: token } = process.env;
if (!repo || !sha || !token) throw new Error('Run this check in the main-branch acceptance workflow.');
const api = 'https://api.github.com/repos/' + repo;
const [owner, repository] = repo.split('/');
const site = new URL('https://' + owner + '.github.io/' + repository + '/');

async function getGitHub(path) {
  const response = await fetch(api + path, {
    headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error('GitHub ' + response.status + ' for ' + path);
  return response.json();
}

async function findDeployment() {
  const deployments = await getGitHub('/deployments?environment=github-pages&sha=' + sha + '&per_page=10');
  const deployment = deployments.find(row => row.environment === 'github-pages' && row.sha === sha);
  if (!deployment) return;
  const statuses = await getGitHub('/deployments/' + deployment.id + '/statuses?per_page=1');
  if (!statuses.length) return;
  const state = statuses[0].state;
  if (['error', 'failure', 'inactive'].includes(state)) throw new Error('Pages deployment: ' + state);
  return state === 'success' ? deployment.id : undefined;
}

async function assetsMatch() {
  for (const file of ['index.html', 'bookstore.mjs', 'catalog.mjs', 'styles.css']) {
    const address = new URL(file, site);
    address.searchParams.set('revision', sha);
    const response = await fetch(address, { signal: AbortSignal.timeout(10000) });
    if (!response.ok || !(await readFile(file)).equals(Buffer.from(await response.arrayBuffer()))) return false;
  }
  return true;
}

let deploymentId;
for (let attempt = 0; attempt < 60; attempt++) {
  deploymentId = await findDeployment();
  if (deploymentId && await assetsMatch()) break;
  deploymentId = undefined;
  await new Promise(resolve => setTimeout(resolve, 6000));
}
if (!deploymentId) throw new Error('The target SHA and its published assets were not confirmed.');

await mkdir('.acceptance', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.BROWSER_EXECUTABLE, headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: 'zh-CN' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const response = await page.goto(site.href + '?revision=' + sha);
  assert.equal(response.status(), 200);
  const query = page.getByLabel('书名关键词');
  const category = page.getByLabel('书目分类');
  const titles = page.locator('#books li h3');
  await category.selectOption('科普');
  assert.deepEqual(await titles.allTextContents(), ['时间简史']);
  await query.fill('三体');
  assert.equal(await titles.count(), 0);
  await category.selectOption('小说');
  assert.deepEqual(await titles.allTextContents(), ['三体']);
  await query.clear();
  await category.selectOption('');
  assert.equal(await titles.count(), 3);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false);
  assert.deepEqual(errors, []);
  await page.screenshot({ path: '.acceptance/bookstore-mobile.png' });
} finally {
  await browser.close();
}
const evidence = { repository: repo, sha, deploymentId, url: site.href, checkedAt: new Date().toISOString(),
  checks: ['Published asset contents', 'Category filter', 'Combined query and category', 'Clear filters', 'Mobile width'] };
await writeFile('.acceptance/result.json', JSON.stringify(evidence, null, 2));
await appendFile(process.env.GITHUB_STEP_SUMMARY, 'Pages deployment ' + deploymentId + '\n\nCommit `' + sha + '`\n\n' + evidence.checks.join(' · ') + '\n');
