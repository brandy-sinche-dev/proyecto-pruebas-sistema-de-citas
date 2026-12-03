import { test, expect } from '@playwright/test';
import { loginAsPatient } from './helpers';

test('FE-17 - Redirigir al login sin sesión y al portal propio si el rol no coincide @regresion', async ({ page }) => {
  await page.goto('/paciente/citas');
  await expect(page).toHaveURL(/\/login$/);

  await loginAsPatient(page);

  await page.goto('/admin/citas');
  await expect(page).toHaveURL(/\/paciente$/);
  await expect(page.getByRole('heading', { name: /Hola, María/i })).toBeVisible();
  await expect(page.getByText('Auditoría')).toHaveCount(0);
});
