import { describe, test, expect, beforeEach, afterEach } from 'bun:test'
import { setupScreenlyMock, resetScreenlyMock } from '@screenly/edge-apps/test'
import { addUTMParamsIf } from '@screenly/edge-apps'

import { parseCustomUTMParams } from './utm'

describe('parseCustomUTMParams', () => {
  test('returns an empty object for empty input', () => {
    expect(parseCustomUTMParams('')).toEqual({})
    expect(parseCustomUTMParams('   ')).toEqual({})
  })

  test('parses comma-separated key=value pairs', () => {
    expect(
      parseCustomUTMParams('utm_campaign=summer_sale,utm_content=banner'),
    ).toEqual({ utm_campaign: 'summer_sale', utm_content: 'banner' })
  })

  test('adds the utm_ prefix when missing', () => {
    expect(parseCustomUTMParams('campaign=summer,term=shoes')).toEqual({
      utm_campaign: 'summer',
      utm_term: 'shoes',
    })
  })

  test('trims whitespace and lowercases keys', () => {
    expect(
      parseCustomUTMParams(' UTM_Campaign = summer sale , content=lobby '),
    ).toEqual({ utm_campaign: 'summer sale', utm_content: 'lobby' })
  })

  test('ignores malformed entries', () => {
    expect(
      parseCustomUTMParams('campaign=summer,,novalue=,=nokey,justtext'),
    ).toEqual({ utm_campaign: 'summer' })
  })

  test('ignores keys with unsafe characters', () => {
    expect(
      parseCustomUTMParams('my campaign=x,a&b=c,utm_=empty,content=ok'),
    ).toEqual({ utm_content: 'ok' })
  })

  test('keeps "=" characters inside values', () => {
    expect(parseCustomUTMParams('content=a=b')).toEqual({ utm_content: 'a=b' })
  })

  test('later duplicates win', () => {
    expect(parseCustomUTMParams('campaign=a,utm_campaign=b')).toEqual({
      utm_campaign: 'b',
    })
  })
})

describe('custom UTM params with addUTMParamsIf', () => {
  beforeEach(() => {
    setupScreenlyMock(
      { location: 'Lobby', hostname: 'qr-display-01' },
      { url: 'https://example.com/landing', enable_utm: 'true' },
    )
  })

  afterEach(() => {
    resetScreenlyMock()
  })

  test('appends custom tags alongside the defaults', () => {
    const result = addUTMParamsIf(
      'https://example.com/landing',
      true,
      parseCustomUTMParams('campaign=summer sale & more,content=lobby'),
    )
    const params = new URL(result).searchParams

    expect(params.get('utm_source')).toBe('screenly')
    expect(params.get('utm_medium')).toBe('digital-signage')
    expect(params.get('utm_location')).toBe('Lobby')
    expect(params.get('utm_placement')).toBe('qr-display-01')
    expect(params.get('utm_campaign')).toBe('summer sale & more')
    expect(params.get('utm_content')).toBe('lobby')
  })

  test('custom tags override defaults', () => {
    const result = addUTMParamsIf(
      'https://example.com/landing',
      true,
      parseCustomUTMParams('source=instore,medium=poster'),
    )
    const params = new URL(result).searchParams

    expect(params.getAll('utm_source')).toEqual(['instore'])
    expect(params.getAll('utm_medium')).toEqual(['poster'])
  })

  test('custom tags are not added when UTM is disabled', () => {
    const url = 'https://example.com/landing'
    expect(
      addUTMParamsIf(url, false, parseCustomUTMParams('campaign=summer')),
    ).toBe(url)
  })
})
