export const LOCALES = {
  en: "English",
  fr: "Français",
} as const

export const defaultLocale = "en" as const

export type Locale = keyof typeof LOCALES

type NestedKeyOf<T extends object> = {
  [K in keyof T & string]: T[K] extends object ? `${K}.${NestedKeyOf<T[K]>}` : K
}[keyof T & string]

export type TranslationKey<T extends { en: object; fr: object }> = NestedKeyOf<
  T[typeof defaultLocale]
>

function resolvePath(obj: object, path: string): string | undefined {
  return path.split(".").reduce<unknown>((acc, segment) => {
    if (acc !== null && typeof acc === "object" && segment in acc) {
      return (acc as Record<string, unknown>)[segment]
    }
    return undefined
  }, obj) as string | undefined
}

type InterpolationParams<TValue> = Record<string, string | TValue>

export function useTranslations<T extends { en: object; fr: object }>(
  lang: Locale,
  json: T
): {
  (key: NestedKeyOf<T[typeof defaultLocale]>): string
  <TValue>(
    key: NestedKeyOf<T[typeof defaultLocale]>,
    params: InterpolationParams<TValue>
  ): (string | TValue)[]
}

export function useTranslations<T extends { en: object; fr: object }>(
  lang: Locale,
  json: T
) {
  const messages = json[lang]
  const fallback = json[defaultLocale]

  function t<TValue>(
    key: TranslationKey<T>,
    params?: InterpolationParams<TValue>
  ): string | (string | TValue)[] {
    const raw = resolvePath(messages, key) ?? resolvePath(fallback, key) ?? key

    if (!params) return raw

    const parts = raw.split(/(\{[^}]+\})/)

    return parts.reduce<(string | TValue)[]>((acc, part) => {
      const match = part.match(/^\{([^}]+)\}$/)
      if (match) {
        const value = params[match[1]]
        if (value !== undefined) {
          acc.push(value)
          return acc
        }
      }
      if (typeof acc[acc.length - 1] === "string") {
        ;(acc[acc.length - 1] as string) += part
      } else {
        acc.push(part)
      }
      return acc
    }, [])
  }

  return t
}
