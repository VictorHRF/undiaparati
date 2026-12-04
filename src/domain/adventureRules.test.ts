import { describe, expect, it } from 'vitest'
import { applyAction, DomainError, fisherYates, validateAction } from './adventureRules'
import { createInitialState } from './initialState'
import { giftCollection, revealCost, visibleDeck, wildcardsAvailable, homeProgress, canRevealNewCard } from './adventureSelectors'
import { parseAdventureState } from './stateSchema'
import { HOME_ACTIVITY_IDS, OUTDOOR_OPTION_IDS, type AdventureAction, type AdventureState, type HomeActivityId } from '../types/adventure'
import { fullJourney, resolveStep, toOutdoor, adminJourney, type Step } from '../tests/scenarios'

const identity = (ids: string[]) => ids as typeof OUTDOOR_OPTION_IDS[number][]
let tick = 0
const ctx = () => ({ now: new Date(Date.UTC(2026, 11, 5, 14, 0, tick++)).toISOString(), shuffle: identity })

function run(steps: Step[], state = createInitialState()): AdventureState {
  return steps.reduce((s, step) => applyAction(s, resolveStep(step, s), ctx()), state)
}

function expectError(s: AdventureState, action: AdventureAction, code: string) {
  try {
    applyAction(s, action, ctx())
  } catch (e) {
    expect(e).toBeInstanceOf(DomainError)
    expect((e as DomainError).code).toBe(code)
    return
  }
  throw new Error(`Se esperaba ${code}`)
}

const permutations = (xs: HomeActivityId[]): HomeActivityId[][] =>
  xs.length <= 1 ? [xs] : xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p]))

describe('Escenario 1 — inicio', () => {
  it('inicia la aventura, registra el ramo y desbloquea el desayuno', () => {
    const s = run([{ type: 'START_ADVENTURE' }])
    expect(s.started).toBe(true)
    expect(s.chapters.welcome.status).toBe('COMPLETED')
    expect(s.chapters.breakfast.status).toBe('AVAILABLE')
    expect(s.currentChapterId).toBe('breakfast')
    expect(s.gifts.flowers.status).toBe('RECEIVED')
    expect(s.receivedGiftOrder).toEqual(['flowers'])
    expectError(s, { type: 'START_ADVENTURE' }, 'ALREADY_DONE')
  })

  it('no muta el estado original', () => {
    const initial = createInitialState()
    const copy = structuredClone(initial)
    applyAction(initial, { type: 'START_ADVENTURE' }, ctx())
    expect(initial).toEqual(copy)
  })
})

describe('Escenario 2 — actividad fija', () => {
  it('revela, completa y avanza al capítulo 3', () => {
    let s = run([{ type: 'START_ADVENTURE' }, { type: 'REVEAL_FIXED_ACTIVITY', activityId: 'breakfast' }])
    expect(s.activities.breakfast.status).toBe('IN_PROGRESS')
    expect(s.currentActivityId).toBe('breakfast')
    expectError(s, { type: 'REVEAL_FIXED_ACTIVITY', activityId: 'breakfast' }, 'ALREADY_DONE')
    s = run([{ type: 'COMPLETE_ACTIVITY', activityId: 'breakfast' }], s)
    expect(s.chapters.breakfast.status).toBe('COMPLETED')
    expect(s.chapters.home.status).toBe('AVAILABLE')
    expect(HOME_ACTIVITY_IDS.every((a) => s.activities[a].status === 'AVAILABLE')).toBe(true)
    expect(s.currentActivityId).toBeNull()
  })
})

describe('Escenario 3 — orden libre (las seis combinaciones)', () => {
  for (const order of permutations([...HOME_ACTIVITY_IDS])) {
    it(order.join(' → '), () => {
      const base = run(toOutdoor([]))
      let s = base
      order.forEach((id, i) => {
        expect(s.chapters.home.status).not.toBe('COMPLETED')
        s = run([{ type: 'SELECT_HOME_ACTIVITY', activityId: id }], s)
        // no se puede iniciar otra mientras una está en curso
        const other = order.find((x) => x !== id && s.activities[x].status === 'AVAILABLE')
        if (other) expectError(s, { type: 'SELECT_HOME_ACTIVITY', activityId: other }, 'ACTIVITY_IN_PROGRESS')
        s = run([{ type: 'COMPLETE_ACTIVITY', activityId: id }], s)
        const gift = id === 'ping-pong' ? 'board-game' : id === 'massage' ? 'crocs' : 'mario-keychain'
        expect(s.gifts[gift].status).toBe('UNLOCKED')
        s = run([{ type: 'RECEIVE_GIFT', giftId: gift }], s)
        expect(homeProgress(s)).toEqual({ completed: i + 1, total: 3, giftsReceived: i + 1 })
      })
      expect(s.home.order).toEqual(order)
      expect(s.chapters.home.status).toBe('COMPLETED')
      expect(s.chapters.outdoor.status).toBe('AVAILABLE')
      expect(s.outdoor.deck).toHaveLength(5)
      const gifts = s.receivedGiftOrder
      expect(new Set(gifts).size).toBe(gifts.length)
      expect(giftCollection(s).map((g) => g.giftId).slice(1, 4)).toEqual(
        order.map((id) => (id === 'ping-pong' ? 'board-game' : id === 'massage' ? 'crocs' : 'mario-keychain')),
      )
    })
  }

  it('no permite repetir una actividad completada', () => {
    const s = run(toOutdoor(['massage']))
    expectError(s, { type: 'SELECT_HOME_ACTIVITY', activityId: 'massage' }, 'ALREADY_DONE')
  })
})

describe('Escenario 4 — regalos duplicados', () => {
  it('pulsar varias veces completar/recibir no duplica', () => {
    let s = run([...toOutdoor([]), { type: 'SELECT_HOME_ACTIVITY', activityId: 'ping-pong' }, { type: 'COMPLETE_ACTIVITY', activityId: 'ping-pong' }])
    expectError(s, { type: 'COMPLETE_ACTIVITY', activityId: 'ping-pong' }, 'ALREADY_DONE')
    s = run([{ type: 'RECEIVE_GIFT', giftId: 'board-game' }], s)
    expectError(s, { type: 'RECEIVE_GIFT', giftId: 'board-game' }, 'ALREADY_DONE')
    expect(s.receivedGiftOrder).toEqual(['flowers', 'board-game'])
    expect(s.home.order).toEqual(['ping-pong'])
  })
})

describe('Escenarios 5–7, 9 — cartas y comodines', () => {
  const atOutdoor = () => run(toOutdoor())

  it('5: revela una carta gratis y la acepta sin usar comodines', () => {
    let s = run([{ type: 'REVEAL_RANDOM_CARD', index: 2 }], atOutdoor())
    expect(s.outdoor.revealed).toEqual([s.outdoor.deck[2]])
    expect(s.outdoor.wildcards.used).toBe(0)
    s = run([{ type: 'CONFIRM_OUTDOOR_SELECTION', optionId: s.outdoor.deck[2] }], s)
    expect(s.outdoor.confirmed).toBe(true)
    expect(s.activities.outdoor.status).toBe('IN_PROGRESS')
    expect(s.currentActivityId).toBe('outdoor')
    expectError(s, { type: 'REVEAL_RANDOM_CARD', index: 0 }, 'ALREADY_DONE')
  })

  it('6: descubre tres con dos comodines y volver a una revelada no cuesta', () => {
    let s = run(
      [
        { type: 'REVEAL_RANDOM_CARD', index: 0 },
        { type: 'REVEAL_RANDOM_CARD', index: 1 },
        { type: 'REVEAL_RANDOM_CARD', index: 2 },
      ],
      atOutdoor(),
    )
    expect(s.outdoor.revealed).toHaveLength(3)
    expect(s.outdoor.wildcards.used).toBe(2)
    expect(wildcardsAvailable(s, 'outdoor')).toBe(0)
    expect(canRevealNewCard(s)).toBe(false)
    expectError(s, { type: 'REVEAL_RANDOM_CARD', index: 3 }, 'NO_WILDCARDS')
    s = run([{ type: 'SELECT_REVEALED_OPTION', optionId: s.outdoor.deck[0] }, { type: 'REVEAL_RANDOM_CARD', index: 1 }], s)
    expect(s.outdoor.wildcards.used).toBe(2)
    expect(s.outdoor.selected).toBe(s.outdoor.deck[1])
  })

  it('7: el mazo se genera una sola vez y sobrevive a la serialización', () => {
    const s = run([{ type: 'REVEAL_RANDOM_CARD', index: 0 }], atOutdoor())
    const reloaded = parseAdventureState(JSON.parse(JSON.stringify(s)))!
    expect(reloaded.outdoor).toEqual(s.outdoor)
    const again = applyAction(reloaded, { type: 'REVEAL_RANDOM_CARD', index: 0 }, { now: 'x', shuffle: () => [] })
    expect(again.outdoor.deck).toEqual(s.outdoor.deck)
  })

  it('9: validar sin confirmar no consume comodines', () => {
    const s = run([{ type: 'REVEAL_RANDOM_CARD', index: 0 }], atOutdoor())
    expect(validateAction(s, { type: 'REVEAL_RANDOM_CARD', index: 1 })).toBeNull()
    expect(s.outdoor.wildcards.used).toBe(0)
  })

  it('fisherYates conserva los elementos', () => {
    const shuffled = fisherYates(OUTDOOR_OPTION_IDS, () => 0.42)
    expect([...shuffled].sort()).toEqual([...OUTDOOR_OPTION_IDS].sort())
  })
})

describe('Escenario 8 — comodín gastronómico', () => {
  const atLunch = () => {
    let s = run([...toOutdoor(), { type: 'REVEAL_RANDOM_CARD', index: 0 }])
    s = run([{ type: 'CONFIRM_OUTDOOR_SELECTION', optionId: s.outdoor.deck[0] }, { type: 'COMPLETE_ACTIVITY', activityId: 'outdoor' }], s)
    return s
  }
  it('pizza → sushi consume un comodín y luego se confirma', () => {
    let s = run([{ type: 'SELECT_FOOD', optionId: 'pizza' }], atLunch())
    expect(s.lunch.wildcards.used).toBe(0)
    expectError(s, { type: 'CHANGE_FOOD_SELECTION', optionId: 'pizza' }, 'ALREADY_DONE')
    s = run([{ type: 'CHANGE_FOOD_SELECTION', optionId: 'sushi' }], s)
    expect(s.lunch.wildcards.used).toBe(1)
    expectError(s, { type: 'CHANGE_FOOD_SELECTION', optionId: 'wings' }, 'NO_WILDCARDS')
    s = run([{ type: 'CONFIRM_FOOD_SELECTION', optionId: 'sushi' }], s)
    expect(s.lunch.confirmed).toBe(true)
    expect(s.lunch.history).toEqual(['pizza', 'sushi'])
    expectError(s, { type: 'CHANGE_FOOD_SELECTION', optionId: 'wings' }, 'ALREADY_DONE')
  })
})

describe('Escenarios 12 y 18 — disponibilidad', () => {
  const atOutdoor = () => run(toOutdoor())
  const disable = (ids: string[]): AdventureAction[] =>
    ids.map((id) => ({ type: 'ADMIN_SET_OPTION_ENABLED', kind: 'outdoor', optionId: id as never, enabled: false }))

  it('12: go karts deshabilitado no puede revelarse ni confirmarse', () => {
    let s = run(disable(['go-karts']), atOutdoor())
    const idx = s.outdoor.deck.indexOf('go-karts')
    expectError(s, { type: 'REVEAL_RANDOM_CARD', index: idx }, 'OPTION_DISABLED')
    expect(visibleDeck(s).map((c) => c.optionId)).not.toContain('go-karts')
    // revelada antes y deshabilitada después: se muestra pero no se confirma
    s = run([{ type: 'ADMIN_SET_OPTION_ENABLED', kind: 'outdoor', optionId: 'go-karts', enabled: true }, { type: 'REVEAL_RANDOM_CARD', index: idx }], s)
    s = run(disable(['go-karts']), s)
    expect(visibleDeck(s).find((c) => c.optionId === 'go-karts')?.disabled).toBe(true)
    expectError(s, { type: 'CONFIRM_OUTDOOR_SELECTION', optionId: 'go-karts' }, 'OPTION_DISABLED')
    // la siguiente carta es gratis porque lo revelado quedó deshabilitado
    expect(revealCost(s)).toBe(0)
  })

  it('18: con una sola opción habilitada se elige sin comodines; sin opciones hay estado recuperable', () => {
    let s = run(disable(['bowling', 'go-karts', 'park-bike', 'mini-golf']), atOutdoor())
    expect(visibleDeck(s)).toHaveLength(1)
    s = run([{ type: 'REVEAL_RANDOM_CARD', index: s.outdoor.deck.indexOf('board-games') }], s)
    expect(s.outdoor.wildcards.used).toBe(0)
    s = run(disable(['board-games']), s)
    expect(visibleDeck(s).filter((c) => !c.disabled)).toHaveLength(0)
    s = run([{ type: 'ADMIN_SET_OPTION_ENABLED', kind: 'outdoor', optionId: 'bowling', enabled: true }], s)
    s = run([{ type: 'REVEAL_RANDOM_CARD', index: s.outdoor.deck.indexOf('bowling') }], s)
    expect(s.outdoor.wildcards.used).toBe(0)
    s = run([{ type: 'CONFIRM_OUTDOOR_SELECTION', optionId: 'bowling' }], s)
    expect(s.outdoor.confirmed).toBe(true)
  })

  it('deshabilitar la opción confirmada no la sustituye automáticamente', () => {
    let s = run([{ type: 'REVEAL_RANDOM_CARD', index: 0 }], atOutdoor())
    const chosen = s.outdoor.deck[0]
    s = run([{ type: 'CONFIRM_OUTDOOR_SELECTION', optionId: chosen }, ...disable([chosen])], s)
    expect(s.outdoor.selected).toBe(chosen)
    expect(s.outdoor.confirmed).toBe(true)
    s = run([{ type: 'ADMIN_REOPEN_SELECTION', kind: 'outdoor' }], s)
    expect(s.currentActivityId).toBeNull()
    expect(revealCost(s)).toBe(0)
  })
})

describe('Escenario 19 — finalización', () => {
  it('completa el recorrido con los errores esperados', () => {
    let s = createInitialState()
    const errors: string[] = []
    for (const step of fullJourney) {
      try {
        s = applyAction(s, resolveStep(step, s), ctx())
      } catch (e) {
        errors.push((e as DomainError).code)
      }
    }
    expect(errors).toEqual([
      'NOT_STARTED', 'ALREADY_DONE', 'CHAPTER_LOCKED', 'ALREADY_DONE', 'ACTIVITY_IN_PROGRESS', 'GIFT_LOCKED', 'ALREADY_DONE',
      'INVALID_ACTION', 'OPTION_DISABLED', 'NO_WILDCARDS', 'INVALID_ACTION', 'CHAPTER_LOCKED', 'OPTION_DISABLED',
      'INVALID_TRANSITION', 'ALREADY_DONE', 'NO_WILDCARDS', 'INVALID_TRANSITION', 'GIFT_NOT_RECEIVED',
    ])
    expect(s.finished).toBe(true)
    expect(Object.values(s.chapters).every((c) => c.status === 'COMPLETED')).toBe(true)
    expect(Object.values(s.gifts).every((g) => g.status === 'RECEIVED')).toBe(true)
    expect(s.receivedGiftOrder).toEqual(['flowers', 'mario-keychain', 'board-game', 'final-gift', 'crocs']) // crocs corregido por el admin al final
    expect(s.outdoor.wildcards).toEqual({ granted: 3, used: 3 })
    expect(s.lunch.selected).toBe('wings') // corrección del admin
    expect(parseAdventureState(s)).not.toBeNull()
  })
})

describe('Escenario 20 — reinicio y acciones administrativas', () => {
  it('reinicio conserva memoryEpoch y ajustes', () => {
    let s = run([{ type: 'START_ADVENTURE' }, { type: 'ADMIN_UPDATE_SETTINGS', showHintsBeforeReveal: false }])
    s = { ...s, memoryEpoch: 3 }
    s = run([{ type: 'ADMIN_RESET_PROGRESS' }], s)
    expect(s.started).toBe(false)
    expect(s.memoryEpoch).toBe(3)
    expect(s.settings.showHintsBeforeReveal).toBe(false)
  })

  it('recorrido administrativo', () => {
    let s = createInitialState()
    const errors: string[] = []
    for (const step of adminJourney) {
      try {
        s = applyAction(s, resolveStep(step, s), ctx())
      } catch (e) {
        errors.push((e as DomainError).code)
      }
    }
    expect(errors).toEqual(['NOT_STARTED', 'INVALID_ACTION', 'ALREADY_DONE', 'CHAPTER_LOCKED', 'INVALID_ACTION', 'INVALID_ACTION'])
    expect(s.started).toBe(true)
    expect(s.chapters.breakfast.status).toBe('AVAILABLE')
  })

  it('restaurar valida el respaldo', () => {
    const s = run([{ type: 'START_ADVENTURE' }])
    expectError(s, { type: 'ADMIN_RESTORE_STATE', state: { foo: 1 } as never }, 'INVALID_STATE')
    const restored = applyAction({ ...s, memoryEpoch: 2 }, { type: 'ADMIN_RESTORE_STATE', state: createInitialState() }, ctx())
    expect(restored.started).toBe(false)
    expect(restored.memoryEpoch).toBe(2)
  })

  it('el capítulo final requiere recibir el regalo y termina la aventura', () => {
    const s = run([
      { type: 'START_ADVENTURE' },
      ...(['breakfast', 'home', 'outdoor', 'lunch', 'dessert'] as const).map((c): AdventureAction => ({ type: 'ADMIN_SKIP_CHAPTER', chapterId: c })),
      { type: 'REVEAL_FIXED_ACTIVITY', activityId: 'final' },
    ])
    expect(s.gifts['final-gift'].status).toBe('UNLOCKED')
    expectError(s, { type: 'COMPLETE_ACTIVITY', activityId: 'final' }, 'GIFT_NOT_RECEIVED')
    const done = run([{ type: 'RECEIVE_GIFT', giftId: 'final-gift' }, { type: 'COMPLETE_ACTIVITY', activityId: 'final' }], s)
    expect(done.finished).toBe(true)
    expect(done.chapters.home.status).toBe('SKIPPED')
  })
})

describe('Tarjetas misteriosas', () => {
  const toHome = (): AdventureState =>
    run([{ type: 'START_ADVENTURE' }, { type: 'REVEAL_FIXED_ACTIVITY', activityId: 'breakfast', cardIndex: 1 }, { type: 'COMPLETE_ACTIVITY', activityId: 'breakfast' }])

  it('desayuno: cualquiera de las tres tarjetas revela los chilaquiles y guarda la tarjeta', () => {
    for (const cardIndex of [0, 1, 2]) {
      const s = run([{ type: 'START_ADVENTURE' }, { type: 'REVEAL_FIXED_ACTIVITY', activityId: 'breakfast', cardIndex }])
      expect(s.currentActivityId).toBe('breakfast')
      expect(s.activities.breakfast.status).toBe('IN_PROGRESS')
      expect(s.mystery!.breakfastCard).toBe(cardIndex)
      expect(wildcardsAvailable(s, 'outdoor') + wildcardsAvailable(s, 'lunch')).toBe(3)
      expectError(s, { type: 'REVEAL_FIXED_ACTIVITY', activityId: 'breakfast', cardIndex: (cardIndex + 1) % 3 }, 'ALREADY_DONE')
    }
  })

  it('casa: tres rondas sin repetir, con su regalo y el orden real', () => {
    let s = toHome()
    const picked: HomeActivityId[] = []
    for (let round = 1; round <= 3; round++) {
      const pendingBefore = HOME_ACTIVITY_IDS.filter((a) => !picked.includes(a))
      s = applyAction(s, { type: 'DRAW_HOME_ACTIVITY', cardIndex: round % 3 }, ctx())
      const id = s.currentActivityId as HomeActivityId
      expect(pendingBefore).toContain(id)
      expect(s.mystery!.homeRounds.at(-1)).toMatchObject({ round, cardIndex: round % 3, activityId: id })
      expectError(s, { type: 'DRAW_HOME_ACTIVITY', cardIndex: 0 }, 'ACTIVITY_IN_PROGRESS')
      s = applyAction(s, { type: 'COMPLETE_ACTIVITY', activityId: id }, ctx())
      picked.push(id)
      const gift = { 'ping-pong': 'board-game', massage: 'crocs', 'mario-kart': 'mario-keychain' }[id] as 'crocs'
      expect(s.gifts[gift].status).toBe('UNLOCKED')
      s = applyAction(s, { type: 'RECEIVE_GIFT', giftId: gift }, ctx())
    }
    expect(new Set(picked).size).toBe(3)
    expect(s.home.order).toEqual(picked)
    expect(s.chapters.home.status).toBe('COMPLETED')
    expect(homeProgress(s)).toEqual({ completed: 3, total: 3, giftsReceived: 3 })
    expectError(s, { type: 'DRAW_HOME_ACTIVITY', cardIndex: 0 }, 'ALREADY_DONE')
  })

  it('casa: la tercera ronda siempre revela la última pendiente', () => {
    let s = toHome()
    s = applyAction(s, { type: 'DRAW_HOME_ACTIVITY', cardIndex: 0 }, { ...ctx(), pickHome: () => 'massage' })
    s = applyAction(s, { type: 'COMPLETE_ACTIVITY', activityId: 'massage' }, ctx())
    s = applyAction(s, { type: 'DRAW_HOME_ACTIVITY', cardIndex: 0 }, { ...ctx(), pickHome: (p) => p[p.length - 1] })
    s = applyAction(s, { type: 'COMPLETE_ACTIVITY', activityId: s.currentActivityId! }, ctx())
    for (const cardIndex of [0, 1, 2]) {
      const last = applyAction(s, { type: 'DRAW_HOME_ACTIVITY', cardIndex }, ctx())
      expect(last.currentActivityId).toBe('ping-pong')
    }
  })

  it('el sorteo nunca acepta una actividad ya terminada', () => {
    let s = toHome()
    s = applyAction(s, { type: 'DRAW_HOME_ACTIVITY', cardIndex: 0 }, { ...ctx(), pickHome: () => 'massage' })
    s = applyAction(s, { type: 'COMPLETE_ACTIVITY', activityId: 'massage' }, ctx())
    expect(() => applyAction(s, { type: 'DRAW_HOME_ACTIVITY', cardIndex: 0 }, { ...ctx(), pickHome: () => 'massage' })).toThrow(DomainError)
  })

  it('valida el índice de tarjeta', () => {
    const s = toHome()
    for (const cardIndex of [-1, 3, 0.5, Number.NaN]) expectError(s, { type: 'DRAW_HOME_ACTIVITY', cardIndex }, 'INVALID_ACTION')
    expectError(s, { type: 'DRAW_HOME_ACTIVITY', cardIndex: '1' } as never, 'INVALID_ACTION')
  })

  it('estados anteriores sin «mystery» se completan al usarse y pasan la validación', () => {
    const legacy = createInitialState() as Partial<AdventureState>
    delete legacy.mystery
    expect(parseAdventureState(legacy)).not.toBeNull()
    const s = run([{ type: 'START_ADVENTURE' }, { type: 'REVEAL_FIXED_ACTIVITY', activityId: 'breakfast', cardIndex: 0 }], legacy as AdventureState)
    expect(s.mystery).toEqual({ breakfastCard: 0, dessertCard: null, homeRounds: [] })
    const plain = run([{ type: 'START_ADVENTURE' }, { type: 'REVEAL_FIXED_ACTIVITY', activityId: 'breakfast' }], legacy as AdventureState)
    expect(plain.mystery).toBeUndefined()
  })

  it('el esquema rechaza tarjetas o rondas inválidas', () => {
    const base = createInitialState()
    expect(parseAdventureState({ ...base, mystery: { ...base.mystery, dessertCard: 5 } })).toBeNull()
    expect(parseAdventureState({ ...base, mystery: { ...base.mystery, homeRounds: [{ round: 1, cardIndex: 0, activityId: 'lunch', revealedAt: null }] } })).toBeNull()
  })
})
