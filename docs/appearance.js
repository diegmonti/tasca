;(() => {
  const panel = document.querySelector('#appearance')
  const root = document.documentElement
  const theme = document.querySelector('meta[name="theme-color"]')
  const system = matchMedia('(prefers-color-scheme: dark)')
  const key = 'tasca.appearance'
  const value = name => panel.querySelector('input[name="'+name+'"]:checked').value

  function apply() {
    const mode = value('mode')
    root.dataset.mode = mode === 'auto' ? (system.matches ? 'dark' : 'light') : mode
    root.dataset.layout = value('layout')
    theme.content = root.dataset.mode === 'dark' ? '#171622' : '#f6f5fa'
  }

  try {
    const saved = JSON.parse(localStorage.getItem(key))
    for (const input of panel.querySelectorAll('input')) {
      if (saved?.[input.name] === input.value) input.checked = true
    }
  } catch { /* Preferenze non disponibili, mantieni i valori iniziali. */ }
  apply()
  system.addEventListener('change', apply)
  panel.addEventListener('change', () => {
    apply()
    const status = document.querySelector('#appearanceStatus')
    try {
      localStorage.setItem(key, JSON.stringify({mode: value('mode'), layout: value('layout')}))
      status.textContent = ''
    } catch {
      status.textContent = 'Preferenze valide solo fino alla chiusura o al ricaricamento della pagina.'
    }
  })
})()
