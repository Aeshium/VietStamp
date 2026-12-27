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
