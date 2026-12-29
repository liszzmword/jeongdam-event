// event.js — 응모 페이지. 이름과 번호, 주소는 단추를 누를 때 우리 서버로만 보내요. 이 휴대폰에는 응모 번호, 응모 횟수, 취소 열쇠만 남겨요
const $ = id => document.getElementById(id), KEEP = 'jd-entry', SLIP = 'jd-slips', nap = ms => new Promise(r => setTimeout(r, ms)), SEEN = $('form').dataset.v      // SEEN: 이 화면에 적힌 동의문의 판
const api = async (path, b) => {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 15000)
  try { const r = await fetch('/api/event' + path, { method: b ? 'POST' : 'GET', signal: c.signal, credentials: 'same-origin', cache: 'no-store', ...(b ? { headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) } : {}) }); return await r.json() }
  catch { return { ok: false, why: 'net', say: c.signal.aborted ? '대답이 늦어지고 있어요. 다시 눌러 주세요' : '연결이 끊겼어요. 인터넷 연결을 확인하고 다시 눌러 주세요' } } finally { clearTimeout(t) }
}
// 답이 끊겨 다시 눌러도 처음 응모한 그분인지 서버가 알 수 있게 하는 무작위 값. 응모가 끝나면 버려요
const once = { get() { let v = ''; try { v = sessionStorage.getItem('jd-once') } catch {} if (!/^[0-9a-f]{32}$/.test(v || '')) { v = this.v || Array.from(crypto.getRandomValues(new Uint8Array(16)), b => (b + 256).toString(16).slice(1)).join(''); try { sessionStorage.setItem('jd-once', v) } catch {} } return this.v = v }, end() { this.v = ''; try { sessionStorage.removeItem('jd-once') } catch {} } }
const mem = { get() { try { return JSON.parse(localStorage.getItem(KEEP)) } catch { return null } }, set(o) { try { o ? localStorage.setItem(KEEP, JSON.stringify(o)) : localStorage.removeItem(KEEP) } catch {} } }
// 응모하기 전에 게임에서 깬 판. 응모할 때 함께 내면 응모가 그만큼 늘어요. 이벤트를 시작하기 전에 깬 것은 셈에 들지 않아요
const date = t => new Date(t + 324e5).toISOString().slice(0, 10), slips = () => { try { const L = JSON.parse(localStorage.getItem(SLIP)), a = I.test ? Date.now() - 6048e5 : Date.parse(I.event.start), from = Number.isFinite(a) ? date(a) : ''; return Array.isArray(L) ? L.filter(s => String(s).slice(0, 10) >= from).slice(-60) : [] } catch { return [] } }, spend = () => { try { localStorage.removeItem(SLIP) } catch {} }
let I = null, E = null, got = 0, busy = false, other = false      // other: 이 휴대폰으로 다른 분이 또 응모하려고 할 때

// 날짜는 늘 한국 시간으로 보여요
const kst = s => { const t = typeof s === 'number' ? s * 1000 : Date.parse(s); return Number.isFinite(t) ? new Date(t + 324e5) : null }
const day = (s, year) => { const d = kst(s); return d ? `${year ? d.getUTCFullYear() + '년 ' : ''}${d.getUTCMonth() + 1}월\u00a0${d.getUTCDate()}일` : '[?]' }
// 0시와 밤 11시 59분은 그날 하루라는 뜻이라 시각을 적지 않아요
const clock = s => { const d = kst(s), h = d?.getUTCHours(), m = d?.getUTCMinutes(); return !d || (h === 0 && m === 0) || (h === 23 && m === 59) ? '' : ` ${h === 0 ? '0시' : h < 12 ? `오전 ${h}시` : h === 12 ? '낮 12시' : `오후 ${h - 12}시`}${m ? ` ${m}분` : ''}` }
const from = () => day(I.event.start) + clock(I.event.start), till = () => day(I.event.end) + clock(I.event.end), night = () => (I.event.draws === 1 ? day(I.event.end) : '날마다') + ' 밤 12시'
const eul = s => { const c = s.replace(/\s*\([^)]*\)\s*$/, '').replace(/[^가-힣]+$/, '').slice(-1).charCodeAt(0) - 0xac00; return c >= 0 && c % 28 === 0 ? '를' : '을' }
// 글 안의 주소는 누르는 글로, 전화번호만 적었으면 바로 걸 수 있게 해요
function linked(e, s) {
  const m = s.match(/https:\/\/\S+/), tel = /^(0\d{1,2}[-. ]?\d{3,4}|1\d{3})[-. ]?\d{4}$/.test(s); if (!m && !tel) return void (e.textContent = s)
  const a = document.createElement('a'); a.href = tel ? 'tel:' + s.replace(/\D/g, '') : m[0]; a.textContent = tel ? s : s.replace(m[0], '').trim() || (/^https:\/\/talk\.naver\.com\//.test(m[0]) ? '톡톡으로 물어보기' : '문의하러 가기'); if (!tel) { a.target = '_blank'; a.rel = 'noopener noreferrer' } e.replaceChildren(a)
}
// 지난 이벤트에 응모한 기록인지는 응모한 때로 알아요
const past = m => { const a = Date.parse(I?.event.start) / 1000; return !!m.gone || (a > 0 && !I.test && m.at < a) }

// 화면이 바뀐 바로 뒤에는 0.7초 동안 누르기를 받지 않아요. 단추를 두 번 누른 손가락이 다음 화면의 동의 칸을 누르지 않게요
let still = 0; const hush = () => { document.body.classList.add('still'); clearTimeout(still); still = setTimeout(() => document.body.classList.remove('still'), 700) }
function show(id) { hush(); for (const k of ['page', 'done', 'gone']) $(k).hidden = k !== id; scrollTo(0, 0); $(id + '-t')?.focus({ preventScroll: true }); float() }
const has = s => !!s && !/\[\?\]/.test(s)
// 지금까지 응모한 분 수. 화면을 보고 있는 동안 20초마다 새로 받아요
function crowd(n) { const c = $('crowd'), b = $('crowd-n'), was = b.textContent, now = n > 0 ? n.toLocaleString('ko-KR') + '명이' : ''; c.hidden = I.state !== 'open' && !(n > 0); if (c.dataset.zero !== (n > 0 ? '' : '1')) { c.dataset.zero = n > 0 ? '' : '1'; c.firstElementChild.textContent = n > 0 ? '지금까지' : ''; $('crowd-t').textContent = n > 0 ? '응모했어요' : '첫 번째로 응모해 보세요' } if (was !== now) { b.textContent = now; if (was) { b.classList.remove('up'); void b.offsetWidth; b.classList.add('up') } } }
setInterval(async () => { if (!I || document.hidden || $('page').hidden || I.state !== 'open') return; try { const r = await (await fetch('/api/ping', { cache: 'no-store' })).json(); if (r.ok) crowd(I.total = r.total) } catch {} }, 20000)
function paint() {
  crowd(I.total); for (const e of document.querySelectorAll('[data-sms]')) e.hidden = !I.sms; for (const e of document.querySelectorAll('[data-free]')) e.hidden = !!I.sms; $('f-ask').hidden = $('d-tip').hidden = !has(I.event.contact)
  document.title = I.event.title || document.title; const bare = I.state === 'unset' && !I.test
  $('info').hidden = $('per').hidden = bare; $('cond').hidden = bare || I.state === 'over'; $('shop-t').hidden = !I.event.shop; $('shop-t').textContent = I.event.shop || ''
  const N = I.event.daily, D = I.event.draws, many = N && I.state !== 'over' ? D === 1 ? N + '명' : `날마다 ${N}명` : ''; $('per-t').textContent = I.state === 'soon' ? from() + '부터' : I.state === 'over' ? (I.event.end ? day(I.event.end) + '에 끝났어요' : '끝났어요') : I.event.free ? from() + '부터' : till() + '까지'; $('per-n').textContent = many
  const lot = I.lot > 0; for (const e of document.querySelectorAll('[data-lot]')) e.hidden = !lot; for (const e of document.querySelectorAll('[data-daily]')) e.hidden = !I.daily || D === 1; for (const e of document.querySelectorAll('[data-once]')) e.hidden = lot || !!I.step || (I.daily && D !== 1); for (const e of document.querySelectorAll('[data-step]')) e.hidden = !I.step; for (const [k, v] of [['every', I.step], ['top', I.top], ['laps', I.laps], ['all', I.step ? Math.floor(I.top / I.step) : '']]) for (const e of document.querySelectorAll(`[data-${k}]`)) e.textContent = v; for (const e of document.querySelectorAll('[data-cap]')) e.textContent = I.lot
  $('f-prize').textContent = I.event.prize || '[?]'; $('f-few').hidden = !(N > 1); $('f-few').textContent = D === 1 ? '응모하신 분이 그보다 적으면 그만큼만 뽑아요' : '응모하신 분이 그보다 적은 날은 그만큼만 뽑아요'; $('f-once').hidden = D === 1; $('f-winners').textContent = !N ? '[?]' : D > 1 ? `하루 ${N}명, 모두 ${N * D}명` : D ? `${N}명` : `하루 ${N}명`; linked($('f-contact'), I.event.contact || '[?]')
  $('f-at').textContent = night(); $('c-draw').textContent = night() + '에 추첨해요'; const one = D === 1 && !clock(I.event.start) && !clock(I.event.end), y = kst(I.event.start)?.getUTCFullYear() !== kst(I.event.end)?.getUTCFullYear(); $('f-when').textContent = I.event.free ? `${day(I.event.start, true)}${clock(I.event.start)}부터. 끝나는 날은 정해지면 이 페이지에서 미리 알려 드려요` : one ? day(I.event.start, true) + ' 하루' : `${day(I.event.start, true)}${clock(I.event.start)}부터 ${day(I.event.end, y)}${clock(I.event.end)}까지`; $('f-draw').hidden = D === 1; $('f-draw').textContent = '한 번 응모하시면 뽑히실 때까지 날마다 추첨에 들어가요. 한 번 뽑힌 분은 그 뒤 추첨에서 빠져요'
  $('f-wait').hidden = !I.event.waitDays; $('f-wait').textContent = `. 주소가 맞지 않으면 문자로 다시 여쭤보고, ${I.event.waitDays}일 안에 답이 없으시면 다른 분을 뽑아요`; $('n-keeper').textContent = has(I.event.keeper) ? `정담하루(${I.event.keeper})` : '정담하루'; $('n-help').hidden = !has(I.event.helpers); $('n-helpers').textContent = I.event.helpers
  const a = Date.parse(I.event.last); $('n-erase').textContent = I.event.free ? `이벤트의 마지막 추첨 ${I.event.eraseDays}일 뒤에 모두 지워요. 이벤트가 길어져도 응모하신 날부터 1년이 지나면 지워요` : Number.isFinite(a) ? `${day(a / 1000 + I.event.eraseDays * 86400, true)}까지 모두 지워요 (마지막 추첨 ${I.event.eraseDays}일 뒤)` : `마지막 추첨 ${I.event.eraseDays}일 뒤에 모두 지워요`
  $('policy').hidden = !I.event.policy; if (I.event.policy) $('policy').href = I.event.policy
  const open = I.state === 'open', L = slips().length, me = mem.get(), play = open && I.step > 0 && !L && !(me && !past(me)); $('shut').hidden = open && !play; $('to-game').hidden = !play
  $('reload').hidden = true; if (play) { $('shut-t').textContent = '게임을 깨면 응모할 수 있어요'; $('shut-p').textContent = `아무 게임이나 한 판 깨고 다시 와 주세요. 주스 정렬은 ${I.step}단계까지예요` } if (!open) { const [t, p] = { unset: ['준비하고 있어요', '열리면 이 자리에서 응모할 수 있어요'], soon: [from() + '부터 응모할 수 있어요', '그때 다시 들러 주세요'], over: ['응모가 끝났어요', '당첨되신 분께만 문자로 연락드려요'] }[I.state] || ['지금은 응모할 수 없어요', '잠깐 뒤에 다시 들러 주세요']; $('shut-t').textContent = t; $('shut-p').textContent = p }
  // 쿠폰은 가게에서 정했을 때만 말해요. 정하기 전에는 [?]로 보여요
  for (const e of document.querySelectorAll('[data-coupon]')) e.hidden = !I.event.coupon; for (const e of document.querySelectorAll('[data-plain]')) e.hidden = !!I.event.coupon; for (const e of document.querySelectorAll('[data-name]')) e.textContent = I.event.coupon || ''; for (const e of document.querySelectorAll('[data-eul]')) e.textContent = eul(I.event.coupon || '')
  // 지난 이벤트에 응모한 기록은 지워요. 광고 문자에 동의한 분은 그만 받기를 누를 수 있게 남겨 둬요
  const m = mem.get(), old = m && past(m), on = m && (m.ads || m.old); if (old && !on) mem.set(null)
  const mine = m && !old; $('again').hidden = !m || (old && !on); $('again-t').textContent = other ? '이 휴대폰에는 마지막에 응모하신 분의 응모만 보여요. 먼저 응모하신 분의 응모는 그대로 있고, 이 휴대폰에서 그 번호로 다시 응모하시면 볼 수 있어요' : old ? '지난 이벤트에서 광고 문자 받기에 동의하셨어요' : m?.won ? '당첨되셨어요. 적어 주신 번호로 연락드릴게요' : lot || I.step || I.daily ? `지금까지 ${m?.n || 1}번 응모하셨어요` : '이 휴대폰으로 응모하셨어요'; $('again-b').textContent = old ? '동의한 내용 보기' : open && I.daily && m?.tap ? '오늘 한 번 더 응모하기' : '내 응모 보기'
  $('form').hidden = !open || play || (mine && !other); $('other').hidden = !(open && mine && !other) || (I.step > 0 && !L)
  $('slip').hidden = !(open && (lot || I.step) && L) || (mine && !other); $('slip-t').textContent = I.step ? `응모 기회가 ${L}번 있어요. 응모하시면 모두 들어가요` : `게임을 깨서 모은 응모가 ${L}번 있어요. 응모하시면 함께 더해 드려요`; float()
}
async function load() {
  const r = await api(''); if (!r.ok) { $('form').hidden = $('info').hidden = $('per').hidden = $('cond').hidden = true; $('to-game').hidden = true; $('shut').hidden = false; $('shut-t').textContent = '페이지를 불러오지 못했어요'; $('shut-p').textContent = r.why === 'net' ? '인터넷 연결을 확인하고 다시 불러와 주세요' : r.say || '잠깐 뒤에 다시 불러와 주세요'; $('reload').hidden = false; return false }
  const see = r.test && new URLSearchParams(location.search).get('see'); if (['soon', 'open', 'over'].includes(see)) r.state = see      // 손님께 열기 전에는 시작 전과 끝난 뒤 화면을 미리 봐요
  I = r; got = Date.now(); paint(); fresh(); return true
}

// 이 휴대폰으로 응모한 적이 있으면 지금 몇 번인지 다시 물어봐요
async function fresh() {
  const m = mem.get(); if (!m || past(m) || !m.undo) return; const r = await api('/me', { id: m.id, undo: m.undo }), z = mem.get(); if (!z || z.id !== m.id) return
  if (r.ok) Object.assign(z, { n: r.n, today: r.today, cap: r.cap, won: r.won, done: r.done, tap: r.tap || 0 }); else if (r.why === 'gone') { if (!z.ads && !z.old) { mem.set(null); if (E?.id === z.id) return void location.reload(); return paint() } z.gone = 1 } else return
  mem.set(z); if (E?.id === z.id) { Object.assign(E, z); count() } paint()
}

// 응모 칸이 안 보이면 아래에 단추를 띄워서 바로 가게 해요
const float = () => { $('go').hidden = $('form').hidden || $('page').hidden || $('form').getBoundingClientRect().top < innerHeight - 90 }
addEventListener('scroll', float, { passive: true }); addEventListener('resize', float)
$('go-b').addEventListener('click', () => { $('form').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); $('name').focus({ preventScroll: true }) })

// 번호는 적는 대로 줄표를 넣어요. 가운데를 고칠 때 글자 자리가 튀지 않게 해요
const digits = s => { let d = s.replace(/\D/g, ''); if (/^82/.test(d)) d = '0' + d.slice(2).replace(/^0/, ''); return d.slice(0, 11) }
const dashed = d => d.length < 4 ? d : d.length < 8 ? d.slice(0, 3) + '-' + d.slice(3) : d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7)
$('phone').addEventListener('input', e => { const f = e.target, left = digits(f.value.slice(0, f.selectionStart)).length, end = f.selectionStart === f.value.length; f.value = dashed(digits(f.value)); if (!end) { let i = 0, n = 0; while (n < left && i < f.value.length) { if (/\d/.test(f.value[i])) n++; i++ } f.setSelectionRange(i, i) } wrong('phone', ''); if (C.phone && digits(f.value) !== C.phone) { C = NONE; $('code-box').hidden = true; beat() } })
for (const k of ['name', 'addr', 'addr2']) $(k).addEventListener('input', () => wrong(k, '')); $('age').addEventListener('change', () => wrong('age', ''))
for (const k of ['ads', 'use']) $(k).addEventListener('change', () => { $('half').hidden = $('ads').checked === $('use').checked })

function wrong(id, say) { const f = $(id); $('e-' + id).textContent = say; if (f) say ? f.setAttribute('aria-invalid', 'true') : f.removeAttribute('aria-invalid') }
const badPhone = d => !d ? '휴대폰 번호를 적어 주세요' : /^010\d{8}$/.test(d) ? '' : '010으로 시작하는 열한 자리로 적어 주세요', six = () => $('code').value.replace(/\D/g, '')
// 페이지를 열 때 받은 표는 2초가 지나야 쓸 수 있고, 오래되면 새로 받아요
async function fair(fn) {
  if (Date.now() - got > 11 * 36e5 && await load()) await nap(2500); else if (Date.now() - got < 2500) await nap(2500 - Date.now() + got)
  let r = await fn(); if (!r.ok && r.why === 'ticket' && await load()) { await nap(2500); r = await fn() } return r
}

// 인증번호. 본인 번호인지 문자로 확인해요
const NONE = { phone: '', end: 0, again: 0 }; let C = NONE, ticking = 0
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
function beat() {                                          // 남은 시간과 다시 받기 단추를 1초마다 고쳐요
  clearTimeout(ticking); const t = Date.now(), B = $('ask-code'), left = Math.ceil((C.again - t) / 1000), on = !!C.phone; B.disabled = busy || left > 0; if (!busy) B.textContent = !on ? '인증번호 받기' : left > 0 ? `${left}초 뒤 다시 받기` : '다시 받기'
  if (on) { const late = t > C.end; $('left').textContent = late ? '' : mmss(C.end - t); $('h-code').textContent = late ? '시간이 지났어요. 다시 받아 주세요' : '문자로 온 여섯 자리 숫자를 적어 주세요'; if (!late || left > 0) ticking = setTimeout(beat, 1000) }
}
$('ask-code').addEventListener('click', async () => {
  if (busy) return; const d = digits($('phone').value), say = badPhone(d); wrong('phone', say); if (say) return $('phone').focus()
  busy = true; $('ask-code').textContent = '보내는 중이에요'; $('ask-code').disabled = true; let r; try { r = await fair(() => api('/send', { slips: slips(), k: I.k, phone: d, trap: $('trap').value })) } finally { busy = false }
  if (digits($('phone').value) !== d) return beat()
  // 조금 전에 보낸 번호가 있으면 그 번호를 적을 수 있게 칸을 열어 둬요
  if (!r.ok && !(r.why === 'wait' && r.life > 0)) { wrong('phone', r.say || '잠깐 뒤에 다시 눌러 주세요'); return beat() }
  C = { phone: d, end: Date.now() + r.life * 1000, again: Date.now() + (r.ok ? r.again : r.left) * 1000 }; $('code').value = ''; wrong('code', r.ok ? '' : '조금 전에 보낸 인증번호를 적어 주세요. 잠깐 뒤에 새로 받으셔도 돼요'); $('fake').hidden = !r.code; $('fake-n').textContent = r.code || ''; $('code-box').hidden = false; beat(); $('code').focus({ preventScroll: true }); $('code-box').scrollIntoView({ block: 'nearest', behavior: 'smooth' })
})
$('code').addEventListener('input', e => { const f = e.target, v = f.value.replace(/\D/g, '').slice(0, 6); if (f.value !== v) f.value = v; wrong('code', '') })

function check() {
  const L = [], n = $('name').value.trim(), d = digits($('phone').value), add = (id, say) => { wrong(id, say); if (say) L.push(id) }
  add('name', !n ? '이름을 적어 주세요' : /^[가-힣A-Za-z][가-힣A-Za-z .'’-]{0,28}[가-힣A-Za-z.]$/.test(n.normalize('NFC').replace(/\s+/g, ' ')) ? '' : /\d/.test(n) ? '이름에서 숫자는 빼 주세요' : '이름은 한글이나 영어로 두 글자 이상 적어 주세요')
  add('phone', badPhone(d) || (!I.sms || C.phone === d ? '' : '인증번호 받기를 눌러 주세요')); add('code', !I.sms || !C.phone || C.phone !== d ? '' : six().length !== 6 ? '여섯 자리 숫자를 적어 주세요' : Date.now() > C.end + 5e3 ? '시간이 지났어요. 다시 받아 주세요' : '')
  const a = $('addr').value.normalize('NFC').replace(/\s+/g, ' ').trim(); add('addr', !a ? '선물 받으실 주소를 적어 주세요' : a.length >= 6 && (a.match(/[가-힣]/g) || []).length >= 3 && /\d/.test(a) ? '' : '도로 이름과 건물 번호까지 적어 주세요')
  add('age', $('age').checked ? '' : '만 14세 이상이면 표시해 주세요'); return L
}
$('form').addEventListener('submit', async e => {
  e.preventDefault(); if (busy) return; $('e-form').textContent = ''; const L = check(); if (L.length) { const k = L[0], f = k === 'phone' && I.sms && !badPhone(digits($('phone').value)) ? $('ask-code') : $(k); f.focus({ preventScroll: true }); (f.closest('.field, .agree') || f).scrollIntoView({ block: 'center', behavior: 'smooth' }); return }
  busy = true; const B = $('send'), was = B.textContent; B.disabled = true; B.textContent = '응모하는 중이에요'
  try {
    const r = await fair(() => api('/enter', { k: I.k, name: $('name').value.trim(), phone: digits($('phone').value), code: six(), addr: $('addr').value.trim(), addr2: $('addr2').value.trim(), age: $('age').checked, ads: $('ads').checked, use: $('use').checked, trap: $('trap').value, v: SEEN, q: once.get(), slips: slips() }))
    if (!r.ok) { if (['name', 'phone', 'code', 'addr', 'addr2', 'age'].includes(r.why)) { wrong(r.why, r.say); $(r.why).focus() } else $('e-form').textContent = r.say || '잠깐 뒤에 다시 눌러 주세요'; return }
    // 전에 동의한 광고 문자는 그대로 남으니, 여기서도 그만 받기를 누를 수 있게 열쇠를 이어 둬요. 같은 번호일 때만이에요. 한 휴대폰으로 다른 분이 응모하면 앞 분의 동의를 보이지 않아요
    const m = mem.get(), keep = m && (m.ads ? { id: m.id, undo: m.undo, at: m.adsAt || m.at } : m.old), num = o => String(o?.undo).split('.')[1], old = !r.ads && keep && num(keep) === num(r) ? keep : null
    E = { id: r.id, undo: r.undo, ads: r.ads, at: r.at, adsAt: r.adsAt || r.at, code: r.code || '', n: r.n || 1, today: r.today || 0, cap: r.cap || 0, won: r.won || '', done: r.done, tap: r.tap || 0, ...(old && old.undo !== r.undo ? { old } : {}) }; mem.set(E); once.end(); spend(); $('form').reset(); C = NONE; $('code-box').hidden = $('half').hidden = true; other = false; paint(); done(r.again, r.moved)
  } finally { busy = false; B.disabled = false; B.textContent = was; beat() }
})

// 응모한 뒤
function done(again, moved) {
  const old = past(E); $('done-t').textContent = old ? '동의하신 내용이에요' : again ? '이미 응모하셨어요' : '응모했어요'; $('done-t').className = old || again ? '' : 'pic'; $('ticket').hidden = $('undo').hidden = old; $('d-tip').hidden = old || !has(I.event.contact); $('fresh').hidden = !old || I.state !== 'open'; $('shop').hidden = !$('fresh').hidden
  $('d-id').textContent = E.id; $('d-after').textContent = old ? '지난 이벤트에서 동의하신 내용이에요. 이번 이벤트에는 새로 응모해 주세요' : (again ? '전에 응모하신 번호예요. 그 응모를 이어서 보여 드려요. ' : '') + (moved ? '받으실 주소는 방금 적으신 곳으로 바꿨어요. ' : '') + news(); linked($('d-contact'), I.event.contact || '[?]'); $('ads2').checked = $('use2').checked = false; $('e-ask').textContent = $('e-done').textContent = ''
  $('ask').hidden = E.ads || !!E.off || !!E.no || old; count(); result(); show('done')
}
// 지금 추첨이 어디까지 왔는지. 마지막 추첨은 응모가 끝난 날 밤 12시예요
const news = () => E.won ? '적어 주신 주소로 선물을 보내 드려요. 보내기 전에 문자로 알려 드릴게요' : E.done ? '한 번 뽑히셨지만 선물이 다른 분께 넘어갔어요. 이번 이벤트 추첨에는 더 들어가지 않아요' : I.state === 'over' ? (!I.test && Date.now() < Date.parse(I.event.last) + 9e4 ? '응모가 끝났어요. 오늘 밤 12시에 마지막으로 추첨하고 당첨되신 분께 문자로 연락드려요' : '추첨이 끝났어요. 당첨되신 분께만 문자로 연락드려요') : `${I.event.draws === 1 ? night() + '에' : '밤 12시마다'} 추첨해요. 당첨되신 분께는 문자로 연락드리고 이 화면에서도 알려 드려요`
// 지금까지 몇 번 응모했는지, 오늘 게임으로 몇 번 늘렸는지. 날마다 응모하는 이벤트면 오늘 몫이 남았는지
const last = () => { const a = kst(Date.now() / 1000), b = kst(I.event.end); return !!b && a.toISOString().slice(0, 10) === b.toISOString().slice(0, 10) }      // 오늘이 응모 마지막 날인지
function count() {
  const old = past(E), lot = I.lot > 0 && !old, daily = !!I.daily && I.event.draws !== 1 && !old, open = I.state === 'open' && !E.won && !E.done, cap = I.lot, today = Math.min(cap, E.today || 0), left = cap - today; const step = I.step > 0 && !old; $('count').hidden = !lot && !daily && !step; $('d-n').textContent = E.n || 1; $('today').hidden = !(lot || daily || step) || !open; $('play').hidden = !(lot || step) || !open; $('tap').hidden = !(daily && open && E.tap)
  $('today-t').textContent = step ? `게임을 깰 때마다 한 번씩 늘어요. 주스 정렬은 ${I.step}단계마다, 다른 게임은 하루 ${I.laps}번까지예요` : daily ? (E.tap ? '오늘 한 번 더 응모할 수 있어요' : last() ? '오늘 응모했어요. 오늘이 마지막 날이에요' : '오늘 응모했어요. 내일 한 번 더 응모할 수 있어요') : !today ? `게임을 한 판 깰 때마다 한 번씩 늘어요. 하루 ${cap}번까지예요` : left ? `오늘 게임으로 ${today}번 늘렸어요. ${left}번 더 늘릴 수 있어요` : `오늘은 게임으로 ${today}번 다 늘렸어요. ${last() ? '오늘이 마지막 날이에요' : '내일 또 늘릴 수 있어요'}`; $('pips').hidden = !lot || cap > 12; $('pips').replaceChildren(...Array.from({ length: Math.min(cap, 12) }, (_, i) => { const e = document.createElement('i'); if (i < today) e.className = 'on'; return e }))
  $('play').textContent = left || step ? '게임하고 응모 늘리기' : '게임하러 가기'; $('won').hidden = !E.won || old; $('won-t').textContent = E.won ? `${day(E.won + 'T00:00:00+09:00')} 추첨에서 뽑히셨어요` : ''
}
// 날마다 한 번 더 응모하기
async function tap() {
  if (busy) return; busy = true; $('tap').disabled = true; const r = await api('/more', { id: E.id, undo: E.undo }); busy = false; $('tap').disabled = false; if (!r.ok) { $('e-done').textContent = r.say; if (r.why === 'gone') fresh(); return }
  Object.assign(E, { n: r.n, today: r.today, won: r.won, done: r.done, tap: r.tap || 0 }); mem.set(E); $('e-done').textContent = ''; count(); if (r.up) { const n = $('d-n'); n.classList.remove('up'); void n.offsetWidth; n.classList.add('up') }
}
$('tap').addEventListener('click', tap)
// 동의하거나 거두면 보내는 곳, 내용, 날짜, 처리 결과를 그 자리에서 알려요
function result() {
  const was = !E.ads && !E.off && E.old, on = E.ads || was; $('said').hidden = !(on || E.off); $('said-t').textContent = was ? '전에 광고 문자 받기에 동의하셨어요' : '광고성 정보 수신 동의 처리 결과'; $('d-what').textContent = on ? '광고성 정보 문자 수신 동의' : '광고성 정보 문자 수신 동의 철회'; $('d-when').textContent = day(was ? was.at : E.adsAt || E.at, true); $('d-how').textContent = was ? '수신 동의로 등록되어 있어요' : E.ads ? '수신 동의로 등록했어요' : '수신 동의를 철회했어요. 광고 문자를 보내지 않을게요'
  $('stop-box').hidden = !on; const url = /^https:\/\//.test(E.code || ''); $('gift').hidden = !E.code || past(E); $('d-num').hidden = url; $('d-link').hidden = !url; $('copy').hidden = url || !E.code; if (url) $('d-link').href = E.code; else { $('d-code').textContent = E.code || ''; $('d-code').className = (E.code || '').length > 12 ? 'long' : '' }
  $('d-use').hidden = !I?.event.couponUse; linked($('d-use'), I?.event.couponUse || '')
}
async function ads(on, b) {
  if (busy) return; busy = true; b.disabled = true; const K = !on && !E.ads && E.old || E, r = await api('/ads', { id: K.id, undo: K.undo, on, use: on, v: SEEN }); busy = false; b.disabled = false
  if (!r.ok) { $(on ? 'e-ask' : 'e-done').textContent = r.say; return } E.ads = r.ads; E.adsAt = r.at; E.off = !on; delete E.old; if (r.code) E.code = r.code; mem.set(E); hush(); $('ask').hidden = true; $('e-done').textContent = ''; result(); const k = on && E.code ? 'gift' : 'said'; $(k + '-t').focus({ preventScroll: true }); $(k).scrollIntoView({ block: 'center', behavior: 'smooth' })
}
$('yes').addEventListener('click', e => { if (!$('ads2').checked || !$('use2').checked) return void ($('e-ask').textContent = '두 칸 모두 표시해 주세요'); $('e-ask').textContent = ''; ads(true, e.currentTarget) }); $('nope').addEventListener('click', () => { E.no = 1; mem.set(E); $('ask').hidden = true }); $('stop').addEventListener('click', e => ads(false, e.currentTarget))
$('copy').addEventListener('click', async e => {
  const b = e.currentTarget, s = getSelection(); s.selectAllChildren($('d-code')); let ok = false; try { await navigator.clipboard.writeText(E.code); ok = true } catch { try { ok = document.execCommand('copy') } catch {} }
  b.textContent = ok ? '복사했어요' : '번호를 길게 눌러 복사해 주세요'; if (ok) s.removeAllRanges(); setTimeout(() => { b.textContent = '번호 복사하기' }, 2500)
})
$('undo').addEventListener('click', () => { $('sure-p').textContent = E.won || E.done ? `${E.won ? '당첨되신 응모예요. 취소하면 당첨도 함께 취소되고, ' : '한 번 뽑히셨던 응모예요. 취소하면 '}이번 이벤트에는 다시 응모할 수 없어요. 이름과 번호, 주소는 바로 지워요. 광고 문자에 동의하셨다면 그 동의도 함께 취소돼요. 다시 응모하는 것을 막으려고 번호를 알아볼 수 없게 바꾼 값만 지우기로 한 날까지 남겨요.` : '이름과 번호, 주소, 지금까지 한 응모를 바로 지워요. 광고 문자에 동의하셨다면 그 동의도 함께 취소돼요.'; $('sure').showModal() }); $('sure-no').addEventListener('click', () => $('sure').close())
$('sure-yes').addEventListener('click', async e => {
  if (busy) return; busy = true; const b = e.currentTarget; b.disabled = true; const r = await api('/undo', { id: E.id, undo: E.undo }); busy = false; b.disabled = false; $('sure').close()
  if (!r.ok && r.why !== 'gone') { $('e-done').textContent = r.say; return } $('gone-p').textContent = r.ok ? `이름과 번호, 주소를 지웠어요. ${E.won ? '당첨도 취소됐어요. ' : ''}광고 문자도 보내지 않을게요.${r.kept ? ' 이번 이벤트에는 다시 응모할 수 없어요.' : ''}` : '이 응모는 이미 지워져 있었어요. 광고 문자도 보내지 않을게요.'; mem.set(null); E = null; $('again').hidden = true; show('gone')
})
for (const k of ['back', 'fresh']) $(k).addEventListener('click', () => { paint(); show('page') }); $('reload').addEventListener('click', load)
$('other').addEventListener('click', () => { other = true; paint(); $('name').focus() })
const mine = () => { E = mem.get(); if (E) { done(); return fresh() } }; $('again-b').addEventListener('click', async () => { const go = I.daily && I.state === 'open' && mem.get()?.tap; await mine(); if (go && E?.tap) tap() })
if (await load() && location.hash === '#me') mine()      // 게임 위쪽의 응모 단추로 온 분은 바로 내 응모를 보여요
addEventListener('pageshow', e => { if (e.persisted) load() })      // 게임에 갔다가 뒤로 오면 늘어난 응모를 다시 봐요
