
import { test, expect } from '@playwright/test';

const E2E_API_URL = process.env.E2E_API_URL ?? 'http://127.0.0.1:8000/api/v1';

test('CP11 - Validar registro con campos vacíos @regresion', async ({ page }) => {
  await page.goto('/registro');

  await page.getByRole('button', { name: 'Registrarme' }).click();

  await expect(page.getByText(/nombre/i).first()).toBeVisible();
  await expect(page.getByText(/apellido/i).first()).toBeVisible();
});

test('CP12 - Rechazar correo electrónico inválido @smoke @regresion', async ({ page }) => {
  await page.goto('/registro');

  await page.getByLabel('Nombre').fill('María');
  await page.getByLabel('Apellido').fill('Gómez');
  await page.getByLabel('Correo electrónico').fill('correo-invalido');
  await page.getByLabel('Usuario').fill('maria.test');
  await page.getByLabel('Contraseña', { exact: true }).fill('Clave123');
  await page.getByLabel('Confirmar contraseña').fill('Clave123');

  await page.getByRole('button', { name: 'Registrarme' }).click();

  await expect(page.getByText(/correo/i).first()).toBeVisible();
});

test('FE-14 - Registrar una cuenta nueva y entrar al portal del paciente @regresion', async ({ page }) => {
  const sufijo = `${Date.now()}`;
  const username = `ana.${sufijo}`;
  const email = `ana.${sufijo}@example.com`;

  await page.goto('/registro');
  await page.getByLabel('Nombre').fill('Ana');
  await page.getByLabel('Apellido').fill('Pérez');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Usuario').fill(username);
  await page.getByLabel('Contraseña', { exact: true }).fill('Secreto1');
  await page.getByLabel('Confirmar contraseña').fill('Secreto1');

  await page.getByRole('button', { name: 'Registrarme' }).click();

  await expect(page).toHaveURL(/\/paciente$/);
  await expect(page.getByRole('button', { name: /agendar nueva cita/i })).toBeVisible();
  await expect(page).not.toHaveURL(/\/registro$/);
});

test('FE-19 - Rechazar registro cuando las contraseñas no coinciden @regresion', async ({ page, request }) => {
  const sufijo = `${Date.now()}`;
  const username = `ana.${sufijo}`;

  await page.goto('/registro');
  await page.getByLabel('Nombre').fill('Ana');
  await page.getByLabel('Apellido').fill('Pérez');
  await page.getByLabel('Correo electrónico').fill(`ana.${sufijo}@example.com`);
  await page.getByLabel('Usuario').fill(username);
  await page.getByLabel('Contraseña', { exact: true }).fill('Secreto1');
  await page.getByLabel('Confirmar contraseña').fill('Secreto2');

  await page.getByRole('button', { name: 'Registrarme' }).click();

  await expect(page.getByText('Las contraseñas no coinciden')).toBeVisible();
  await expect(page).toHaveURL(/\/registro$/);

  const login = await request.post(`${E2E_API_URL}/auth/login/`, {
    data: { username, password: 'Secreto1' },
  });
  expect(login.ok()).toBeFalsy();
});
