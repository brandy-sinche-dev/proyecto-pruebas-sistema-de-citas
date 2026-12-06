import { describe, expect, it, afterEach, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/hooks/useAuth'
import { RegisterPage } from '@/features/auth/RegisterPage'

vi.mock('@/services', () => ({
  api: {
    register: vi.fn().mockResolvedValue({ id: 1 }),
    login: vi.fn().mockResolvedValue({ id: 1, username: 'maria', role: 'patient', fullName: 'Maria G' }),
  },
  toDisplayError: (e: unknown) => (e instanceof Error ? e.message : 'error'),
}))

function renderPage() {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/registro']}>
        <Routes>
          <Route path="/registro" element={<RegisterPage />} />
          <Route path="/paciente" element={<div>Portal paciente</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
}

afterEach(() => { cleanup(); localStorage.clear(); vi.clearAllMocks() })

describe('RegisterPage', () => {
  it('valida campos obligatorios', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.click(screen.getByRole('button', { name: 'Registrarme' }))
    expect(await screen.findByText('El nombre es obligatorio')).toBeInTheDocument()
  })

  it('muestra error cuando contrasenas no coinciden', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.type(screen.getByLabelText('Nombre'), 'Maria')
    await user.type(screen.getByLabelText('Apellido'), 'Lopez')
    await user.type(screen.getByLabelText('Correo electrónico'), 'maria@mail.com')
    await user.type(screen.getByLabelText('Usuario'), 'maria.lopez')
    await user.type(screen.getByLabelText('Contraseña'), 'Secreto1')
    await user.type(screen.getByLabelText('Confirmar contraseña'), 'Secreto2')
    await user.click(screen.getByRole('button', { name: 'Registrarme' }))
    expect(await screen.findByText('Las contraseñas no coinciden')).toBeInTheDocument()
  })
})
