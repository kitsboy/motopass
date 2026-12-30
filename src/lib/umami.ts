/**
 * Cookie-less Umami analytics — safe no-op wrapper.
 *
 * Nova §9: 6–8 events with a success signal that closes the funnel. Umami runs
 * cookie-less on motopass.giveabit.io. `window.umami` may be absent in dev or
 * before the analytics snippet loads; every call degrades to a no-op so no
 * page ever depends on analytics being present.
 */

type UmamiEvent =
  | 'program_search_started'
  | 'program_open'
  | 'program_add_to_plan'
  | 'plan_compare_started'
  | 'plan_saved'
  | 'plan_shared'
  | 'proof_verify_used'
  | 'apply_status_viewed'
  | 'get_notified_click'

interface UmamiTarget {
  track?: (name: string, data?: Record<string, unknown>) => void
}

export function trackUmami(name: UmamiEvent, data?: Record<string, unknown>): void {
  if (typeof window === 'undefined') return
  const umami = (window as unknown as { umami?: UmamiTarget }).umami
  if (!umami || typeof umami.track !== 'function') return
  try {
    umami.track(name, data)
  } catch {
    /* analytics must never break the page */
  }
}
