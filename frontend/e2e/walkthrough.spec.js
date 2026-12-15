// Full product walkthrough and customer / owner pages (TC-E2E-01, TC-E2E-CUST-*, TC-E2E-OWN-*).
// Real browser, real backend, fresh database (see playwright.config.js).
import { test, expect } from '@playwright/test';
import { DEMO_PASSWORD, api, apiLogin, submittedApplication, uiLogin } from './helpers.js';

const PDF = { name: 'passport.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n% e2e test file\n') };

async function logout(page) {
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login$/);
}

async function fillApplication(page, title) {
  await page.getByLabel('Title').fill(title);
  await page.getByLabel('Full name').fill('Walk Through');
  await page.getByLabel('Age', { exact: true }).fill('31');
  await page.getByLabel('Nationality').fill('Pakistan');
  await page.getByLabel('Current country').fill('Pakistan');
  await page.getByLabel('Education level').selectOption('master');
  await page.getByLabel('Language level').selectOption('advanced');
  await page.getByLabel('Occupation').fill('Software Engineer');
  await page.getByLabel('Years of experience').fill('7');
  await page.getByLabel('Savings (USD)').fill('25000');
}

test('TC-E2E-01 full walkthrough: customer signs up, applies, pays, uploads, submits; reviewer releases; customer reads report', async ({ page }) => {
  test.setTimeout(90_000);
  page.on('dialog', (d) => d.accept());
  const email = `walk${Date.now()}@e2e.test`;
  const title = `Walkthrough ${Date.now()}`;

  // 1. Customer signs up through the UI
  await page.goto('/login');
  await page.getByRole('link', { name: 'Create an account' }).click();
  await page.getByLabel('Full name').fill('Walk Through');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel(/^Password/).fill(DEMO_PASSWORD);
  await page.getByLabel('Confirm password').fill(DEMO_PASSWORD);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/customer$/);

  // 2. New application
  await page.getByRole('link', { name: 'New application' }).first().click();
  await fillApplication(page, title);
  await page.getByRole('button', { name: 'Create application' }).click();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  const id = Number(page.url().match(/applications\/(\d+)/)[1]);

  // 3. Payment: declined test card, then a good one
  await page.getByRole('link', { name: 'Pay now' }).click();
  await page.getByLabel('Last 4 digits of card').fill('0002');
  await page.getByRole('button', { name: 'Pay now' }).click();
  await expect(page.getByText(/declined/i)).toBeVisible();
  await page.getByLabel('Last 4 digits of card').fill('4242');
  await page.getByRole('button', { name: 'Pay now' }).click();
  await expect(page.getByText('Payment confirmed. Next: add documents and submit.')).toBeVisible();

  // 4. Upload a document and submit
  await page.getByLabel('Document type').selectOption('passport');
  await page.getByLabel('File').setInputFiles(PDF);
  await page.getByRole('button', { name: 'Upload' }).click();
  await expect(page.getByText('passport.pdf')).toBeVisible();
  await page.getByRole('button', { name: 'Submit for review' }).click();
  await expect(page.getByText('Submitted. A reviewer will pick it up soon.')).toBeVisible();

  // 5. Release gate: no report yet
  await page.goto(`/customer/applications/${id}/report`);
  await expect(page.getByText('Your report is not released yet. A reviewer must approve it first.')).toBeVisible();
  await logout(page);

  // 6. Reviewer: claim, score, generate, release
  await uiLogin(page, 'reviewer@demo.com');
  await page.getByRole('row').filter({ hasText: title }).getByRole('button', { name: 'Claim' }).click();
  await page.getByLabel('Score (0-100)').fill('84');
  await page.getByLabel(/^Recommendation/).fill('Apply to the first place first.');
  await page.getByRole('button', { name: 'Save assessment' }).click();
  await expect(page.getByText('Assessment saved.')).toBeVisible();
  await page.getByRole('button', { name: 'Generate report' }).click();
  await expect(page.locator('ol.places > li')).toHaveCount(3);
  await page.getByRole('button', { name: 'Approve and release' }).click();
  await expect(page.getByText('Report released to the customer.')).toBeVisible();
  await logout(page);

  // 7. Customer reads the released report
  await uiLogin(page, email);
  await page.goto(`/customer/applications/${id}`);
  await page.getByRole('link', { name: 'View report' }).click();
  await expect(page.getByRole('heading', { name: 'Your relocation report' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Your top 3 places' })).toBeVisible();
  await expect(page.locator('.place-card')).toHaveCount(3);
  await expect(page.getByText('Apply to the first place first.')).toBeVisible();
  await expect(page.getByText('84')).toBeVisible();
});

test('TC-E2E-CUST-01 application form shows errors for missing fields and creates nothing', async ({ page }) => {
  await uiLogin(page, 'customer@demo.com');
  await page.goto('/customer/apply');
  await page.getByRole('button', { name: 'Create application' }).click();
  await expect(page.getByText('Enter a title.')).toBeVisible();
  await expect(page.getByText('Enter your full name.')).toBeVisible();
  await expect(page.getByLabel(/^Age/)).toHaveAttribute('aria-invalid', 'true');
  await expect(page).toHaveURL(/\/customer\/apply$/);
});

test('TC-E2E-CUST-02 customer sees a rejection reason on the application and report pages', async ({ page }) => {
  const title = `Rejected ${Date.now()}`;
  const id = await submittedApplication(title);
  const reviewer = await apiLogin('reviewer@demo.com');
  await api('POST', `/applications/${id}/reject`, { token: reviewer, body: { reason: 'Passport copy is not readable.' } });

  await uiLogin(page, 'customer@demo.com');
  await page.goto(`/customer/applications/${id}`);
  await expect(page.getByText('This application was rejected. Reason: Passport copy is not readable.')).toBeVisible();
  await page.goto(`/customer/applications/${id}/report`);
  await expect(page.getByText(/rejected, so there is no report\. Reason: Passport copy is not readable\./)).toBeVisible();
});

test('TC-E2E-CUST-03 customer cannot open another customer\'s application', async ({ page }) => {
  const id = await submittedApplication(`Private ${Date.now()}`);
  const other = `other${Date.now()}@e2e.test`;
  await api('POST', '/auth/signup', { body: { name: 'Other Person', email: other, password: DEMO_PASSWORD } });
  await uiLogin(page, other);
  await page.goto(`/customer/applications/${id}`);
  await expect(page.getByText(/not found/i)).toBeVisible();
});

test('TC-E2E-OWN-01 owner dashboard shows business numbers; other roles cannot open owner pages', async ({ page }) => {
  await submittedApplication(`Owner stats ${Date.now()}`);
  await uiLogin(page, 'owner@demo.com');
  await expect(page).toHaveURL(/\/owner$/);
  await expect(page.getByRole('heading', { name: 'Business dashboard' })).toBeVisible();
  for (const label of ['Assessments done', 'Assessments in process', 'Waiting on customer', 'Revenue (test payments)']) {
    await expect(page.locator('.stat-label', { hasText: label })).toBeVisible();
  }
  await expect(page.getByRole('heading', { name: 'Applications by status' })).toBeVisible();
  // DEF-16: header text must not be the same colour as the header background
  const header = await page.locator('header.topbar').evaluate((h) => [getComputedStyle(h).backgroundColor, getComputedStyle(h.querySelector('.brand')).color]);
  expect(header[0]).not.toBe(header[1]);
  expect(header[0]).not.toMatch(/^rgba?\(255, 255, 255/);
  await expect(page.getByText('Waiting for review')).toBeVisible();
  await logout(page);

  await uiLogin(page, 'reviewer@demo.com');
  await page.goto('/owner/score-config');
  await expect(page).toHaveURL(/\/reviewer$/);
  await logout(page);
  await uiLogin(page, 'customer@demo.com');
  await page.goto('/owner');
  await expect(page).toHaveURL(/\/customer$/);
});

test('TC-E2E-OWN-02 owner changes a criterion weight, adds and deactivates a pathway', async ({ page }) => {
  const country = `Testland ${Date.now()}`;
  await uiLogin(page, 'owner@demo.com');
  await page.getByRole('link', { name: 'Score configuration' }).first().click();
  await expect(page.getByRole('heading', { name: 'Score configuration' })).toBeVisible();

  // weight change is saved and survives a reload
  const weight = page.getByLabel('Weight for language');
  await weight.fill('3');
  await page.getByRole('button', { name: 'Save criteria' }).click();
  await expect(page.getByText('Criteria weights saved.')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Weight for language')).toHaveValue('3');

  // invalid: every criterion inactive -> server error shown, nothing saved
  for (const cb of await page.getByRole('checkbox').all()) await cb.uncheck();
  await page.getByRole('button', { name: 'Save criteria' }).click();
  await expect(page.locator('.notice-error')).toBeVisible();
  await page.reload();
  for (const cb of await page.getByRole('checkbox').all()) await expect(cb).toBeChecked();

  // add a pathway
  await page.getByRole('button', { name: 'Add pathway' }).click();
  await page.getByLabel('Country').fill(country);
  await page.getByLabel('Pathway name').fill('Skilled Visa');
  await page.getByLabel('In-demand occupations').fill('Nurse, Teacher');
  await page.getByRole('button', { name: 'Save pathway' }).click();
  await expect(page.getByText(`${country}: Skilled Visa added.`)).toBeVisible();
  const row = page.getByRole('row').filter({ hasText: country });
  await expect(row).toContainText('nurse, teacher');
  await expect(row).toContainText('Active');

  // deactivate it
  await row.getByRole('button', { name: 'Deactivate' }).click();
  await expect(page.getByText(`${country}: Skilled Visa deactivated.`)).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: country })).toContainText('Inactive');

  // restore the weight for other tests
  await page.getByLabel('Weight for language').fill('20');
  await page.getByRole('button', { name: 'Save criteria' }).click();
  await expect(page.getByText('Criteria weights saved.')).toBeVisible();
});

test('TC-E2E-OWN-03 owner creates a reviewer account, which can then log in; public signup stays customer-only', async ({ page }) => {
  const email = `newrev${Date.now()}@e2e.test`;
  await uiLogin(page, 'owner@demo.com');
  await page.getByRole('link', { name: 'Staff accounts' }).click();
  await page.getByLabel('Full name').fill('New Reviewer');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel(/^Temporary password/).fill(DEMO_PASSWORD);
  await page.getByLabel('Role').selectOption('reviewer');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText(`New Reviewer · ${email} · Reviewer`)).toBeVisible();
  await logout(page);

  await uiLogin(page, email);
  await expect(page).toHaveURL(/\/reviewer$/);

  const r = await api('POST', '/auth/signup', { body: { name: 'Sneaky', email: `sneaky${Date.now()}@e2e.test`, password: DEMO_PASSWORD, role: 'business_owner' } });
  expect(r.status).toBe(403);
});
