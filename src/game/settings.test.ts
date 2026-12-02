import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import { applyTextStyle, parseTextStyle, useSettings } from './settings'

const KEY = 'nurserpg:settings'

function memoryStorage() {
  const data = new Map<string, string>()
  const storage: Storage = {
    getItem: (k) => (data.has(k) ? data.get(k)! : null),
    setItem: (k, v) => {
      data.set(k, String(v))
    },
    removeItem: (k) => {
      data.delete(k)
    },
    clear: () => {
      data.clear()
    },
    key: (i) => [...data.keys()][i] ?? null,
    get length() {
      return data.size
    },
  }
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true })
  return data
}

function stubDocument() {
  const element = { dataset: {} as DOMStringMap }
  Object.defineProperty(globalThis, 'document', {
    value: { documentElement: element },
    configurable: true,
  })
  return element
}

function resetStore() {
  useSettings.setState({
    sound: true,
    labels: false,
    patientLang: 'zh',
    coach: 'guided',
    difficulty: 'normal',
    patientModel: 'realistic',
    customModelName: null,
    walkSpeed: 1,
    animSpeed: 1,
    textStyle: 'pixel',
    loaded: false,
  })
}

let html: { dataset: DOMStringMap }

beforeEach(() => {
  memoryStorage()
  html = stubDocument()
  resetStore()
})

afterEach(() => {
  resetStore()
})

test('text style defaults to Pixel and is the type used by the nurse UI', () => {
  assert.equal(parseTextStyle(undefined), 'pixel')
  assert.equal(parseTextStyle('nope'), 'pixel')
  assert.equal(parseTextStyle('studio'), 'studio')
  assert.equal(useSettings.getState().textStyle, 'pixel')
  useSettings.getState().load()
  assert.equal(useSettings.getState().textStyle, 'pixel')
  assert.equal(useSettings.getState().loaded, true)
  assert.equal(document.documentElement.dataset.textStyle, 'pixel')
})

test('text style persists and swaps the typography attribute', () => {
  useSettings.getState().load()
  useSettings.getState().toggleTextStyle()
  assert.equal(useSettings.getState().textStyle, 'studio')
  assert.equal(document.documentElement.dataset.textStyle, 'studio')
  const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as { textStyle?: string; sound?: boolean }
  assert.equal(saved.textStyle, 'studio')

  useSettings.getState().toggleSound()
  const afterSound = JSON.parse(localStorage.getItem(KEY) ?? '{}') as { textStyle?: string; sound?: boolean }
  assert.equal(afterSound.textStyle, 'studio')
  assert.equal(afterSound.sound, false)

  resetStore()
  assert.equal(useSettings.getState().textStyle, 'pixel')
  useSettings.getState().load()
  assert.equal(useSettings.getState().textStyle, 'studio')
  assert.equal(document.documentElement.dataset.textStyle, 'studio')

  useSettings.getState().toggleTextStyle()
  assert.equal(useSettings.getState().textStyle, 'pixel')
  assert.equal(document.documentElement.dataset.textStyle, 'pixel')
})

test('applyTextStyle writes the document attribute the nurse CSS keys on', () => {
  applyTextStyle('studio')
  assert.equal(document.documentElement.dataset.textStyle, 'studio')
  applyTextStyle('pixel')
  assert.equal(document.documentElement.dataset.textStyle, 'pixel')
})

test('an older save without textStyle loads as Pixel', () => {
  localStorage.setItem(KEY, JSON.stringify({ sound: false, labels: true }))
  useSettings.getState().load()
  assert.equal(useSettings.getState().textStyle, 'pixel')
  assert.equal(useSettings.getState().sound, false)
  assert.equal(document.documentElement.dataset.textStyle, 'pixel')
})
