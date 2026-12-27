import { test, expect } from '@playwright/test';

test('home and advanced destination filters load responsively', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Đi để hiểu/ })).toBeVisible();

  await page.goto('/destinations');
  await expect(page.getByPlaceholder('Tìm điểm đến...')).toBeVisible();
  await expect(page.getByText(/điểm đến/).last()).toBeVisible();
  await page.getByPlaceholder('Tìm điểm đến...').fill('Đà');
  await expect(page.getByText('Đà Lạt')).toBeVisible();
});

test('password recovery and public routes render', async ({ page }) => {
  await page.goto('/forgot-password');
  await expect(page.getByRole('heading', { name: /Quên mật khẩu/ })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Email' })).toBeVisible();

  await page.goto('/shared/itinerary/not-a-real-token');
  await expect(page.getByRole('heading', { name: 'Liên kết không khả dụng' })).toBeVisible();
});

test('navigation dropdown works with mouse and Escape', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'mobile-chrome');
  await page.goto('/');
  const communityMenu = page.getByRole('button', { name: 'Cộng đồng' });
  await communityMenu.hover();
  await expect(page.getByRole('link', { name: 'Bảng tin cộng đồng' })).toBeVisible();
  await communityMenu.focus();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('link', { name: 'Bảng tin cộng đồng' })).toBeHidden();
});

test('mobile navigation groups expand by tap', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Mở menu' }).click();
  await page.getByRole('button', { name: 'Khám phá' }).click();
  await expect(page.locator('#nav-discover')).toBeVisible();
  await expect(page.locator('#nav-discover').getByRole('link', { name: 'Điểm đến', exact: true })).toBeVisible();
});
