function loadIllustrations() {
  const images = document.querySelectorAll('img[data-src]')
  function load(image) {
    image.src = image.dataset.src
    delete image.dataset.src
  }
  if (!window.IntersectionObserver) {
    images.forEach(load)
    return
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      observer.unobserve(entry.target)
      load(entry.target)
    }
  }, {rootMargin: '360px 0px'})
  images.forEach(image => observer.observe(image))
}

const page = document.querySelector('body > div')
function resize() {
  const width = document.documentElement.clientWidth
  const heroWidth = Math.max(375, Math.min(width, 520)) - 20
  page.style.setProperty("--hero-scale", heroWidth / 600)
  page.style.zoom = Math.min(1,width/(width <= 760 ? 375 : 1200))
}
resize()
window.addEventListener('resize',resize)
loadIllustrations()
for (const item of document.querySelectorAll('details')) {
  item.ontoggle = () => item.querySelector('summary p:last-child').textContent = item.open ? '−' : '+'
}
const form = document.querySelector('form')
const endpoint = ''
form.onsubmit = async event => {
  event.preventDefault()
  const status = form.querySelector('small')
  const button = form.querySelector('button')
  const data = new URLSearchParams(new FormData(form))
  if (!data.get('name').trim()) {
    status.textContent = 'Введите имя.'
    return
  }
  if (!endpoint) {
    status.textContent = 'Приём заявок пока не открыт.'
    return
  }
  if (button.disabled) return
  button.disabled = true
  status.textContent = 'Отправляем заявку…'
  try {
    const response = await fetch(endpoint, {method:'POST', body:data, credentials:'omit', signal:AbortSignal.timeout(25000)})
    if (!response.ok || !(await response.json()).ok) throw Error()
    status.textContent = 'Спасибо! Заявка принята.'
    form.reset()
  } catch {
    status.textContent = 'Не удалось подтвердить отправку. Попробуйте ещё раз.'
  } finally {
    button.disabled = false
  }
}

// Animate each block once. Without motion support the entire page stays visible.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const entrances = new Set()
function setupMotion() {
  if (reducedMotion.matches || !window.IntersectionObserver || !Element.prototype.animate) return

  const observer = new IntersectionObserver(entries => {
    const groups = new Map()
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue
      observer.unobserve(target)
      const group = target.parentElement
      const order = groups.get(group) || 0
      groups.set(group, order + 1)
      const animation = target.animate([
        { opacity: 0, transform: 'translateY(18px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], {
        duration: 620, delay: Math.min(order, 4) * 75,
        easing: 'cubic-bezier(.2,.75,.2,1)', fill: 'backwards'
      })
      entrances.add(animation)
      animation.onfinish = () => entrances.delete(animation)
    }
  }, {rootMargin: '0px 0px 24px'})

  document.querySelectorAll(`
    [data-name="Hero card"] > :not(.absolute),
    [data-name="Statement"], [data-name="Карточки"] > div,
    [data-name="Section head"], [data-name="Fan carousel"],
    [data-name="Values"] > div, [data-name="Pricing Card"],
    #faq [data-name="Left"], details, [data-name="Lead card"], footer
  `).forEach(element => observer.observe(element))

  reducedMotion.addEventListener('change', () => {
    observer.disconnect()
    for (const animation of entrances) animation.cancel()
    entrances.clear()
  }, {once:true})
}
setupMotion()

// The hit area stays still while the illustration turns edge-on.
const fan = document.querySelector('[data-name="Fan carousel"]')
const mainSlot = fan.lastElementChild
const mainWidth = mainSlot.querySelector('[data-name="Use case card"]').offsetWidth
const activeCenterY = mainSlot.offsetTop + mainSlot.offsetHeight / 2 - 12
let activeCard
function clearCard() {
  if (!activeCard) return
  const slot = activeCard
  slot.classList.remove('in-front')
  slot.querySelector('button').setAttribute('aria-pressed', 'false')
  if (reducedMotion.matches || !slot.flip.currentTime) {
    slot.flip.pause()
    slot.flip.currentTime = 0
  }
  else {
    slot.flip.playbackRate = -1
    slot.flip.play()
  }
  activeCard = null
}
for (const card of [...fan.children]) {
  const slot = document.createElement('div')
  slot.className = 'fan-slot'
  for (const key of ['left','top','width','height']) {
    const value = card.computedStyleMap?.().get(key)
    slot.style[key] = value?.unit === 'px' ? value.toString() : getComputedStyle(card)[key]
  }
  card.before(slot)
  const control = document.createElement('button')
  control.type = 'button'
  control.setAttribute('aria-label', 'Перевернуть карточку — ' + card.innerText.trim().replace(/\s+/g,' '))
  slot.append(card,control)
  control.setAttribute('aria-pressed', 'false')
  // Reuse one timeline so leaving mid-turn retraces the current angle.
  // Swap stacking order only at the edge. Controls keep their own fixed layer.
  const base = fan.querySelectorAll('.fan-slot').length
  // Grow around the card centre, keeping the outer edges inside the fan.
  const width = parseFloat(slot.style.width)
  const centerX = parseFloat(slot.style.left) + width / 2
  const centerY = parseFloat(slot.style.top) + parseFloat(slot.style.height) / 2
  const half = mainWidth / 2
  const dx = Math.max(half, Math.min(fan.offsetWidth - half, centerX)) - centerX
  const dy = activeCenterY - centerY
  const ratio = card === mainSlot ? 1 : mainWidth / width
  const face = slot.querySelector('[data-format]')
  face.style.setProperty('--format-size', (32 / ratio) + 'px')
  control.setAttribute('aria-description', face.dataset.format)
  const frame = (angle, progress, zIndex) => ({
    offset: progress, zIndex, '--back-opacity': zIndex === 6 ? '1' : '0',
    transform: `translate(${dx * progress}px, ${dy * progress}px) perspective(1400px) rotateY(${angle}deg) scale(${1 + (ratio - 1) * progress})`
  })
  slot.flip = card.animate([
    frame(0, 0, base),
    frame(90, .5, base),
    frame(-90, .5, 6),
    frame(0, 1, 6)
  ], {duration:520, easing:'cubic-bezier(.4,0,.25,1)', fill:'both'})
  slot.flip.pause()
  reducedMotion.addEventListener('change', () => {
    slot.flip.pause()
    slot.flip.currentTime = activeCard === slot && reducedMotion.matches ? 520 : 0
  })
  function activate() {
    if (activeCard === slot) return
    clearCard()
    activeCard = slot
    slot.classList.add('in-front')
    control.setAttribute('aria-pressed', 'true')
    if (reducedMotion.matches) slot.flip.currentTime = 520
    else {
      slot.flip.playbackRate = 1
      slot.flip.play()
    }
  }
  control.onpointerenter = event => {
    if (event.pointerType === 'mouse') activate()
  }
  control.onpointerleave = event => {
    if (event.pointerType === 'mouse' && activeCard === slot) clearCard()
  }
  control.onclick = event => {
    if (event.pointerType === 'mouse' && activeCard === slot) return
    if (activeCard === slot) clearCard()
    else activate()
  }
  control.onfocus = () => { if (control.matches(':focus-visible')) activate() }
  control.onblur = () => { if (activeCard === slot) clearCard() }
  control.onkeydown = event => { if (event.key === 'Escape') clearCard() }
}
document.addEventListener('pointerdown', event => {
  if (!fan.contains(event.target)) clearCard()
})

// Keep the unpublished price concealed even when animation is disabled.
function setupSpoiler(canvas) {
  const ctx = canvas.getContext('2d')
  ctx.scale(3, 3)
  ctx.fillStyle = '#fff'
  const dots = Array.from({length:1550}, () => ({
    x:Math.random()*240, y:Math.random()*48,
    radius:.35 + Math.random()*.65,
    phase:Math.random()*Math.PI*2, speed:1.3 + Math.random()*2.6
  }))
  let visible = false
  let request, last = -Infinity
  function draw(time) {
    ctx.clearRect(0,0,240,48)
    for (const dot of dots) {
      const a = dot.phase + time * dot.speed
      ctx.globalAlpha = .44 + .4 * Math.sin(a)
      ctx.beginPath()
      ctx.arc(dot.x + 3*Math.cos(a*.7), dot.y + 2*Math.sin(a*.9), dot.radius, 0, Math.PI*2)
      ctx.fill()
    }
  }
  function tick(now) {
    if (now-last >= 32) {
      draw(now/1000)
      last = now
    }
    request = requestAnimationFrame(tick)
  }
  function update() {
    cancelAnimationFrame(request)
    if (visible && !reducedMotion.matches) request = requestAnimationFrame(tick)
  }
  draw(0)
  reducedMotion.addEventListener('change',update)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    update()
  }).observe(canvas)
}
setupSpoiler(document.querySelector('.plus-price canvas'))
