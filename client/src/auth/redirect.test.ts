import { describe, expect, it } from 'vitest'
import { redirectTarget } from './redirect.ts'

describe('redirectTarget', () => {
  it.each([
    [{ from: '/me' }, '/me'],
    [{ from: '/skills/x?y=1' }, '/skills/x?y=1'],
    [{ from: 'https://evil.example' }, '/'],
    [{ from: '//evil.example' }, '/'],
    [{ from: 42 }, '/'],
    [null, '/'],
    [undefined, '/'],
  ])('%j → %s', (state, expected) => {
    expect(redirectTarget(state)).toBe(expected)
  })
})
