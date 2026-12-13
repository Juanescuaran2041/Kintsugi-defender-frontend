import { describe, expect, it } from 'vitest'
import { dashboardReducer, parseRunIds } from './dashboard'

describe('dashboard state', () => {
  it('adds a run first, selects it and never duplicates it', () => {
    const start = { selectedRunId: 'a', runIds: ['a', 'b'], runStatusCache: {}, statusError: null }
    expect(dashboardReducer(start, { type: 'ADD_RUN', runId: 'b' })).toMatchObject({
      selectedRunId: 'b',
      runIds: ['b', 'a'],
    })
  })

  it('ignores corrupt stored run ids', () => {
    expect(parseRunIds('{oops')).toEqual([])
    expect(parseRunIds('{"a":1}')).toEqual([])
    expect(parseRunIds('["a",2,null]')).toEqual(['a'])
    expect(parseRunIds(null)).toEqual([])
  })
})
