# Resumen de cierre - Clinica Angry

Fecha de cierre: 2026-06-13 (ejecucion local)
Rama: `feature/cierre-avance3`
Base: `main` (PR no abierto desde CLI; no hay `gh` instalado)

## 1) Que se corrigio (commits reales)

- `481b1f0` docs(evidencias): copiar FE-14 a FE-19 desde test-results.
- `31b2722` docs(reports): agregar cobertura real backend/frontend (A3).
- `cad0ea6` fix(INC-02,INC-03): reserva atomica y codigo unico con reintento.
- `2165a20` fix(VULN-01): rechazar refresh token tras logout.
- `ee16e6c` fix(VULN-03): rate limiting en login (429).
- `b98e4b1` fix(INC-01): unificar politica de contrasena a minimo 8.
- `1a3037d` fix(INC-06,INC-07,INC-09,INC-10,INC-11): mejoras UX y fecha local.
- `68324ae` test(auth): aislar throttle de login en suite.
- `c4d5706` fix(INC-06,INC-08): contraste y menu movil/salir visible.
- `a709bd0` docs(security): reportes pip-audit y npm audit.
- `b113e83` test(auth): ajustar test de password a politica minima 8.
- `0b5f972` fix(VULN-02): actualizar dependencias vulnerables y reportes de auditoria.
- `c7469d5` test(frontend): cubrir schemas y flujos auth con vitest.
- `6f222fc` / `db402bf` ci(INC-02): job PostgreSQL para retest de concurrencia.
- `98f1ebf` test(frontend): cubrir booking y especialidades paciente.

## 2) Pruebas re-ejecutadas (resultados reales)

| Suite | Comando | Resultado real |
|---|---|---|
| Backend completo (SQLite) | `cd backend; uv run pytest -q` | 94 passed, 1 skipped, 88.18% cov (fail-under 80%) en 61.40s |
| Backend completo (SQLite, corrida previa) | `uv run pytest -q` | 94 passed, 1 skipped, 88.18% cov en 64.47s |
| Frontend unit | `cd frontend; pnpm test -- --run` | 10 archivos, 31 passed |
| Frontend build | `cd frontend; pnpm build` | OK (warning chunk > 500kB) |
| Cobertura backend (A3) | `uv run pytest --cov --cov-branch --cov-report=term-missing --cov-report=html:../reports/coverage/backend-html --cov-report=xml:../reports/coverage/backend-coverage.xml` | 91 passed, TOTAL 89.25% (1705 stmts, 156 miss, 202 branch, 43 partial) |
| Cobertura frontend (A3) | `pnpm test -- --coverage --coverage.reporter=text --coverage.reporter=html --coverage.reportsDirectory=../reports/coverage/frontend` | 27 passed; total 20.99% stmts / 18.42% branches / 16.2% funcs / 22.26% lines |
| Cobertura frontend (tras nuevos tests) | `pnpm test -- --run --coverage --coverage.reporter=text --coverage.reportsDirectory=../reports/coverage/frontend` | 31 passed; total 28.62% lines / 27.25% stmts / 25.13% branches / 19.7% funcs |

### Cobertura por modulo (real)

Backend (A3, pytest-cov --cov-branch):
- AUTH `apps/authentication/*`: 93% (158 stmts, 11 miss, 12 branch, 4 partial).
- AUTH+users (aprox modulo autenticacion): 93% (292 stmts, 16 miss, 22 branch, 6 partial).
- APP `apps/appointments/*`: 92% (441 stmts, 26 miss, 82 branch, 16 partial).
- Total backend: 89.25%.

Frontend (tras nuevos tests Vitest):
- `src/schemas`: 91.66% stmts / 100% branches / 66.66% funcs / 91.66% lines.
- `src/features/auth`: 74.19% stmts / 77.77% branches / 83.33% funcs / 78.57% lines (LoginPage 100%, PasswordRecoveryPage 100%, RegisterPage 42.85%).
- `src/features/patient`: 32.05% stmts / 30.94% branches / 25.75% funcs / 31.57% lines (PatientBookAppointmentPage 60.27% stmts/66.07% lines, PatientSpecialtiesPage 100%, resto 0%).
- Total frontend: 27.25% stmts / 25.13% branches / 19.7% funcs / 28.62% lines.

## 3) Incidencias cerradas / retest

| ID | Estado | Evidencia de retest (real) |
|---|---|---|
| INC-01 | Cerrada | Politica minima 8 chars unificada (backend serializer+settings+frontend schema/tests). `pytest -q` 94 passed; frontend tests pasan (schema/login/register). |
| INC-02 | Cerrada en codigo; retest PG pendiente local | `UniqueConstraint` parcial para slots activos doctor/paciente + transaccion atomica + mapeo IntegrityError. Test `TestAppointmentConcurrency.test_concurrent_double_booking_only_one_succeeds` (20 hilos) agregado. En SQLite: skipped por bloqueo de escrituras concurrentes (`1 skipped`). En PostgreSQL local: NO ejecutado (PostgreSQL 18 instalado y servicio corriendo, pero credenciales locales no disponibles; conexion fallo con `password authentication failed for user postgres`). CI: job `backend-postgres` (postgres:16) agregado en `.github/workflows/ci.yml` para ejecutar exactamente ese test. |
| INC-03 | Cerrada | Reintento por colision de codigo + manejo IntegrityError en `create_appointment`. Cubierto por suite backend (94 passed). |
| INC-06/07/08/09/10/11 | Cerradas (UI) | Cambios en Login/Register/Booking/Reception/Header/Tailwind. `pnpm build` OK; tests frontend 31 passed; prueba booking valida aviso "Primero selecciona fecha..." (INC-09). |
| VULN-01 | Cerrada | Refresh en blacklist tras logout (`services.py`, `views.py`) + test `test_refresh_token_reuse_after_logout_rejected` pasa en suite backend. |
| VULN-02 | Mitigada/parcial | Actualizado: `djangorestframework 3.18.1 -> 3.18.3`, `pyjwt 2.13.0 -> 2.15.1`, `pytest 8.4.2 -> 9.2.0`, `pytest-cov 7.1.0`. `uv run pytest -q` post-upgrade: 94 passed, 1 skipped, 88.18%. `pip-audit -r backend/requirements.txt --format json` (UTF-8) => `scanned=32 vulnerable_packages=0` (ver `reports/pip-audit.json`, `reports/pip-audit.md`). |
| VULN-03 | Cerrada | Throttle login DRF (`ScopedRateThrottle`, rate `login`) devuelve 429; test `TestLoginThrottling.test_login_rate_limited_returns_429` pasa. |

## 4) Seguridad de dependencias (real)

- Backend (`pip-audit`): 0 paquetes vulnerables / 32 dependencias escaneadas. Reportes: `reports/pip-audit.json` (UTF-8), `reports/pip-audit.md`.
- Frontend (`pnpm audit`): 18 vulnerabilidades (1 low, 8 moderate, 9 high, 0 critical). Reportes: `reports/npm-audit.json`, `reports/npm-audit.md`. No se aplicaron fixes automaticos breaking; queda pendiente plan de actualizacion (requiere evaluar breaking changes de toolchain).

## 5) Tareas C (casos faltantes / alcance)

Verificacion por codigo:
- RF-AUTH-007 (recuperar contrasena): NO implementado end-to-end. Existe UI `frontend/src/features/auth/PasswordRecoveryPage.tsx` (solo mensaje local), pero no hay endpoints backend de recuperacion/reset en `backend/apps/authentication/urls.py` (`register/login/refresh/logout/health` unicamente). **Fuera de alcance de cierre actual / pendiente de implementacion** (requiere modelo de token reset + email/flujo + tests).
- RF-APP-007 (teleconsulta): Implementado parcialmente en modelo/API (`Appointment.teleconsult`, `teleconsult_link`, serializer/servicio lo aceptan). No se evidencian casos E2E dedicados nuevos. **Pendiente**: caso funcional/API especifico de teleconsulta.
- RF-APP-014 (motivo obligatorio en transiciones): NO implementado como obligatorio. `transition()` no exige motivo; serializer de cita acepta `reason` opcional. **Pendiente**: definir regla y agregar validacion+tests.

## 6) Tareas D/E pendientes (herramientas no disponibles / no ejecutadas)

No ejecutado por falta de herramienta/entorno (no se inventan resultados):
- JMeter (planes `.jmx` y reportes HTML `-e -o`): no instalado (`jmeter` no encontrado). 
  - Comando sugerido (una vez instalado): `jmeter -n -t reports/jmeter/<plan>.jmx -l reports/jmeter/<plan>.jtl -e -o reports/jmeter/<plan>-html`
  - Registrar CPU/RAM durante corrida (Windows): `typeperf "\Processor(_Total)\% Processor Time" "\Memory\Available MBytes" -si 5 -o reports/jmeter/recursos.csv`
- OWASP ZAP: no instalado (`zaproxy` no encontrado).
  - Ejemplo: `zap-baseline.py -t http://localhost:5173 -r reports/zap/zap-baseline.html -J reports/zap/zap-baseline.json` (o GUI para activo autenticado) y exportar HTML/JSON en `reports/zap/`.
- Lighthouse: no instalado (`lighthouse` no encontrado).
  - `npx lighthouse http://localhost:5173/login --output html --output-path reports/usabilidad/LH_login.html --chrome-flags="--headless"`
  - Repetir para `/registro`, `/paciente/agendar`, `/paciente/mis-citas`.
- WAVE: requiere extension/navegador manual. Guardar capturas `reports/usabilidad/WAVE_*.png`.
- SUS con usuarios reales: no ejecutable por agente. Plantilla: aplicar SUS (10 items) a >=5 usuarios, calcular puntaje SUS por usuario y promedio.
- Sesiones exploratorias SE-01/SE-02: no ejecutadas manualmente aqui; queda pendiente evidencia real.

CI/E2E remoto:
- No se pudo abrir PR ni confirmar checks remotos (sin `gh`). El pipeline local equivalente ejecutado: pytest, vitest, build. E2E Playwright no ejecutado en este cierre local.

## 7) Rendimiento (INC-04/INC-05)

- `docker-compose.prod.yml` ya usa `gunicorn` y PostgreSQL (verificado en repo).
- Paginacion DRF global configurada (`PAGE_SIZE=50`) pero endpoints de lista usan `pagination_class = None` para compatibilidad con frontend actual; paginacion completa de listados queda **pendiente** con ajuste coordinado frontend.
- Repeticion JMeter: pendiente (herramienta no disponible).

## 8) Estado final

- Backend: 94 passed, 1 skipped, 88.18% coverage.
- Frontend: 31 passed, build OK, 28.62% line coverage total (criticos: schemas 91.66%, auth 78.57%, patient 31.57%).
- pip-audit: 0 vulnerabilidades.
- npm audit: 18 vulnerabilidades (pendiente remediacion planificada).
- Bloqueo principal: retest concurrencia INC-02 en PostgreSQL real local (credenciales no disponibles) y evidencias D (JMeter/ZAP/Lighthouse/WAVE/SUS/SE) por herramientas/usuarios no disponibles.
