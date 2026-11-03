// GitHub contribution calendar, fetched once at build time (public page, no token)

export interface Contributions {
  total: number
  weeks: number
  days: { week: number; weekday: number; level: number }[]
}

let cache: Promise<Contributions | null> | undefined

export function getContributions(user: string): Promise<Contributions | null> {
  cache ??= load(user)
  return cache
}

async function load(user: string): Promise<Contributions | null> {
  try {
    const response = await fetch(`https://github.com/users/${user}/contributions`)
    if (!response.ok) return null
    const html = await response.text()

    // Each cell: <td … id="contribution-day-component-{weekday}-{week}" data-level="0-4" …>
    const days = [...html.matchAll(/<td[^>]*ContributionCalendar-day[^>]*>/g)].flatMap(([td]) => {
      const position = td.match(/contribution-day-component-(\d)-(\d+)/)
      const level = td.match(/data-level="(\d)"/)
      if (!position || !level) return []
      return [{ weekday: +position[1], week: +position[2], level: +level[1] }]
    })
    const total = html.match(/([\d,]+)\s+contributions?\s+in the last year/)

    if (days.length === 0 || !total) return null
    return {
      total: Number(total[1].replaceAll(",", "")),
      weeks: Math.max(...days.map((day) => day.week)) + 1,
      days,
    }
  } catch {
    // Offline build: the link simply has no preview card
    return null
  }
}
