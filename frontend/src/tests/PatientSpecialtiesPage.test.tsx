import { describe, expect, it, afterEach, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { PatientSpecialtiesPage } from '@/features/patient/PatientSpecialtiesPage'

vi.mock('@/hooks/queries', () => ({
  useSpecialties: () => ({ data: [{ id: 1, name: 'Cardiología', description: 'Corazón', color: '#0D9488', icon: 'cardiology' }], isLoading: false, isError: false, error: null, refetch: vi.fn() }),
  useDoctors: () => ({ data: [{ id: 10, firstName: 'Ana', lastName: 'Ruiz', specialtyId: 1, specialtyName: 'Cardiología', available: true }], isLoading: false }),
}))
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 1, role: 'patient' } }) }))

afterEach(cleanup)

describe('PatientSpecialtiesPage', () => {
  it('renderiza especialidades y medicos', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<QueryClientProvider client={qc}><MemoryRouter><PatientSpecialtiesPage /></MemoryRouter></QueryClientProvider>)
    expect(await screen.findByText('Cardiología')).toBeInTheDocument()
  })
})
