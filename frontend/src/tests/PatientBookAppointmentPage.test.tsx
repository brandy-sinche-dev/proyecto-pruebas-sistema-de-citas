import { describe, expect, it, afterEach, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { PatientBookAppointmentPage } from '@/features/patient/PatientBookAppointmentPage'

const mutate = vi.fn()
vi.mock('@/hooks/queries', () => ({
  useSpecialties: () => ({ data: [{ id: 1, name: 'Cardiología' }], isLoading: false }),
  useDoctors: () => ({ data: [{ id: 10, firstName: 'Ana', lastName: 'Ruiz', specialtyId: 1, specialtyName: 'Cardiología', available: true, box: 'A1' }], isLoading: false }),
  useAvailability: () => ({ data: [] }),
  useMutations: () => ({ createAppointment: { mutate, isPending: false } }),
}))
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 1, role: 'patient' } }) }))

afterEach(() => { cleanup(); vi.clearAllMocks() })

function renderPage() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}><MemoryRouter><PatientBookAppointmentPage /></MemoryRouter></QueryClientProvider>)
}

describe('PatientBookAppointmentPage', () => {
  it('muestra aviso de seleccionar fecha antes de hora (INC-09)', async () => {
    const user = userEvent.setup()
    renderPage()
    await user.selectOptions(screen.getByLabelText('Especialidad'), '1')
    await user.selectOptions(screen.getByLabelText('Médico'), '10')
    await user.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(await screen.findByText('Primero selecciona fecha para ver horarios disponibles.')).toBeInTheDocument()
  })
})

