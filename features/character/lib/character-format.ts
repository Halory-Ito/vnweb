import type {
  CharacterMutationPayload,
  CharacterRecord,
  VndbCharacterDetail,
} from '@/types/character'

const SEX_LABEL_MAP: Record<string, string> = {
  m: '男',
  f: '女',
  b: '双性',
  n: '无性',
}

export const SEX_SELECT_OPTIONS = [
  { value: 'none', label: '未设置' },
  { value: 'f', label: '女' },
  { value: 'm', label: '男' },
  { value: 'b', label: '双性' },
  { value: 'n', label: '无性' },
] as const

export const CHARACTER_PROVIDER_LABELS: Record<string, string> = {
  vndb: 'VNDB',
  bangumi: 'Bangumi',
  ymgal: 'YMGal',
}

export function formatCharacterProviderName(provider: { sourceId: string; name: string }): string {
  return (
    CHARACTER_PROVIDER_LABELS[provider.sourceId.toLowerCase()] ??
    provider.name.replace(/\s*角色$/, '').trim()
  )
}

export type CharacterImportBindingFilter = 'all' | 'bound' | 'unbound'
export type CharacterImportStatusFilter = 'all' | 'imported' | 'unimported'

export const CHARACTER_IMPORT_BINDING_OPTIONS = [
  { value: 'all', label: '关联：全部' },
  { value: 'bound', label: '已关联' },
  { value: 'unbound', label: '未关联' },
] as const

export const CHARACTER_IMPORT_STATUS_OPTIONS = [
  { value: 'all', label: '角色：全部' },
  { value: 'unimported', label: '暂无角色' },
  { value: 'imported', label: '已有角色' },
] as const

export const CHARACTER_SYNC_MODE_OPTIONS = [
  { value: 'merge', label: '智能合并（按角色名去重）' },
  { value: 'replace', label: '覆盖替换（清空旧角色）' },
] as const

export type CharacterNumericFieldConfig = {
  key: keyof CharacterFormState
  id: string
  label: string
  placeholder: string
  min?: number
  max?: number
}

export const CHARACTER_NUMERIC_FIELDS: CharacterNumericFieldConfig[] = [
  { key: 'age', id: 'char-age', label: '年龄', placeholder: '例如 17' },
  {
    key: 'birthdayMonth',
    id: 'char-birth-month',
    label: '生日（月）',
    placeholder: '1-12',
    min: 1,
    max: 12,
  },
  {
    key: 'birthdayDay',
    id: 'char-birth-day',
    label: '生日（日）',
    placeholder: '1-31',
    min: 1,
    max: 31,
  },
  { key: 'height', id: 'char-height', label: '身高 (cm)', placeholder: '例如 160' },
  { key: 'weight', id: 'char-weight', label: '体重 (kg)', placeholder: '例如 45' },
]

export const CHARACTER_MEASUREMENT_FIELDS: CharacterNumericFieldConfig[] = [
  { key: 'bust', id: 'char-bust', label: '胸围 (cm)', placeholder: 'B' },
  { key: 'waist', id: 'char-waist', label: '腰围 (cm)', placeholder: 'W' },
  { key: 'hips', id: 'char-hips', label: '臀围 (cm)', placeholder: 'H' },
]

export type CharacterFormState = {
  gameId: string
  name: string
  original: string
  imageUrl: string
  bloodType: string
  age: string
  height: string
  weight: string
  bust: string
  waist: string
  hips: string
  birthdayMonth: string
  birthdayDay: string
  sexPublic: string
  sexSpoiler: string
  genderPublic: string
  genderSpoiler: string
  description: string
}

export function getCharacterDisplayName(
  character: Pick<CharacterRecord, 'name' | 'original' | 'vndbId'>,
) {
  return character.name || character.original || character.vndbId
}

export function getGameFolderTitle(gameName: string, gameNameCn: string) {
  return gameNameCn.trim() || gameName.trim() || '未命名游戏'
}

export function parseCharacterTuple(raw: string): [string | null, string | null] | null {
  const trimmed = raw.trim()
  if (!trimmed) {
    return null
  }
  try {
    const parsed = JSON.parse(trimmed) as unknown
    if (!Array.isArray(parsed)) {
      return null
    }
    const first = typeof parsed[0] === 'string' ? parsed[0].trim() || null : null
    const second = typeof parsed[1] === 'string' ? parsed[1].trim() || null : null
    if (!first && !second) {
      return null
    }
    return [first, second]
  } catch {
    return null
  }
}

export function formatCharacterBirthday(month: number | null, day: number | null) {
  if (!month || !day) {
    return '-'
  }
  return `${month}月${day}日`
}

export function formatCharacterSexTuple(tuple: [string | null, string | null] | null) {
  if (!tuple) {
    return '-'
  }
  const [publicValue, spoilerValue] = tuple
  const publicText = publicValue ? SEX_LABEL_MAP[publicValue] || publicValue : '-'
  const spoilerText = spoilerValue ? SEX_LABEL_MAP[spoilerValue] || spoilerValue : '-'

  if (publicText === spoilerText) {
    return publicText
  }
  return `${publicText} / ${spoilerText}`
}

export function formatCharacterSex(raw: string) {
  return formatCharacterSexTuple(parseCharacterTuple(raw))
}

export function formatCharacterMeasurements(
  bust: number | null,
  waist: number | null,
  hips: number | null,
) {
  if (bust === null || waist === null || hips === null) {
    return '-'
  }
  return `${bust}/${waist}/${hips} cm`
}

export function buildCharacterInfoRows(
  character: Pick<
    CharacterRecord,
    | 'original'
    | 'age'
    | 'birthdayMonth'
    | 'birthdayDay'
    | 'bloodType'
    | 'height'
    | 'weight'
    | 'bust'
    | 'waist'
    | 'hips'
    | 'sex'
  >,
): Array<{ label: string; value: string }> {
  return [
    { label: '本名', value: character.original || '-' },
    { label: '年龄', value: character.age === null ? '-' : String(character.age) },
    {
      label: '生日',
      value: formatCharacterBirthday(character.birthdayMonth, character.birthdayDay),
    },
    { label: '血型', value: character.bloodType || '-' },
    { label: '身高', value: character.height === null ? '-' : `${character.height} cm` },
    { label: '体重', value: character.weight === null ? '-' : `${character.weight} kg` },
    {
      label: '三围',
      value: formatCharacterMeasurements(character.bust, character.waist, character.hips),
    },
    { label: '性别(公开/剧透)', value: formatCharacterSex(character.sex) },
  ]
}

export function buildVndbCharacterInfoRows(
  character: Pick<
    VndbCharacterDetail,
    | 'original'
    | 'age'
    | 'birthday'
    | 'bloodType'
    | 'height'
    | 'weight'
    | 'bust'
    | 'waist'
    | 'hips'
    | 'sex'
  >,
): Array<{ label: string; value: string }> {
  return buildCharacterInfoRows({
    original: character.original,
    age: character.age,
    birthdayMonth: character.birthday?.[0] ?? null,
    birthdayDay: character.birthday?.[1] ?? null,
    bloodType: character.bloodType,
    height: character.height,
    weight: character.weight,
    bust: character.bust,
    waist: character.waist,
    hips: character.hips,
    sex: character.sex ? JSON.stringify(character.sex) : '',
  })
}

export function createEmptyCharacterForm(gameId = ''): CharacterFormState {
  return {
    gameId,
    name: '',
    original: '',
    imageUrl: '',
    bloodType: '',
    age: '',
    height: '',
    weight: '',
    bust: '',
    waist: '',
    hips: '',
    birthdayMonth: '',
    birthdayDay: '',
    sexPublic: 'none',
    sexSpoiler: 'none',
    genderPublic: '',
    genderSpoiler: '',
    description: '',
  }
}

export function characterToFormState(character: CharacterRecord): CharacterFormState {
  const sexTuple = parseCharacterTuple(character.sex)
  const genderTuple = parseCharacterTuple(character.gender)

  return {
    gameId: String(character.gameId),
    name: character.name || '',
    original: character.original || '',
    imageUrl: character.imageUrl || '',
    bloodType: character.bloodType || '',
    age: character.age === null ? '' : String(character.age),
    height: character.height === null ? '' : String(character.height),
    weight: character.weight === null ? '' : String(character.weight),
    bust: character.bust === null ? '' : String(character.bust),
    waist: character.waist === null ? '' : String(character.waist),
    hips: character.hips === null ? '' : String(character.hips),
    birthdayMonth: character.birthdayMonth === null ? '' : String(character.birthdayMonth),
    birthdayDay: character.birthdayDay === null ? '' : String(character.birthdayDay),
    sexPublic: sexTuple?.[0] || 'none',
    sexSpoiler: sexTuple?.[1] || 'none',
    genderPublic: genderTuple?.[0] || '',
    genderSpoiler: genderTuple?.[1] || '',
    description: character.description || '',
  }
}

const toNullableInt = (value: string) => {
  const trimmed = value.trim()
  if (!trimmed) {
    return null
  }
  const num = Number(trimmed)
  return Number.isFinite(num) ? Math.trunc(num) : null
}

const normalizeSelectTuple = (
  first: string,
  second: string,
): [string | null, string | null] | null => {
  const cleanFirst = first.trim()
  const cleanSecond = second.trim()
  const a = cleanFirst && cleanFirst !== 'none' ? cleanFirst : null
  const b = cleanSecond && cleanSecond !== 'none' ? cleanSecond : null
  return a || b ? [a, b] : null
}

export function formStateToPayload(form: CharacterFormState): CharacterMutationPayload {
  return {
    name: form.name.trim(),
    original: form.original.trim(),
    description: form.description.trim(),
    imageUrl: form.imageUrl.trim(),
    bloodType: form.bloodType.trim(),
    age: toNullableInt(form.age),
    height: toNullableInt(form.height),
    weight: toNullableInt(form.weight),
    bust: toNullableInt(form.bust),
    waist: toNullableInt(form.waist),
    hips: toNullableInt(form.hips),
    birthdayMonth: toNullableInt(form.birthdayMonth),
    birthdayDay: toNullableInt(form.birthdayDay),
    sex: normalizeSelectTuple(form.sexPublic, form.sexSpoiler),
    gender: normalizeSelectTuple(form.genderPublic, form.genderSpoiler),
  }
}

export function getCharacterErrorMessage(error: unknown, fallback: string) {
  const err = error as {
    response?: { data?: { error?: string } }
    message?: string
  }
  return err.response?.data?.error || err.message || fallback
}
