import assert from 'node:assert/strict';
import { spawn, ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import {
  calculateWordCount,
  calculateReadingTime,
  generateSlug,
  generateExcerpt,
  sanitizeContent,
  sanitizePlainText,
  escapeXml,
} from '../src/lib/helpers';
import { hasValidImageSignature } from '../src/lib/supabaseStorage';
import { isMultiRoleWorkflowEnabled } from '../src/lib/features';

function loadDotEnv() {
  const envPath = path.join(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadDotEnv();
const prisma = new PrismaClient();

let passed = 0;
async function test(name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    console.error(`  FAIL  ${name}`);
    throw err;
  }
}

async function waitForServer(baseUrl: string, timeoutMs = 20_000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${baseUrl}/api/health`);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Timed out waiting for Next server at ${baseUrl}`);
}

function startNextServer(port: number, multiRoleWorkflow: boolean): { child: ChildProcess; getLogs: () => string } {
  const nextBin = path.join(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next');
  const child = spawn(process.execPath, [nextBin, 'start', '-p', String(port)], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      PORT: String(port),
      MULTI_ROLE_WORKFLOW: multiRoleWorkflow ? 'true' : 'false',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let logs = '';
  child.stdout?.on('data', (d) => {
    logs += d.toString();
  });
  child.stderr?.on('data', (d) => {
    logs += d.toString();
  });
  return { child, getLogs: () => logs };
}

async function stopServer(child: ChildProcess | null) {
  if (!child || child.killed) return;
  child.kill('SIGTERM');
  await new Promise((resolve) => {
    const timer = setTimeout(() => {
      try {
        child.kill('SIGKILL');
      } catch {
        // ignore
      }
      resolve(null);
    }, 3000);
    child.once('exit', () => {
      clearTimeout(timer);
      resolve(null);
    });
  });
}

async function run() {
  console.log('\n=== 1. Unit Tests ===');

  await test('helpers calculateWordCount & calculateReadingTime', () => {
    const html = '<p>Indian monetary policy and fiscal transfers shape infrastructure growth.</p>';
    assert.equal(calculateWordCount(html), 9);
    assert.equal(calculateReadingTime(html), 1);
    const words350 = `<p>${Array(350).fill('policy').join(' ')}</p>`;
    assert.equal(calculateReadingTime(words350), 2);
  });

  await test('helpers generateSlug & generateExcerpt & sanitizePlainText & escapeXml', () => {
    assert.equal(generateSlug('RBI Repo Rate: 2026 Outlook!'), 'rbi-repo-rate-2026-outlook');
    const longHtml = `<p>${'Fiscal federalism matters for cities. '.repeat(12)}</p>`;
    const excerpt = generateExcerpt(longHtml, 80);
    assert.ok(excerpt.length <= 84 && excerpt.endsWith('...'));
    assert.equal(sanitizePlainText('<b>Hello</b> <script>alert(1)</script>World'), 'Hello World');
    assert.equal(escapeXml('A & B <C>'), 'A &amp; B &lt;C&gt;');
  });

  await test('helpers sanitizeContent keeps charts & strips script', () => {
    const dirty =
      '<div data-chart="true" data-chart-title="GDP" data-chart-type="bar"></div><p>Safe</p><script>evil()</script>';
    const clean = sanitizeContent(dirty);
    assert.ok(clean.includes('data-chart="true"'));
    assert.ok(!clean.includes('<script'));
  });

  await test('supabaseStorage hasValidImageSignature checks magic bytes', () => {
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const validJpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const fakePng = Buffer.from('not-an-image-at-all');
    assert.equal(hasValidImageSignature(validPng, 'image/png'), true);
    assert.equal(hasValidImageSignature(validJpg, 'image/jpeg'), true);
    assert.equal(hasValidImageSignature(fakePng, 'image/png'), false);
  });

  await test('features isMultiRoleWorkflowEnabled toggles cleanly', () => {
    const prev = process.env.MULTI_ROLE_WORKFLOW;
    process.env.MULTI_ROLE_WORKFLOW = 'false';
    assert.equal(isMultiRoleWorkflowEnabled(), false);
    process.env.MULTI_ROLE_WORKFLOW = 'true';
    assert.equal(isMultiRoleWorkflowEnabled(), true);
    process.env.MULTI_ROLE_WORKFLOW = prev;
  });

  console.log('\n=== 2. E2E Tests: 2-Role Mode (MULTI_ROLE_WORKFLOW=false) ===');
  const portA = 3199;
  const baseA = `http://127.0.0.1:${portA}`;
  const { child: serverA, getLogs: getLogsA } = startNextServer(portA, false);

  const uniqueSuffix = Date.now();
  const testReaderEmail = `reader-${uniqueSuffix}@example.com`;
  const testSubscriberEmail = `sub-${uniqueSuffix}@example.com`;
  let createdArticleId: string | null = null;
  let multiRoleArticleId: string | null = null;

  try {
    try {
      await waitForServer(baseA);
    } catch (err) {
      console.error('Server A startup logs:\n' + getLogsA());
      throw err;
    }

    await test('GET /api/config reports 2-role mode', async () => {
      const res = await fetch(`${baseA}/api/config`);
      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.data.multiRoleWorkflow, false);
      assert.equal(json.data.readerEngagementEnabled, true);
      assert.equal(json.data.workflowMode, 'solo-admin-reader-2');
    });

    await test('GET /api/health & /api/keepalive succeed', async () => {
      const h = await fetch(`${baseA}/api/health`);
      assert.equal(h.status, 200);
      const k = await fetch(`${baseA}/api/keepalive`);
      assert.equal(k.status, 200);
      const kJson = await k.json();
      assert.equal(kJson.data.alive, true);
    });

    await test('SEO endpoints /rss.xml, /sitemap.xml, /robots.txt respond properly', async () => {
      const [rss, sm, rb] = await Promise.all([
        fetch(`${baseA}/rss.xml`),
        fetch(`${baseA}/sitemap.xml`),
        fetch(`${baseA}/robots.txt`),
      ]);
      assert.equal(rss.status, 200);
      assert.ok((await rss.text()).includes('<rss'));
      assert.equal(sm.status, 200);
      assert.ok((await sm.text()).includes('<urlset'));
      assert.equal(rb.status, 200);
      assert.ok((await rb.text()).includes('Sitemap:'));
    });

    const listRes = await fetch(`${baseA}/api/articles?pageSize=1`);
    const listJson = await listRes.json();
    const targetSlug: string = listJson.data.items[0].slug;

    await test('SSR homepage and article detail return JSON-LD markup', async () => {
      const [homeRes, artRes] = await Promise.all([
        fetch(`${baseA}/`),
        fetch(`${baseA}/article/${targetSlug}`),
      ]);
      assert.equal(homeRes.status, 200);
      assert.ok((await homeRes.text()).includes('The Policy Notebook'));
      assert.equal(artRes.status, 200);
      const artHtml = await artRes.text();
      assert.ok(artHtml.includes('application/ld+json'));
    });

    await test('Unauthenticated guest cannot like or comment (401)', async () => {
      const likeRes = await fetch(`${baseA}/api/articles/${targetSlug}/like`, { method: 'POST' });
      const commRes = await fetch(`${baseA}/api/articles/${targetSlug}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: 'Guest test comment' }),
      });
      assert.equal(likeRes.status, 401);
      assert.equal(commRes.status, 401);
    });

    let readerToken = '';
    await test('Reader can register, login, and read profile, but cannot create articles (403)', async () => {
      const regRes = await fetch(`${baseA}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Test Policy Reader',
          email: testReaderEmail,
          password: 'ReaderPass2024!',
        }),
      });
      assert.equal(regRes.status, 201);
      const regJson = await regRes.json();
      assert.equal(regJson.data.user.role, 'READER');
      readerToken = regJson.data.token;

      const cmsCreate = await fetch(`${baseA}/api/articles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${readerToken}`,
        },
        body: JSON.stringify({
          title: 'Unauthorized reader post',
          content: '<p>Nope</p>',
          categoryId: listJson.data.items[0].category.id,
        }),
      });
      assert.equal(cmsCreate.status, 403);
    });

    await test('Authenticated Reader can toggle likes and post/delete own comments', async () => {
      const likeOn = await fetch(`${baseA}/api/articles/${targetSlug}/like`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${readerToken}` },
      });
      assert.equal(likeOn.status, 200);
      assert.equal((await likeOn.json()).data.liked, true);

      const likeOff = await fetch(`${baseA}/api/articles/${targetSlug}/like`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${readerToken}` },
      });
      assert.equal(likeOff.status, 200);
      assert.equal((await likeOff.json()).data.liked, false);

      const addComm = await fetch(`${baseA}/api/articles/${targetSlug}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${readerToken}`,
        },
        body: JSON.stringify({ content: 'Thoughtful fiscal federalist framing.' }),
      });
      assert.equal(addComm.status, 201);
      const commJson = await addComm.json();
      const commentId = commJson.data.id;

      const engRes = await fetch(`${baseA}/api/articles/${targetSlug}/engagement`, {
        headers: { Authorization: `Bearer ${readerToken}` },
      });
      const engJson = await engRes.json();
      assert.ok(engJson.data.comments.some((c: { id: string }) => c.id === commentId));

      const delComm = await fetch(`${baseA}/api/articles/${targetSlug}/comments/${commentId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${readerToken}` },
      });
      assert.equal(delComm.status, 200);
    });

    await test('2-Role mode rejects non-Admin AUTHOR CMS login (403)', async () => {
      const authLogin = await fetch(`${baseA}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'kavita@thepolicynotebook.in',
          password: 'PolicyNotebookAuthor2024!',
        }),
      });
      assert.equal(authLogin.status, 403);
    });

    await test('Admin can create draft, preview draft privately, publish, and delete', async () => {
      const loginRes = await fetch(`${baseA}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'admin@thepolicynotebook.in',
          password: 'PolicyNotebookAdmin2024!',
        }),
      });
      assert.equal(loginRes.status, 200);
      const adminToken = (await loginRes.json()).data.token;

      const draftTitle = `Test Policy Dispatch ${uniqueSuffix}`;
      const createRes = await fetch(`${baseA}/api/articles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          title: draftTitle,
          content: '<h2>Section One</h2><p>Empirical analysis body.</p>',
          categoryId: listJson.data.items[0].category.id,
          format: 'ANALYSIS',
          status: 'DRAFT',
        }),
      });
      assert.equal(createRes.status, 201);
      const created = (await createRes.json()).data;
      createdArticleId = created.id;

      // Guest cannot view draft
      const guestDraft = await fetch(`${baseA}/api/articles/${created.slug}`);
      assert.equal(guestDraft.status, 404);

      // Admin can preview draft
      const adminPreview = await fetch(`${baseA}/api/articles/${created.slug}?preview=true`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(adminPreview.status, 200);

      // Admin publishes
      const pubRes = await fetch(`${baseA}/api/articles/${created.id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status: 'PUBLISHED' }),
      });
      assert.equal(pubRes.status, 200);

      const liveSsr = await fetch(`${baseA}/article/${created.slug}`);
      assert.equal(liveSsr.status, 200);
      assert.ok((await liveSsr.text()).includes(draftTitle));

      const delRes = await fetch(`${baseA}/api/articles/${created.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      assert.equal(delRes.status, 200);
      createdArticleId = null;
    });

    await test('Newsletter subscribe, duplicate protection, and unsubscribe work', async () => {
      const sub1 = await fetch(`${baseA}/api/newsletter/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testSubscriberEmail }),
      });
      assert.equal(sub1.status, 201);

      const sub2 = await fetch(`${baseA}/api/newsletter/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testSubscriberEmail }),
      });
      assert.equal(sub2.status, 409);

      const record = await prisma.newsletterSubscriber.findUnique({
        where: { email: testSubscriberEmail },
      });
      assert.ok(record?.unsubscribeToken);

      const unsub = await fetch(
        `${baseA}/api/newsletter/unsubscribe/${record!.unsubscribeToken}`
      );
      assert.equal(unsub.status, 200);

      const resub = await fetch(`${baseA}/api/newsletter/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testSubscriberEmail }),
      });
      assert.equal(resub.status, 200);
    });
  } catch (err) {
    console.error('\n--- Server A Logs ---\n' + getLogsA());
    throw err;
  } finally {
    await stopServer(serverA);
  }

  console.log('\n=== 3. E2E Tests: 4-Role Mode Toggle (MULTI_ROLE_WORKFLOW=true) ===');
  const portB = 3200;
  const baseB = `http://127.0.0.1:${portB}`;
  const { child: serverB, getLogs: getLogsB } = startNextServer(portB, true);

  try {
    try {
      await waitForServer(baseB);
    } catch (err) {
      console.error('Server B startup logs:\n' + getLogsB());
      throw err;
    }

    await test('GET /api/config reports 4-role mode & disables reader engagement', async () => {
      const res = await fetch(`${baseB}/api/config`);
      const json = await res.json();
      assert.equal(json.data.multiRoleWorkflow, true);
      assert.equal(json.data.readerEngagementEnabled, false);
      assert.equal(json.data.workflowMode, 'multi-role-4');
    });

    await test('4-Role mode blocks reader registration (403) & allows AUTHOR CMS workflow', async () => {
      const regRes = await fetch(`${baseB}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Blocked Reader',
          email: `blocked-${uniqueSuffix}@example.com`,
          password: 'ReaderPass2024!',
        }),
      });
      assert.equal(regRes.status, 403);

      const authorLogin = await fetch(`${baseB}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'vikram@thepolicynotebook.in',
          password: 'PolicyNotebookAuthor2024!',
        }),
      });
      assert.equal(authorLogin.status, 200);
      const authorToken = (await authorLogin.json()).data.token;

      const listRes = await fetch(`${baseB}/api/articles?pageSize=1`);
      const listJson = await listRes.json();

      // Author attempting to set PUBLISHED directly is coerced to UNDER_REVIEW
      const createRes = await fetch(`${baseB}/api/articles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authorToken}`,
        },
        body: JSON.stringify({
          title: `Author Submission ${uniqueSuffix}`,
          content: '<p>Submitted draft awaiting editor approval.</p>',
          categoryId: listJson.data.items[0].category.id,
          format: 'ANALYSIS',
          status: 'PUBLISHED',
        }),
      });
      assert.equal(createRes.status, 201);
      const created = (await createRes.json()).data;
      multiRoleArticleId = created.id;
      assert.equal(created.status, 'UNDER_REVIEW');

      // Engagement endpoint returns 403 when multiRoleWorkflow is enabled
      const likeBlocked = await fetch(
        `${baseB}/api/articles/${listJson.data.items[0].slug}/like`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${authorToken}` },
        }
      );
      assert.equal(likeBlocked.status, 403);
    });
  } catch (err) {
    console.error('\n--- Server B Logs ---\n' + getLogsB());
    throw err;
  } finally {
    await stopServer(serverB);

    // Cleanup synthetic test records
    if (createdArticleId) {
      await prisma.article.deleteMany({ where: { id: createdArticleId } });
    }
    if (multiRoleArticleId) {
      await prisma.article.deleteMany({ where: { id: multiRoleArticleId } });
    }
    await prisma.user.deleteMany({ where: { email: testReaderEmail } });
    await prisma.newsletterSubscriber.deleteMany({ where: { email: testSubscriberEmail } });
    await prisma.$disconnect();
  }

  console.log(`\nAll ${passed} tests passed cleanly.\n`);
}

run().catch((err) => {
  console.error('\nTest suite failed:', err);
  process.exit(1);
});
