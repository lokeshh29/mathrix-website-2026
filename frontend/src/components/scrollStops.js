// Measure in document coordinates. Sticky scenes have their own scroll timelines.
const topOf = node => node.getBoundingClientRect().top + window.scrollY

export function scrollStops(main, bar, max) {
  const home = main.querySelector('.home')
  if (!home || !max || !bar.offsetWidth) return []
  const inset = bar.getBoundingClientRect().bottom + 12
  const space = window.innerHeight - inset
  const stops = [{ top: 0, label: 'Top' }]
  const track = home.querySelector('.sequence')
  if (track) {
    const stage = track.querySelector('.stage')
    const pinned = getComputedStyle(stage).position === 'sticky'
    const travel = track.getBoundingClientRect().height - stage.offsetHeight
    track.querySelectorAll('[data-shot]').forEach((shot, index) => {
      if (!index) return
      const top = pinned
        ? topOf(track) + travel * Number(shot.dataset.rest)
        : topOf(shot) - inset - Math.max(0, (space - shot.offsetHeight) / 2)
      if (top > 0 && top < max) stops.push({ top, label: shot.getAttribute('data-shot') || shot.innerText.replace(/\s+/g, ' ') })
    })
  }

  const story = home.querySelector('.story')
  const programme = home.querySelector('.programme')
  const gallery = home.querySelector('.photo-book .edition-title')
  if (story) {
    const top = topOf(story) - inset - Math.max(0, (space - story.offsetHeight) / 2)
    stops.push({ top, label: 'About Mathrix' })
  }
  if (programme) {
    // The horizontal programme is pinned at the start of its track.
    const top = topOf(programme) - (programme.classList.contains('gallery') ? 0 : inset)
    stops.push({ top, label: 'Scheduled Events' })
  }
  if (gallery) {
    stops.push({ top: Math.min(max, topOf(gallery) - inset), label: 'Mathrix in Pictures' })
  }

  return stops.sort((a, b) => a.top - b.top).map(({ top, label }, i, sorted) => {
    const distance = Math.min(top - (sorted[i-1]?.top ?? -Infinity), (sorted[i+1]?.top ?? Infinity) - top)
    return { top: Math.round(top), label, percent: top / max * 100, width: Math.min(24, bar.offsetWidth * distance / max) }
  })
}
