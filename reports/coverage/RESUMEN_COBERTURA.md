# Resumen de cobertura (ejecución real)

Fecha: 2026-12-05 (local)
Comandos:
- Backend: cd backend; uv run pytest --cov --cov-branch --cov-report=term-missing --cov-report=xml:../reports/coverage/backend-coverage.xml
- Frontend: cd frontend; pnpm test -- --coverage --coverage.reporter=text --coverage.reportsDirectory=../reports/coverage/frontend

## Backend (pytest-cov, branch coverage)
- Total: **89.25%** (1705 stmts, 156 miss, 202 branches, 43 partial) — 91 tests passed.
- AUTH (pps/authentication/*): **93%** (158 stmts, 11 miss, 12 branches, 4 partial).
- Usuarios/permisos (pps/users/*): **90%** aprox dentro del total AUTH+users combinado **93%** (292 stmts, 16 miss, 22 branches, 6 partial para auth+users).
- APP citas (pps/appointments/*): **92%** (441 stmts, 26 miss, 82 branches, 16 partial).

Fuente: salida real de pytest-cov (ver ackend-coverage.xml).

## Frontend (Vitest v8 coverage)
- Total: **20.99% statements / 18.42% branches / 16.2% functions / 22.26% lines** (27 tests passed).
- Módulos relevantes:
  - src/features/auth: 38.7% stmts / 44.44% branches / 33.33% funcs / 39.28% lines.
  - src/features/patient (incluye reserva/agendar APP): 0% (sin tests unitarios; cubierto parcialmente por E2E Playwright).
  - src/schemas (validaciones AUTH/APP): 91.66% stmts / 100% branches.
  - src/features/admin/AdminAppointmentsPage.tsx: 78.12% stmts / 76.19% branches.

Nota: la cobertura frontend es baja a nivel global porque muchas páginas no tienen unit tests; los flujos principales están cubiertos por E2E (Playwright) pero Vitest no fusiona cobertura E2E.
