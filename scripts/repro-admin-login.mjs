import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';

/**
 * Diagnostic reproduction for the /studio/login production crash.
 * Loads the login route like a real unauthenticated visitor, captures every
 * console message, page error and failed request, and reports whether the
 * login form rendered. Runs against both the dev build and the exact
 * production build so the two can be compared.
 */
const base = process.env.REPRO_BASE_URL ?? 'http://localhost:5199';
const tag = process.env.REPRO_TAG ?? 'run';

const browser = await chromium.launch();
const page = await browser.newPage();
const logs = [];
page.on('console', (m) => logs.push(`[console.${m.type()}] ${m.text()}`));
page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message + '\n' + (e.stack ?? '')));
page.on('requestfailed', (r) => logs.push('[requestfailed] ' + r.url() + ' ' + (r.failure()?.errorText ?? '')));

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

console.log('--- ' + tag + ': CAPTURED CONSOLE / PAGE ERRORS ---');
for (const l of logs) console.log(l);
console.log('--- ' + tag + ': BODY TEXT (first 600 chars) ---');
console.log(text.slice(0, 600));

const crashed = logs.some((l) => l.includes('failed to render') || l.startsWith('[pageerror]'));
const formVisible = /Admin Panel/i.test(text) && /Sign in/i.test(text);
console.log('--- ' + tag + ': VERDICT ---');
console.log('CRASHED=' + crashed + ' FORM_VISIBLE=' + formVisible);

await page.screenshot({ path: 'repro-' + tag + '.png', fullPage: true }).catch(() => {});
await browser.close();

writeFileSync(
  'repro-log-' + tag + '.md',
  ['# /studio/login repro log — ' + tag, '', ...logs, '', 'BODY TEXT:', '', '~~~', text.slice(0, 2000), '~~~', '', 'CRASHED=' + crashed + ' FORM_VISIBLE=' + formVisible].join('\n'),
);
process.exit(crashed || !formVisible ? 1 : 0);
