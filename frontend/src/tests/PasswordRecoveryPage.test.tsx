import { describe, expect, it, afterEach, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { PasswordRecoveryPage } from '@/features/auth/PasswordRecoveryPage'

afterEach(cleanup)

describe('PasswordRecoveryPage', () => {
  it('valida correo y muestra confirmacion al enviar', async () => {
    const user = userEvent.setup()
    render(<MemoryRouter><PasswordRecoveryPage /></MemoryRouter>)
    await user.click(screen.getByRole('button', { name: /Enviar enlace/i }))
    expect(await screen.findByText('Ingresa un correo válido')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Correo electrónico'), 'correo@clinicaangry.pe')
    await user.click(screen.getByRole('button', { name: /Enviar enlace/i }))
    expect(await screen.findByText(/recibirás un enlace de restablecimiento/i)).toBeInTheDocument()
  })
})
