import { chromium } from 'playwright';

/**
 * Diagnostic reproduction for the /studio/login production crash.
 * Loads the login route like a real unauthenticated visitor, captures every
 * console message and page error, and reports whether the login form rendered.
 * Designed to run in CI against the Vite dev server (unminified React) so the
 * full error text, component name and source line are visible.
 */
const base = process.env.REPRO_BASE_URL ?? 'http://localhost:5199';

const browser = await chromium.launch();
const page = await browser.newPage();
const logs = [];
page.on('console', (m) => logs.push(`[console.${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message + '\n' + (e.stack ?? '')));
page.on('requestfailed', (r) => logs.push('[requestfailed] ' + r.url() + ' ' + (r.failure()?.errorText ?? '')));

// The dev server may still be compiling on first hit.
let loaded = false;
for (let i = 0; i < 30 && !loaded; i++) {
  try {
    await page.goto(base + '/studio/login', { waitUntil: 'domcontentloaded', timeout: 10000 });
    loaded = true;
  } catch (e) {
    logs.push('[goto retry ' + (i + 1) + '] ' + e.message.split('\n')[0]);
    await page.waitForTimeout(2000);
  }
}
await page.waitForTimeout(6000);

const text = await page.evaluate(() => document.body.innerText).catch((e) => '[eval err] ' + e.message);

console.log('--- CAPTURED CONSOLE / PAGE ERRORS ---');
for (const l of logs) console.log(l);
console.log('--- BODY TEXT (first 600 chars) ---');
console.log(text.slice(0, 600));

const crashed = logs.some((l) => l.includes('failed to render') || l.startsWith('[pageerror]'));
const formVisible = /Admin Panel/i.test(text) && /Sign in/i.test(text);
console.log('--- VERDICT ---');
console.log('CRASHED=' + crashed + ' FORM_VISIBLE=' + formVisible);

await page.screenshot({ path: 'repro-admin-login.png', fullPage: true }).catch(() => {});
await browser.close();

import { writeFileSync } from 'node:fs';
writeFileSync('repro-log.md', ['# /studio/login repro log', '', ...logs.map((l) => l.replace(/\$/g, '')), '', 'BODY TEXT:', '', '~~~', text.slice(0, 2000), '~~~', '', 'CRASHED=' + crashed + ' FORM_VISIBLE=' + formVisible].join('\n'));
process.exit(crashed || !formVisible ? 1 : 0);
