import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';

/**
 * Simulates the AUTHENTICATED paths at /studio/login with a mocked API
 * (no production system is contacted; all /api/v1 responses are intercepted):
 *  - admin session  -> should redirect to /studio and render the dashboard
 *  - customer session -> should stay on /studio/login and show the form
 * The unauthenticated path is covered separately by repro-admin-login.mjs.
 */
const base = process.env.REPRO_BASE_URL ?? 'http://localhost:4173';

const adminUser = { id: 'u_repro', email: 'repro@kiensports.com', firstName: 'Repro', lastName: 'Admin', phone: null, emailVerified: true, roles: ['ADMIN'] };
const customerUser = { ...adminUser, email: 'repro-customer@kiensports.com', roles: ['CUSTOMER'] };
const emptyCart = { id: '', items: [], totalItems: 0, subtotal: 0, shipping: 0, total: 0 };
const dashboardSummary = {
  orders: { total: 1, byStatus: { PENDING_PAYMENT: 1 }, pendingFulfilment: 1 },
  products: { total: 1, active: 1, lowStockCount: 0 },
  customers: { total: 1 },
  sales: { grossSales: 100, refundsTotal: 0, netSales: 100, paidOrders: 1 },
  recentOrders: [{ orderNumber: 'K-REPRO-1', email: 'guest@example.com', status: 'PROCESSING', paymentStatus: 'PAID', total: 100, createdAt: new Date().toISOString() }],
  bestSellers: [], salesByDay: [], lowStockItems: [],
};

const runScenario = async (label, user) => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const logs = [];
  page.on('console', (m) => logs.push('[console.' + m.type() + '] ' + m.text()));
  page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message + '\n' + (e.stack ?? '')));

  await page.route('**/api/v1/**', async (route) => {
    const url = route.request().url();
    const origin = route.request().headers().origin ?? '*';
    const headers = {
      'content-type': 'application/json',
      'access-control-allow-origin': origin,
      'access-control-allow-credentials': 'true',
    };
    const json = (data) => route.fulfill({ status: 200, headers, body: JSON.stringify({ data }) });
    if (url.includes('/account/wishlist')) return json([]);
    if (url.includes('/account')) return json(user);
    if (url.includes('/admin/dashboard/summary')) return json(dashboardSummary);
    if (url.includes('/cart')) return json(emptyCart);
    return json({});
  });

  await page.goto(base + '/studio/login', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(5000);
  const url = page.url();
  const text = await page.evaluate(() => document.body.innerText).catch((e) => '[eval err] ' + e.message);
  await page.screenshot({ path: 'repro-' + label + '.png', fullPage: true }).catch(() => {});
  await browser.close();

  const crashed = logs.some((l) => l.includes('failed to render') || l.startsWith('[pageerror]'));
  let ok;
  if (user.roles.includes('ADMIN')) {
    ok = !crashed && url.replace(/\/$/, '').endsWith('/studio') && /Dashboard/.test(text) && /Total Orders/i.test(text);
  } else {
    ok = !crashed && url.replace(/\/$/, '').endsWith('/studio/login') && /Admin Panel/i.test(text) && /Sign in/i.test(text);
  }
  console.log('--- ' + label + ' ---');
  for (const l of logs) console.log(l);
  console.log('URL=' + url);
  console.log('BODY=' + text.slice(0, 400).replace(/\n/g, ' | '));
  console.log('CRASHED=' + crashed + ' SCENARIO_OK=' + ok);
  return { label, logs, url, text, crashed, ok };
};

const results = [];
results.push(await runScenario('admin-session', adminUser));
results.push(await runScenario('customer-session', customerUser));

writeFileSync('repro-log-sessions.md', results.map((r) => [
  '# /studio authenticated session repro — ' + r.label,
  '', ...r.logs, '', 'URL: ' + r.url, '', 'BODY TEXT:', '', '~~~', r.text.slice(0, 2000), '~~~', '',
  'CRASHED=' + r.crashed + ' SCENARIO_OK=' + r.ok,
].join('\n')).join('\n\n---\n\n'));

process.exit(results.some((r) => r.crashed || !r.ok) ? 1 : 0);
