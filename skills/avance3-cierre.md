# Avance 3 — Cierre de pruebas

Rama de trabajo: `feature/cierre-avance3` (creada desde `9e59834`).
Fecha de ejecución local: 2026-12-02 (zona horaria local, UTC-05:00).
No se hizo push ni se creó tag en esta rama.

---

## 1. FV-02 — Validación del esquema de registro

**Objetivo:** verificar las reglas de validación de `registerSchema` antes del envío del formulario.

**Archivo modificado:** `frontend/src/tests/schemas.test.ts`
**Esquema bajo prueba:** `frontend/src/schemas/index.ts` (`registerSchema`)

**Comando ejecutado:**

```text
npx vitest run --reporter=verbose --reporter=junit --outputFile=.../junit-frontend-fv02.xml
```

**Resultado global:** `Test Files 6 passed (6)`, `Tests 27 passed (27)`, duración 5.16 s.

**Casos agregados y resultado:**

| Caso | Resultado |
|---|---|
| `registerSchema > acepta datos válidos` | PASS |
| `registerSchema > rechaza contraseña corta` | PASS |
| `registerSchema > rechaza correo inválido` | PASS |
| `registerSchema > rechaza confirmación distinta` | PASS |

Conclusión: FV-02 **CUMPLE**. Los 4 casos nuevos pasan y la suite frontend completa queda en 27/27.

---

## 2. SG-02 — Seguridad de acceso a citas ajenas

**Método:** script de verificación con Django `APIClient` sobre base de datos temporal de pruebas, usando factories del proyecto (`PatientProfileFactory`, `DoctorProfileFactory`, `AppointmentFactory`, `AvailabilityFactory`). Dos pacientes autenticados con JWT; cada uno con una cita propia.

**Peticiones ejecutadas y respuestas obtenidas:**

| Petición | Esperado | Obtenido | Resultado |
|---|---|---|---|
| `GET /api/v1/appointments/{id_propia}/` | 200 | 200 | PASS |
| `GET /api/v1/appointments/{id_ajena}/` | 404 | 404, `No Appointment matches the given query.` | PASS |
| `POST /api/v1/appointments/{id_ajena}/cancel/` | 404 | 404, `No Appointment matches the given query.` | PASS |
| `POST /api/v1/appointments/{id_ajena}/confirm/` | 403 | 403, `Usted no tiene permiso para realizar esta acción.` | PASS |
| `GET /api/v1/appointments/` | 200 solo citas propias | 200, lista con 1 cita (la propia) | PASS |

Conclusión: SG-02 **CUMPLE (no vulnerable)**. El paciente no puede leer ni operar citas de otro paciente; el listado queda acotado a sus propias citas.

---

## 3. FE-14 a FE-19 — Pruebas E2E de regresión

**Estado:** NO OBTENIDO. Las definiciones de FE-14 a FE-19 no existen en el repositorio y no fueron entregadas durante esta ejecución. No se inventaron casos ni se crearon pruebas con supuestos.

| ID | Definición | Ejecución | Resultado |
|---|---|---|---|
| FE-14 | No disponible | No ejecutada | NO OBTENIDO |
| FE-15 | No disponible | No ejecutada | NO OBTENIDO |
| FE-16 | No disponible | No ejecutada | NO OBTENIDO |
| FE-17 | No disponible | No ejecutada | NO OBTENIDO |
| FE-18 | No disponible | No ejecutada | NO OBTENIDO |
| FE-19 | No disponible | No ejecutada | NO OBTENIDO |

Pendiente: recibir las definiciones para implementarlas en `frontend/tests/e2e/` con la etiqueta `@regresion`, levantar el stack local y ejecutar.

---

## 4. RG-07 a RG-10 — Regresión

### 4.1 RG-01 a RG-06 (ya existentes, verificados en esta corrida)

Comando: `pytest --no-cov -q` sobre los tests backend seleccionados (RG-01, RG-03 a RG-09). Resultado: **17 passed in 12.88 s**. RG-02 se ejecutó aparte con Playwright.

| RG | Caso de negocio | Test(s) ejecutado(s) | Resultado |
|---|---|---|---|
| RG-01 | Login con credenciales válidas (CI-02) | `TestLogin::test_login_returns_tokens_and_user` | PASS |
| RG-02 | Inicio de sesión correcto en UI (FE-01) | Playwright `CP01 - Iniciar sesión correctamente` | PASS |
| RG-03 | Registro de paciente (CI-01) | `TestRegister::test_register_creates_patient` | PASS |
| RG-04 | Creación de cita válida (CI-04) | `test_create_success`, `test_patient_self_booking_forced` | PASS (2/2) |
| RG-05 | Validación de fecha y disponibilidad (CP-05/CP-06) | `test_rejects_past_date`, `test_rejects_when_no_availability` | PASS (2/2) |
| RG-06 | Conflicto de agenda y especialidad (CI-05) | `test_create_conflict_bad_request`, `test_specialty_mismatch_rejected` | PASS (2/2) |

**RG-02 (FE-01) — detalle de ejecución local:** backend Django en `127.0.0.1:8000` con `backend/db.sqlite3` sembrado y frontend Vite en `127.0.0.1:5173`; Playwright headless Chromium, `baseURL=http://127.0.0.1:5173`.

```text
Running 1 test using 1 worker
[1/1] [chromium] › tests/e2e/login.spec.ts:31:1 › CP01 - Iniciar sesión correctamente @smoke @regresion
  1 passed (5.6s)
```

### 4.2 RG-07 a RG-10

| RG | Caso de negocio | Test(s) / evidencia | Resultado |
|---|---|---|---|
| RG-07 | Cancelación: dentro/fuera de ventana y cancelación propia | `test_cancel_after_window`, `test_cancel_within_window_rejected`, `test_patient_cancels_own_appointment` | PASS (3/3) |
| RG-08 | Confirmación y atención de cita | `test_confirm_and_complete`, `test_staff_can_complete` | PASS (2/2) |
| RG-09 | Permisos por rol sobre citas | `TestAppointmentPermissions` (3 casos) + `test_patient_cannot_transition` | PASS (4/4) |
| RG-10 | Reutilización de refresh token tras logout (SG-05) | Script API: login → logout → refresh con el mismo token | **FALLA** |

**RG-10 — evidencia literal:**

```text
logout_status: 204
refresh_tras_logout_status: 200
refresh_tras_logout_body: { access: "...", refresh: "..." }
```

El refresh token sigue siendo aceptado después del logout y emite un nuevo par de tokens. Esto confirma **VULN-01**. No se ajustó la lógica de la aplicación; solo se documenta el hallazgo.

> **Nota de propuesta:** los mapeos de RG-07, RG-08 y RG-09 son propuestas de regresión construidas a partir de los tests existentes (`test_appointments.py`). Quedan sujetos a confirmación del diseñador de la suite. RG-10 está respaldado directamente por SG-05 / VULN-01.

---

## 5. Duración de los jobs — corrida 45273233402

Run: `https://github.com/brandy-sinche-dev/proyecto-pruebas-sistema-de-citas/actions/runs/45273233402`
`run_number=31`, `event=push`, `conclusion=success`, `head_sha=9e59834`.

| Job | Inicio (UTC) | Fin (UTC) | Duración |
|---|---|---|---|
| Integración (stack + smoke API) | 21:47:33 | 21:48:42 | 69 s |
| E2E (Playwright + Chromium) | 21:47:33 | 21:49:25 | 112 s |
| Frontend (lint + tests + build) | 21:47:33 | 21:48:00 | 27 s |
| Backend (lint + tests) | 21:47:33 | 21:48:39 | 66 s |

- Run completo: 21:47:31 → 21:49:25 = **114 s (1 m 54 s)**.
- Suma de jobs: 274 s; es mayor que el total porque los jobs corren en paralelo.
- Verificación solicitada: el job E2E (112 s) **no** supera el total del run (114 s); la diferencia de 2 s corresponde a la puesta en cola previa al inicio de los jobs.

---

## 6. Tag y ramas — salidas literales

```text
$ git ls-remote --tags origin
01b4acfc4d3034ea2f6487e3ea96436c34b87a32	refs/tags/suite-v3.0
9e5983442089ed80e12ec29ae0751182c6f94e18	refs/tags/suite-v3.0^{}
```

```text
$ git rev-parse "suite-v3.0^{}"
9e5983442089ed80e12ec29ae0751182c6f94e18
```

El tag `suite-v3.0` apunta al objeto de tag `01b4acf` y su dereferencia es `9e59834`, que coincide con el commit de la corrida CI verificada.

```text
$ git rev-parse main
939f771a5864928f904cd9feafdda962bd13bdfd

$ git log -1 --format="%H %s" main
939f771a5864928f904cd9feafdda962bd13bdfd Merge pull request #2 from brandy-sinche-dev/feature/suite-ci-avance3
```

```text
$ git status -sb
## feature/cierre-avance3
```

La rama local `feature/cierre-avance3` fue creada desde `9e59834`. `main` está en `939f771` (merge del PR #2) y es posterior al tag `suite-v3.0`.

---

## 7. Anexos — rutas y artefactos

**Existentes:**

- `frontend/evidencias/capturas/` — 34 archivos.
- `frontend/evidencias/videos/` — 31 archivos.
- `frontend/playwright-report/` — generado por la corrida E2E local (ignorado por git).
- `frontend/test-results/` — capturas/videos de la corrida E2E local (ignorado por git).
- `backend/htmlcov/` — cobertura HTML generada por pytest (ignorado por git).
- `backend/.coverage` — datos de cobertura (ignorado por git).
- `frontend/coverage/` — cobertura frontend (ignorado por git).

**No encontrados en el repositorio:**

- Archivos `*.jmx` (JMeter).
- Archivos `*.jtl`.
- Archivos `LH_*.html` (Lighthouse).
- Archivos `WAVE_*.png` (WAVE).
- Carpeta `reports/`.

No se generaron anexos nuevos de JMeter, Lighthouse ni WAVE en esta ejecución.

---

## 8. Estado del catálogo

Fuente: `docs/testing/catalogo-casos.md` (estado registrado en el archivo, sin modificarlo).

| Código | Estado en catálogo | Observación de esta corrida |
|---|---|---|
| CP-05 | Verificado | PASS (`test_rejects_past_date`) |
| CP-06 | Verificado | PASS (`test_rejects_when_no_availability`) |
| CP-07 | Verificado | PASS en corrida completa previa (91/91); no reejecutado individualmente ahora |
| CP-08 | Verificado | PASS en corrida completa previa (91/91); no reejecutado individualmente ahora |
| CI-01 | Verificado | PASS (`test_register_creates_patient`) |
| CI-02 | Verificado | PASS (`test_login_returns_tokens_and_user`) |
| CI-03 | Verificado | PASS en corrida completa previa (91/91); no reejecutado individualmente ahora |
| CI-04 | Verificado | PASS (2 casos) |
| CI-05 | Verificado | PASS (2 casos) |
| FE-01 | Verificado | PASS (Playwright CP01) |
| SG-02 | Verificado | PASS; se confirma que no hay acceso a citas ajenas |
| SG-05 | Verificado | **Contradicción:** RG-10 muestra refresh 200 tras logout 204 (VULN-01) |

El catálogo no contiene entradas FE-14 a FE-19 ni RG-07 a RG-10. No se modificó el catálogo en esta rama.

---

## 9. Commits creados

| Hash | Mensaje |
|---|---|
| `1fe1d2d` | `test(fv-02): agregar pruebas de registerSchema` |

Base de la rama: `9e59834` (`ci(e2e): permitir el origen 127.0.0.1:5173 en CORS`).

El commit que incorpora este documento usa el mensaje `docs(avance3): agregar cierre del avance 3`; su hash se consulta con `git log -1 --format="%H %s"` (no es posible incrustar en el propio archivo el hash del commit que lo crea).

No se hizo push ni se creó tag.

---

## 10. NO OBTENIDO

| Elemento | Razón |
|---|---|
| FE-14 a FE-19 | Definiciones no disponibles en el repositorio ni entregadas por el usuario durante esta ejecución. |
| Pruebas E2E de FE-14 a FE-19 | Dependen de las definiciones anteriores; no se inventaron casos. |
| Anexos JMeter (`*.jmx`, `*.jtl`) | No existen en el repositorio ni se generaron en esta ejecución. |
| Anexos Lighthouse (`LH_*.html`) | No existen en el repositorio ni se generaron en esta ejecución. |
| Anexos WAVE (`WAVE_*.png`) | No existen en el repositorio ni se generaron en esta ejecución. |
