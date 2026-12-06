import type { Pack } from '~/engine/schema'

/** Who you are in the room. The doctor conducts on the delivery bench. Midwife and nurse each keep their own action. */
export type RoleId = 'doctor' | 'midwife' | 'nurse'

export type RoleBrief = {
  id: RoleId
  /** Short name on the bezel and the title menu. */
  short: string
  /** One line under the menu choice. */
  blurb: string
  /** Who the prep lines are said to. The step still targets the same person in the room. */
  partner: string
  stem: string
  prepHint: string
  prep: [string, string, string, string]
}

export const ROLES: Record<RoleId, RoleBrief> = {
  doctor: {
    id: 'doctor',
    short: 'Doctor',
    blurb: 'You conduct the birth',
    partner: 'Ms Chiu',
    stem: 'A&E resuscitation room.\nMrs Lai, 29, is at 39 weeks in her second pregnancy. The pregnancy has been normal. The head is crowning.\n\nYou are the doctor. Midwife Ms Chiu is with you. Conduct the delivery and the third stage.',
    prepHint: 'Ask Ms Chiu: neonatal nurse, the pack, warmth, oxytocin 10 IU.',
    prep: [
      'Ms Chiu, stay with me. Neonatal nurse for the baby.',
      'PPE on; sterile delivery pack, two clamps and scissors',
      'Warm towels, a hat, and the resuscitaire on',
      'Draw up oxytocin 10 IU for the third stage',
    ],
  },
  midwife: {
    id: 'midwife',
    short: 'Midwife',
    blurb: 'You conduct the birth',
    partner: 'Ms Wong',
    stem: 'A&E resuscitation room.\nMrs Lai, 29, is at 39 weeks in her second pregnancy. The pregnancy has been normal. The head is crowning.\n\nYou are a midwife. You conduct this imminent delivery. A&E nurse Ms Wong assists you.',
    prepHint: 'Ask Ms Wong: neonatal nurse, the pack, warmth, oxytocin 10 IU drawn up and labelled.',
    prep: [
      'Ms Wong, call the neonatal nurse and stay with Mrs Lai',
      'Open the sterile pack; PPE, two clamps and scissors',
      'Warm towels, a hat, resuscitaire checked and on',
      'Draw up oxytocin 10 IU and label it for the third stage',
    ],
  },
  nurse: {
    id: 'nurse',
    short: 'A&E nurse',
    blurb: 'You assist the birth',
    partner: 'Ms Chiu',
    stem: 'A&E resuscitation room.\nMrs Lai, 29, is at 39 weeks in her second pregnancy. The pregnancy has been normal. The head is crowning.\n\nYou are Nurse Wong (A&E). Team up with Midwife Ms Chiu as the mother team.',
    prepHint: 'Nursing management: call both nurses, set out the pack, warmth, oxytocin drawn up and labelled.',
    prep: [
      'Call Ms Chiu and the neonatal nurse: one for Mrs Lai, one for the baby',
      'Set out the sterile pack and PPE for the midwife: two clamps and scissors',
      'Warm towels, a hat, and the resuscitaire checked and on',
      'Draw up oxytocin 10 IU, label it, and keep it ready',
    ],
  },
}

const ROLE_KEY = 'nurserpg:role'

export function parseRole(value: unknown): RoleId {
  return value === 'doctor' || value === 'midwife' || value === 'nurse' ? value : 'nurse'
}

export function writeRole(role: RoleId) {
  try {
    localStorage.setItem(ROLE_KEY, role)
  } catch {
    // Private mode: the address still carries the role.
  }
}

export function readRole(): RoleId {
  try {
    return parseRole(localStorage.getItem(ROLE_KEY))
  } catch {
    return 'nurse'
  }
}

function keeps(role: RoleId, id: string) {
  if (role === 'nurse') return id === 'nurse'
  if (role === 'midwife') return id === 'midwife'
  return id !== 'nurse' && id !== 'midwife'
}

/**
 * The pack from the loader is left untouched.
 * The nurse keeps only her action. The midwife keeps only hers. The doctor keeps prep, the birth, and the third stage.
 */
export function applyRole(pack: Pack, role: RoleId): Pack {
  const brief = ROLES[role]
  const actions = pack.actions
    .filter((action) => keeps(role, action.id))
    .map((action) => {
      if (role !== 'doctor' || action.id !== 'prep' || !action.options) return action
      return {
        ...action,
        hint: brief.prepHint,
        options: action.options.map((opt, i) => ({ ...opt, label: brief.prep[i] ?? opt.label })),
      }
    })
  const ids = new Set(actions.map((action) => action.id))
  const markIds = new Set<string>()
  for (const action of actions) {
    for (const id of action.marksChecklistIds ?? []) markIds.add(id)
    for (const opt of action.options ?? []) for (const id of opt.marksChecklistIds ?? []) markIds.add(id)
  }
  return {
    ...pack,
    title: role === 'nurse' ? `${brief.short} · Imminent birth` : `${brief.short} · Normal delivery`,
    meta: { ...pack.meta, stem: brief.stem },
    cast: pack.cast.map((person) => ({ ...person })),
    actions,
    phases: (pack.phases ?? [])
      .filter((phase) => phase.steps.every((id) => keeps(role, id)))
      .map((phase) => ({ ...phase, steps: [...phase.steps] })),
    goldPath: pack.goldPath.filter((id) => ids.has(id)),
    marks: pack.marks.filter((mark) => markIds.has(mark.id)),
  }
}
