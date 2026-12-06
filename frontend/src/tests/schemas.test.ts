import { describe, expect, it } from 'vitest'
import { appointmentSchema, loginSchema, registerSchema } from '@/schemas'

describe('loginSchema', () => {
  it('es obligatorio el usuario', () => {
    const result = loginSchema.safeParse({ username: '', password: 'demo1234' })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path[0] === 'username')).toBe(true)
    }
  })

  it('rechaza contrasena menor a 8 caracteres', () => {
    const result = loginSchema.safeParse({ username: 'admin', password: '1234567' })
    expect(result.success).toBe(false)
  })

  it('acepta credenciales validas', () => {
    expect(loginSchema.safeParse({ username: 'admin', password: 'demo1234' }).success).toBe(true)
  })
})

describe('registerSchema', () => {
  const validRegistration = {
    firstName: 'María',
    lastName: 'López',
    email: 'maria.lopez@example.com',
    username: 'maria.lopez',
    password: 'Secreto1',
    confirmPassword: 'Secreto1',
  }

  it('acepta datos validos', () => {
    expect(registerSchema.safeParse(validRegistration).success).toBe(true)
  })

  it('rechaza contrasena corta', () => {
    const result = registerSchema.safeParse({
      ...validRegistration,
      password: 'Ab1',
      confirmPassword: 'Ab1',
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path[0] === 'password')).toBe(true)
    }
  })

  it('rechaza contrasena sin mayuscula o numero', () => {
    expect(registerSchema.safeParse({ ...validRegistration, password: 'secreto1', confirmPassword: 'secreto1' }).success).toBe(false)
    expect(registerSchema.safeParse({ ...validRegistration, password: 'Secretoo', confirmPassword: 'Secretoo' }).success).toBe(false)
  })

  it('rechaza correo invalido', () => {
    const result = registerSchema.safeParse({
      ...validRegistration,
      email: 'correo-invalido',
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path[0] === 'email')).toBe(true)
    }
  })

  it('rechaza confirmacion distinta', () => {
    const result = registerSchema.safeParse({
      ...validRegistration,
      confirmPassword: 'Secreto2',
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path[0] === 'confirmPassword')).toBe(true)
    }
  })
})

describe('appointmentSchema', () => {
  it('rechaza una cita en el pasado', () => {
    const past = new Date(Date.now() - 24 * 60 * 60 * 1000)
    const date = past.toISOString().split('T')[0]
    const result = appointmentSchema.safeParse({
      specialtyId: 1,
      doctorId: 1,
      date,
      startTime: '09:00',
    })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path[0] === 'startTime')).toBe(true)
    }
  })

  it('convierte ids string en numeros (coerce)', () => {
    const future = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000)
    const date = future.toISOString().split('T')[0]
    const result = appointmentSchema.safeParse({
      specialtyId: '1',
      doctorId: '2',
      date,
      startTime: '10:00',
    })
    expect(result.success).toBe(true)
  })
})
