// doji website: remembers the chosen language and points the download block at the visitor's system.
(() => {
  // When doji publishes installers (phase 4), put each system's asset URL here, e.g.
  // 'https://github.com/dojicharts/doji/releases/latest/download/<asset name>'
  const INSTALLERS = { mac: null, windows: null, linux: null }

  const detectSystem = () => {
    const sources = [navigator.userAgentData?.platform, navigator.platform, navigator.userAgent].filter(Boolean)
    const all = sources.join(' ')
    if (/android|iphone|ipad|ipod/i.test(all)) return 'phone'
    if (/\bcros\b|chrome ?os/i.test(all)) return null
    for (const source of sources) {
      // iPadOS says it is a Mac, but it has a touch screen.
      if (/mac/i.test(source)) return navigator.maxTouchPoints > 1 ? 'phone' : 'mac'
      if (/^win|windows/i.test(source)) return 'windows'
      if (/linux/i.test(source)) return 'linux'
    }
    return null
  }

  const capitalised = (word) => word[0].toUpperCase() + word.slice(1)

  const remember = (link) => {
    try {
      localStorage.setItem('doji-lang', link.getAttribute('hreflang'))
    } catch {
      // Storage is blocked: the link still works, the choice is just not remembered.
    }
  }

  for (const link of document.querySelectorAll('[data-lang-switch]')) {
    link.addEventListener('click', () => remember(link))
    // The middle button opens the link in a new tab without a click event.
    link.addEventListener('auxclick', (event) => event.button === 1 && remember(link))
  }

  const system = detectSystem()
  const computer = system && system !== 'phone' ? system : null

  for (const block of document.querySelectorAll('[data-download]')) {
    const main = block.querySelector('[data-download-main]')
    for (const link of block.querySelectorAll('[data-system]')) {
      const os = link.dataset.system
      const stepsHref = link.getAttribute('href')
      if (INSTALLERS[os]) link.href = INSTALLERS[os]
      if (os !== computer) continue
      main.href = INSTALLERS[os] || stepsHref
      main.textContent = main.dataset[(INSTALLERS[os] ? 'downloadLabel' : 'label') + capitalised(os)]
      link.closest('li').hidden = true
      const heading = block.querySelector('[data-label-detected]')
      heading.textContent = heading.dataset.labelDetected
    }
    if (system === 'phone') block.querySelector('[data-download-phone]').hidden = false
    // Text that is only true while there is no installer: for this computer or, on a phone or an
    // unknown system, for any of the three.
    if (computer ? INSTALLERS[computer] : Object.values(INSTALLERS).every(Boolean)) {
      for (const note of block.querySelectorAll('[data-without-installer]')) note.hidden = true
    }
  }

  const yours = computer && document.querySelector(`[data-system-steps="${computer}"]`)
  if (yours) {
    yours.classList.add('is-yours')
    const mark = yours.querySelector('[data-yours]')
    if (mark) mark.hidden = false
  }
})()
