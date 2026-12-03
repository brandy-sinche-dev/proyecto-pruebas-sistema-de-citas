import { test, expect, type APIRequestContext } from '@playwright/test';
import { DEMO_PASSWORD } from './helpers';

const E2E_API_URL = process.env.E2E_API_URL ?? 'http://127.0.0.1:8000/api/v1';
const RECEPTION_USERNAME = process.env.E2E_RECEPTION_USERNAME ?? 'recepcion';
const PATIENT_USERNAME = process.env.E2E_PATIENT_USERNAME ?? 'paciente';

type Cita = {
  id: number;
  date: string;
  status: string;
};

async function tokenDe(request: APIRequestContext, username: string): Promise<string> {
  const login = await request.post(`${E2E_API_URL}/auth/login/`, {
    data: { username, password: DEMO_PASSWORD },
  });
  expect(login.status(), await login.text()).toBe(200);
  const { access } = await login.json();
  return access as string;
}

async function prepararCitaPendiente(request: APIRequestContext): Promise<void> {
  const hoyFrontend = new Date().toISOString().slice(0, 10);

  const adminToken = await tokenDe(request, 'admin');
  const adminHeaders = { Authorization: `Bearer ${adminToken}` };
  const citasResponse = await request.get(`${E2E_API_URL}/appointments/`, { headers: adminHeaders });
  expect(citasResponse.status(), await citasResponse.text()).toBe(200);
  const citas = (await citasResponse.json()) as Cita[];

  if (citas.some((cita) => cita.date === hoyFrontend && cita.status === 'PENDING')) return;

  const patientToken = await tokenDe(request, PATIENT_USERNAME);
  const patientHeaders = { Authorization: `Bearer ${patientToken}` };

  const especialidades = await request.get(`${E2E_API_URL}/specialties/`, { headers: patientHeaders });
  expect(especialidades.status(), await especialidades.text()).toBe(200);
  const cardiologia = (await especialidades.json()).find(
    (especialidad: { name: string }) => especialidad.name === 'Cardiología',
  );

  const medicos = await request.get(`${E2E_API_URL}/doctors/`, { headers: patientHeaders });
  expect(medicos.status(), await medicos.text()).toBe(200);
  const elena = (await medicos.json()).find(
    (medico: { firstName: string; lastName: string }) =>
      medico.firstName === 'Elena' && medico.lastName === 'Ramos',
  );

  expect(cardiologia?.id).toBeTruthy();
  expect(elena?.id).toBeTruthy();

  const creacion = await request.post(`${E2E_API_URL}/appointments/`, {
    headers: patientHeaders,
    data: {
      doctorId: elena.id,
      specialtyId: cardiologia.id,
      date: hoyFrontend,
      startTime: '10:00',
      reason: 'Fixture FE-18',
    },
  });
  expect(creacion.status(), await creacion.text()).toBe(201);
}

test('FE-18 - Confirmar una cita y registrar el check-in desde recepción @regresion', async ({ page, request }) => {
  await prepararCitaPendiente(request);

  await page.goto('/login');
  await page.getByLabel('Usuario').fill(RECEPTION_USERNAME);
  await page.getByLabel('Contraseña', { exact: true }).fill(DEMO_PASSWORD);
  await page.getByRole('button', { name: /ingresar/i }).click();
  await expect(page).toHaveURL(/\/recepcion$/);

  const filaPendiente = page
    .locator('tbody tr')
    .filter({ has: page.getByRole('button', { name: 'Confirmar', exact: true }) })
    .first();
  await expect(filaPendiente).toBeVisible();

  const paciente = (await filaPendiente.locator('td').first().innerText()).split('\n')[0].trim();

  await filaPendiente.getByRole('button', { name: 'Confirmar', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { name: 'Confirmar cita' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Sí, confirmar' }).click();
  await expect(dialog).toBeHidden();

  const filaConfirmada = page.locator('tbody tr').filter({ hasText: paciente }).first();
  await expect(filaConfirmada.getByRole('status')).toHaveAttribute('data-status', 'CONFIRMED');

  await filaConfirmada.getByRole('button', { name: 'Registrar check-in' }).click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('heading', { name: 'Registrar check-in' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Sí, registrar llegada' }).click();
  await expect(dialog).toBeHidden();

  const filaFinal = page.locator('tbody tr').filter({ hasText: paciente }).first();
  await expect(filaFinal.getByRole('status')).toHaveAttribute('data-status', 'CHECKED_IN');
});
