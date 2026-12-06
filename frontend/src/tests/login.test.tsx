import { describe, expect, it, afterEach } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/hooks/useAuth'
import { LoginPage } from '@/features/auth/LoginPage'

const STORAGE_KEY = 'clinic-angry.auth.user'

function renderWithProviders(initialEntries: string[] = ['/login']) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={initialEntries}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin" element={<div>Panel de administración</div>} />
          <Route path="/paciente" element={<div>Portal del paciente</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
}

afterEach(() => {
  cleanup()
  localStorage.clear()
})

describe('LoginPage', () => {
  it('muestra el aviso de credenciales de demostración en el README', () => {
    renderWithProviders()
    expect(screen.getByText('Cuentas de demostración')).toBeInTheDocument()
    expect(screen.getByText(/README\.md/)).toBeInTheDocument()
  })

  it('exige usuario y contraseña', async () => {
    const user = userEvent.setup()
    renderWithProviders()

    await user.type(screen.getByLabelText('Contraseña'), '123')
    await user.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByText('El usuario es obligatorio')).toBeInTheDocument()
    expect(screen.getByText('La contraseña debe tener al menos 8 caracteres')).toBeInTheDocument()
  })

  it('resalta un error ante credenciales inválidas', async () => {
    const user = userEvent.setup()
    renderWithProviders()

    await user.type(screen.getByLabelText('Usuario o correo'), 'usuario.invalido')
    await user.type(screen.getByLabelText('Contraseña'), 'demo12345')
    await user.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByText('Credenciales inválidas')).toBeInTheDocument()
  })

  it('navega al panel de administración con la cuenta admin', async () => {
    const user = userEvent.setup()
    renderWithProviders()

    await user.type(screen.getByLabelText('Usuario o correo'), 'admin')
    await user.type(screen.getByLabelText('Contraseña'), 'ClinicaAngry1')
    await user.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByText('Panel de administración')).toBeInTheDocument()
    expect(localStorage.getItem(STORAGE_KEY)).toContain('"username":"admin"')
  })
})