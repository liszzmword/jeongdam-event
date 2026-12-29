// admin.js — 응모 명단 화면. 이름과 번호는 화면에만 띄우고 이 기기에 따로 저장하지 않아요
const $ = id => document.getElementById(id), GAME = { sort: '주스 정렬', shop: '주스 가게', run: '달려라 주스병', catch: '과일 받기', brick: '벽돌깨기', pair: '짝 맞추기' }
const api = async (path, b = {}) => { try { const r = await fetch('/api/admin/' + path, { method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); const o = await r.json(); if (o.why === 'admin' && !['login', 'first'].includes(path)) gate(o); return o } catch { return { ok: false, why: 'net', say: '서버에 연결하지 못했어요' } } }
const kst = s => new Date(s * 1000 + 324e5), two = n => String(n).padStart(2, '0'), when = s => { const d = kst(s); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}` }, comma = n => String(n).replace(/\B(?=(\d{3})+$)/g, ',')
const row = (cells, cls = {}) => { const tr = document.createElement('tr'); cells.forEach((c, i) => { const td = document.createElement('td'); c instanceof Node ? td.append(c) : td.textContent = c; if (cls[i]) td.className = cls[i]; tr.append(td) }); return tr }
let page = 0, S = null

// 비밀번호를 아직 안 정했으면 정하는 화면을, 정했으면 넣는 화면을 보여요. 나가면 펼쳐 둔 이름과 번호도 화면에서 지워요
const shut = () => { $('won').replaceChildren(); $('won').hidden = $('won-acts').hidden = true; $('ok-draw').textContent = '' }
function gate(r = {}) { const first = !!r.first; shut(); $('rows').replaceChildren(); $('found').hidden = true; $('found-t').textContent = $('f-phone').value = ''; $('room').hidden = true; $('gate').hidden = false; $('first').hidden = !first; $('login').hidden = first; $('six-box').hidden = !r.otp; $(first ? 'new1' : 'key').focus() }
const enter = () => { for (const k of ['key', 'six', 'new1', 'new2']) $(k).value = ''; $('e-key').textContent = $('e-new').textContent = ''; $('gate').hidden = true; start() }
$('login').addEventListener('submit', async e => { e.preventDefault(); const r = await api('login', { key: $('key').value, six: $('six').value }); $('six').value = ''; if (!r.ok) { $('e-key').textContent = r.say; return $('key').select() } enter() })
$('first').addEventListener('submit', async e => { e.preventDefault(); const a = $('new1').value, b = $('new2').value; if (!window.JD && a.length < 4) return void ($('e-new').textContent = '네 자 이상으로 정해 주세요'); if (a !== b) return void ($('e-new').textContent = '두 비밀번호가 서로 달라요'); const r = await api('first', { key: a, ...(window.JD?.setup ? { setup: window.JD.setup } : {}) }); if (!r.ok) return void ($('e-new').textContent = r.say); enter() })
$('logout').addEventListener('click', async () => { await api('logout'); location.reload() })

const dayKo = d => `${+d.slice(5, 7)}월 ${+d.slice(8)}일`, bare = s => when(s).replace(/ [\d:]+$/, '')
async function stat() {
  const r = await api('stat'); if (!r.ok) { if (r.why !== 'admin') { $('room').hidden = false; $('e-all').textContent = r.say } return false }
  S = r; $('room').hidden = false; $('e-all').textContent = ''; $('test').hidden = !r.test; $('test').textContent = r.home ? '시험판이에요. 명단은 이 컴퓨터에만 있어요.' : '시험판이에요. 지어낸 이름과 번호만 넣어 주세요.'; $('logout').hidden = false; $('fill').hidden = !(r.home && r.all < 10)
  $('s-all').textContent = comma(r.all); $('s-sum').textContent = comma(r.sum); $('s-ads').textContent = comma(r.ads); $('s-won').textContent = comma(r.won); $('list-today').textContent = r.today ? `오늘은 ${comma(r.today)}명이 새로 응모했어요.` : ''
  const NAME = { title: '이벤트 이름', prize: '선물', daily: '하루에 뽑는 인원', start: '시작', end: '끝', contact: '문의', keeper: '받는 곳 이름', helpers: '맡기는 곳', policy: '개인정보처리방침' }, last = r.draws.length && !r.next
  $('state').textContent = r.state.s === 'unset' ? r.state.miss[0] === 'lock' ? '게임을 아직 열지 않아서 응모도 받지 않아요. 게임 등급과 게임위 답을 받은 뒤에 열어요' : r.state.miss[0] === 'order' ? '시작과 끝의 차례가 맞지 않아요. 날짜를 다시 봐 주세요' : `아직 안 정한 것: ${r.state.miss.map(k => NAME[k]).join(', ')}` : { soon: `${when(Date.parse(r.event.start) / 1000)}에 열려요`, open: r.free ? '끝낼 때까지 받아요' : `${when(Date.parse(r.event.end) / 1000)}까지 받아요`, over: last ? '응모와 추첨이 끝났어요' : '응모가 끝났어요' }[r.state.s]
  $('e-all').textContent = [r.wrong, r.early ? `먼저 응모한 ${comma(r.early.n)}명은 약속한 날이 되어 ${bare(r.early.g)}에 지워져요. 끝나는 날을 앞당겨 주세요` : ''].filter(Boolean).join('\n'); look(r); $('old-box').hidden = !r.old; $('old-t').textContent = `지난 이벤트에 응모한 ${comma(r.old)}명이 남아 있어요. 이번 응모와 추첨에는 섞이지 않아요. 약속한 날이 되면 저절로 지워져요.`; stopBox(r); $('erase-lead').textContent = (r.free ? `그대로 두어도 이벤트를 끝내고 마지막 추첨 ${r.event.eraseDays}일이 지나면 저절로 지워져요. 이벤트가 길어지면 응모한 날부터 1년 뒤에 지워요. ` : r.eraseAt ? `그대로 두어도 ${bare(r.eraseAt - 1)}이 지나면 저절로 지워져요. ` : `그대로 두어도 마지막 추첨을 하고 ${r.event.eraseDays}일이 지나면 저절로 지워져요. `) + '광고 문자 명단은 남아요.'
  // 추첨은 밤 12시가 지나면 저절로 돼요
  $('draw-lead').textContent = `${r.event.daily ? `날마다 밤 12시가 지나면 ${r.event.daily}명을 저절로 뽑아요. ` : '날마다 밤 12시가 지나면 저절로 뽑아요. '}그날까지의 응모로 뽑고, 응모가 많은 분이 뽑힐 확률이 높아요. 한 번 뽑힌 분은 그 뒤 추첨에서 빠져요. 광고 문자 동의는 당첨과 상관없어요.`; const W = parseInt(r.event.waitDays, 10) || 0; $('do-swap').textContent = W ? `주소가 맞지 않으면 문자로 다시 여쭤봐요. ${W}일 안에 답이 없으시면 '다른 분으로 바꾸기'를 눌러요` : "주소가 맞지 않아 다시 여쭤봤는데 답이 없으시면 '다른 분으로 바꾸기'를 눌러요"; $('won-del').hidden = !r.eraseAt; $('won-del').textContent = r.free ? `받은 엑셀 파일은 저절로 지워지지 않아요. 손님께 마지막 추첨 ${r.event.eraseDays}일 뒤에 지운다고 알렸으니, 선물을 다 보낸 파일은 직접 지워 주세요.` : r.eraseAt ? `받은 엑셀 파일은 저절로 지워지지 않아요. 손님께 ${bare(r.eraseAt)}까지 모두 지운다고 알렸으니 그날까지 직접 지워 주세요.` : ''
  $('next').hidden = r.state.s === 'unset'; $('next').textContent = !r.next ? '추첨이 모두 끝났어요' : r.next.at > r.now ? `다음 추첨은 ${dayKo(r.next.day)} 밤 12시예요. ${r.free ? '' : `${r.days}번 가운데 `}${r.draws.length + 1}번째예요` : `${dayKo(r.next.day)} 추첨을 곧 해요`; $('try').hidden = !r.test; if (r.test) $('next').hidden = true
  $('won-ask').hidden = !r.draws.length || !$('won').hidden; $('won-none').hidden = r.draws.length > 0; $('undraw').disabled = !r.draws.length; $('draw').disabled = r.draws.some(d => d.day === kst(r.now).toISOString().slice(0, 10))
  const days = {}; for (const p of r.plays) (days[p.day] ||= {})[p.game] = p.n; const D = Object.entries(days).map(([d, g]) => [d, Object.values(g).reduce((a, b) => a + b, 0), g]).reverse(), top = Math.max(1, ...D.map(d => d[1]))
  $('play-rows').replaceChildren(...D.map(([d, n, g]) => { const b = document.createElement('span'); b.className = 'bar'; b.style.setProperty('width', n / top * 100 + '%'); b.title = Object.entries(g).map(([k, v]) => `${GAME[k]} ${v}번`).join(', '); return row([dayKo(d), comma(n), b]) })); $('play-none').hidden = D.length > 0
  $('log-rows').replaceChildren(...r.log.map(l => row([when(l.at), l.who, l.what]))); $('log-none').hidden = r.log.length > 0; return true
}
async function list(from) {
  page = from; const r = await api('list', { page }); if (!r.ok) return void ($('e-all').textContent = r.say)
  const L = r.rows.map(x => row([when(x.at), x.n, x.p, `${x.c}번`, x.ads ? '동의' : '동의 안 함', x.id], { 5: 'id' })); page ? $('rows').append(...L) : $('rows').replaceChildren(...L); const n = $('rows').children.length; $('more').hidden = r.rows.length < 50; $('more').textContent = `더 보기 (${comma(n)} / ${comma(Math.max(n, S?.all || 0))})`; $('up').hidden = n <= 50; $('none').hidden = $('rows').children.length > 0
}
$('more').addEventListener('click', () => list(page + 1)); $('up').addEventListener('click', () => scrollTo(0, 0))
$('fill').addEventListener('click', async e => { const b = e.currentTarget; b.disabled = true; try { await fetch('/test/fill', { method: 'POST' }) } catch {} b.disabled = false; await stat(); list(0) })

// 당첨자. 날마다 한 묶음으로 보여요. 연락할 문자 글을 복사할 수 있어요
const TELL = x => `[정담하루] ${x.n}님, ${dayKo(x.won)} 추첨에서 ${/\[\?\]/.test(S.event.prize || '[?]') ? '주스 선물' : S.event.prize}에 당첨되셨어요. ${x.a ? `응모할 때 적어 주신 주소로 보내 드려요.\n받으실 곳: ${x.a}\n다른 곳으로 받으시려면 이 번호로 답장해 주세요.` : '이 번호로 선물 받으실 주소를 답장해 주세요.'} 응모 번호 ${x.id}`
// 눌러서 글을 복사하는 단추. 잠깐 '복사했어요'로 바뀌었다가 돌아와요
const copy = (t, say, label, d) => { const c = btn(t, async e => { const o = e.currentTarget; let ok = false; try { await navigator.clipboard.writeText(say()); ok = true } catch {} o.textContent = ok ? '복사했어요' : '복사하지 못했어요'; setTimeout(() => { o.textContent = t }, 2500) }); c.setAttribute('aria-label', label); c.dataset.do = d; return c }
function winners(r) {
  $('won-ask').hidden = true; $('won').hidden = !r.draws.length; $('won-acts').hidden = !r.rows.some(x => !x.off); $('won-none').hidden = r.draws.length > 0
  $('won').replaceChildren(...r.draws.flatMap(d => {
    const L = r.rows.filter(x => x.won === d.day), on = L.filter(x => !x.off), h = document.createElement('h2'), p = document.createElement('p'), t = document.createElement('table'), b = document.createElement('tbody'); t.dataset.day = d.day; h.textContent = `${dayKo(d.day)} 추첨`; p.className = 'lead'; p.textContent = d.people ? `${comma(d.people)}명의 응모 ${comma(d.total)}번 가운데 ${on.length ? on.length + '명을 뽑았어요' : '뽑힌 분의 응모가 모두 지워졌어요'}` : '응모하신 분이 없어서 뽑지 않았어요'
    b.append(...L.map(x => { const a = document.createElement('div'); a.className = 'do'; if (x.off) a.textContent = '다른 분으로 바꿨어요'; else { const w = btn('다른 분으로 바꾸기', () => swap(x)); w.setAttribute('aria-label', `${x.n}님을 다른 분으로 바꾸기`); w.dataset.do = 'swap'; a.append(copy('번호 복사', () => x.p, `${x.n}님 번호 복사`, 'num'), ...(x.a ? [copy('주소 복사', () => x.a, `${x.n}님 주소 복사`, 'addr')] : []), copy('문자 글 복사', () => TELL(x), `${x.n}님께 보낼 문자 글 복사`, 'text'), w) } const tr = row([x.id === r.fresh ? x.n + ' (새로 뽑힌 분)' : x.n, x.p, x.twin ? `${x.c}번 응모\n${x.twin === 'dev' ? '같은 휴대폰에서 응모한 당첨자가 또 있어요' : x.twin === 'addr' ? '받는 주소가 같은 당첨자가 또 있어요' : '이름이 같은 당첨자가 또 있어요'}` : `${x.c}번 응모`, x.id, a, ...(x.off ? [] : [x.a || '주소를 적지 않은 응모예요'])], { 3: 'id', 5: 'where' }); if (x.twin) tr.cells[2].className = 'twin'; if (x.off) tr.className = 'off'; if (x.id === r.fresh) tr.className = 'fresh'; return tr })); t.append(b)
    const free = Math.min(d.n, d.people) - on.length; return [h, p, ...(L.length ? [t] : []), ...(free > 0 ? [btn(`빈 자리 ${free}명, 한 분 더 뽑기`, () => more(d.day), 'btn ghost')] : [])]
  }))
  $('won-csv').onclick = () => csv('당첨자', [['추첨한 날', '이름', '휴대폰', '받는 주소', '응모 횟수', '응모 번호'], ...r.rows.filter(x => !x.off).map(x => [x.won, x.n, x.p, x.a || '', x.c, x.id])]); const f = r.rows.find(x => x.id === r.fresh); $('ok-draw').textContent = f ? `새로 뽑힌 분은 ${f.n}님이에요. 문자를 보내 주세요` : ''; if (r.draws.some(d => d.people) && !r.rows.length) $('e-draw').textContent = '남아 있는 당첨자가 없어요'
}
const btn = (t, f, c = 'text') => { const b = document.createElement('button'); b.type = 'button'; b.className = c; b.textContent = t; b.addEventListener('click', f); return b }
// 다른 화면에서 먼저 바꿨으면 지금 명단을 다시 보여요. 바꾼 뒤에는 자판 자리가 같은 날의 표로 돌아와요
const act = async (p, b, day) => { $('e-draw').textContent = $('ok-draw').textContent = ''; const r = await api(p, b); if (r.ok) winners(r); else { if (r.why === 'gone') { const w = await api('winners'); if (w.ok) winners(w) } $('e-draw').textContent = r.say } await stat(); if (day) (document.querySelector('#won tr.fresh button') || document.querySelector(`#won table[data-day="${day}"] tr:not(.off) button`))?.focus() }
// 손님께 기다린다고 알린 날이 아직 안 지났으면 그 날짜를 먼저 말해요. 당첨된 다음 날 아침에 연락한 것으로 셈해요
async function swap(x) {
  const W = parseInt(S.event.waitDays, 10) || 0, end = Date.parse(x.won + 'T00:00:00+09:00') / 1000 + (1 + W) * 86400, early = W && S.now < end + 86400
  if (await sure('다른 분으로 바꿀까요', `${early ? `아직 기다리는 날이 남았어요. ${bare(end)}까지는 답을 기다려 주세요. ` : ''}${x.n}님을 빼고 ${dayKo(x.won)}까지 들어온 응모에서 한 분을 새로 뽑아요. ${x.n}님은 남은 추첨에서도 빠져요. 되돌릴 수 없어요.`, '바꾸기')) act('swap', { id: x.id }, x.won)
}
async function more(day) { if (await sure('한 분을 더 뽑을까요', `당첨되신 분의 응모가 지워져서 빈 자리예요. ${dayKo(day)}까지 들어온 응모에서 한 분을 뽑아요.`, '뽑기')) act('swap', { day }, day) }
$('draw').addEventListener('click', () => act('draw')); $('undraw').addEventListener('click', () => { shut(); act('undraw') }); $('won-see').addEventListener('click', () => act('winners'))
$('ads-csv').addEventListener('click', async () => { $('e-ads').textContent = ''; const r = await api('friends'); if (!r.ok) return void ($('e-ads').textContent = r.say); if (!r.rows.length) return void ($('e-ads').textContent = '아직 동의한 분이 없어요'); csv('광고문자_동의', [['이름', '휴대폰', '동의한 날', '동의문 판'], ...r.rows.map(x => [x.n, x.p, kst(x.at).toISOString().slice(0, 10), x.v])]); stat() })
function csv(name, rows) { const cell = v => { let s = String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"` }, a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = `정담하루_${name}_${kst(Date.now() / 1000).toISOString().slice(0, 10)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4) }

// 이벤트 끝내기. 설정의 끝 칸이 '끝낼 때까지'일 때만 보여요. 고른 날 밤 12시에 마지막으로 뽑고 닫혀요
const dayOf = s => kst(s).toISOString().slice(0, 10)
function stopBox(r) {
  const on = (r.free || r.closed) && (r.test || ['soon', 'open'].includes(r.state.s)); $('stop-box').hidden = !on; if (!on) return; const t = dayOf(r.now), e = r.closed ? r.event.end.slice(0, 10) : ''
  $('stop-t').textContent = r.closed ? `${dayKo(e)} 밤 12시에 마지막으로 추첨하고 끝나요. 응모 페이지에도 이 날짜가 보여요.` : '지금은 끝나는 날 없이 열려 있어요. 끝내고 싶을 때 마지막 날을 골라 주세요. 그날 밤 12시에 마지막으로 추첨하고 닫혀요.'
  $('stop-d').min = t; $('stop-d').max = dayOf(r.now + 60 * 86400); if (document.activeElement !== $('stop-d')) $('stop-d').value = e || t; $('stop-b').textContent = r.closed ? '날짜 바꾸기' : '이날 끝내기'; $('stop-no').hidden = !r.closed
}
async function stop(day) { $('e-stop').textContent = $('ok-stop').textContent = ''; const r = await api('end', day ? { day } : {}); if (!r.ok) $('e-stop').textContent = r.say; else $('ok-stop').textContent = day ? '끝나는 날을 정했어요' : '다시 끝나는 날 없이 열어 뒀어요'; await stat() }
$('stop-f').addEventListener('submit', async e => { e.preventDefault(); const d = $('stop-d').value; if (!d) return void ($('e-stop').textContent = '마지막 날을 골라 주세요'); if (await sure(`${dayKo(d)}에 끝낼까요`, '그날 밤 12시에 마지막으로 추첨하고 응모를 닫아요. 응모 페이지에 끝나는 날이 바로 보여요. 그날이 지나기 전에는 바꿀 수 있어요.', '끝내기')) stop(d) })
$('stop-no').addEventListener('click', () => stop(''))

// 찾기와 지우기
let who = ''
$('find').addEventListener('submit', async e => { e.preventDefault(); $('e-find').textContent = ''; $('found').hidden = true; who = $('f-phone').value; const r = await api('find', { phone: who }); if (!r.ok) return void ($('e-find').textContent = r.say); $('found').hidden = false; $('found-t').textContent = [r.row ? `${r.row.n} ${r.row.p}\n${when(r.row.at)}에 응모했어요. 지금까지 ${r.row.c}번, 응모 번호 ${r.row.id}${r.row.won && !r.row.off ? `\n${dayKo(r.row.won)} 추첨에서 당첨되셨어요` : ''}` : '이 번호로 응모한 기록이 없어요', r.ads ? `광고 문자 받기: ${when(r.ads)}에 동의하셨어요 (동의문 ${r.notice}판)` : '광고 문자 받기: 동의하지 않으셨어요'].join('\n'); $('r-ads').hidden = !r.ads; $('r-entry').hidden = !r.row; $('r-both').hidden = !(r.row && r.ads); stat() })
const ASK = { ads: ['이분을 광고 문자에서 뺄까요', '응모는 그대로 남아요.', '빼기', '광고 문자에서 뺐어요'], entry: ['이분의 응모를 지울까요', '추첨에서도 빠져요. 뽑히셨던 분이면 이번 이벤트에 다시 응모하지 못해요. 되돌릴 수 없어요.', '지우기', '응모를 지웠어요'], both: ['이분의 응모와 광고 문자 동의를 지울까요', '추첨에서도 빠져요. 뽑히셨던 분이면 이번 이벤트에 다시 응모하지 못해요. 되돌릴 수 없어요.', '둘 다 지우기', '응모와 광고 문자 동의를 지웠어요'] }
for (const b of document.querySelectorAll('[data-what]')) b.addEventListener('click', async () => { const [t, p, yes, did] = ASK[b.dataset.what]; if (!(await sure(t, p, yes))) return; const r = await api('remove', { phone: who, what: b.dataset.what }); if (!r.ok) return void ($('e-find').textContent = r.say); $('found').hidden = true; $('e-find').textContent = did; stat(); list(0) })
$('erase-old').addEventListener('click', async () => { if (!(await sure('지난 이벤트 명단을 지울까요', `지난 이벤트에 응모한 ${comma(S.old)}명의 이름과 번호, 주소를 지워요. 되돌릴 수 없어요.`, '지난 명단 지우기'))) return; const r = await api('erase', { sure: '모두 지우기', old: true }); $('e-find').textContent = r.ok ? `지난 이벤트에 응모한 ${comma(r.n)}명을 지웠어요` : r.say; stat() })
$('erase').addEventListener('click', async () => { if (!(await sure('응모 명단을 모두 지울까요', `${S.next ? `${S.free ? '아직 이벤트가 열려 있어요.' : `아직 추첨이 ${S.days - S.draws.filter(d => d.day >= kst(Date.parse(S.event.start) / 1000).toISOString().slice(0, 10)).length}번 남아 있어요.`} 지금 지우면 남은 추첨에서 뽑을 분이 없어요. ` : ''}응모한 ${comma(S.all + S.old)}명의 이름과 번호, 주소를 모두 지워요.${S.won ? ` 당첨자 ${comma(S.won)}명도 함께 지워져요.` : ''} 되돌릴 수 없어요.`, '모두 지우기'))) return; const r = await api('erase', { sure: '모두 지우기' }); $('e-find').textContent = r.ok ? `응모한 ${comma(r.n)}명을 지웠어요` : r.say; shut(); stat(); list(0) })
const sure = (t, p, yes) => new Promise(done => { const d = $('sure'); $('sure-t').textContent = t; $('sure-p').textContent = p; $('sure-yes').textContent = yes; $('sure-yes').classList.toggle('red', /지우기|빼기/.test(yes)); let v = false; $('sure-yes').onclick = () => { v = true; d.close() }; $('sure-no').onclick = () => d.close(); d.onclose = () => done(v); d.showModal() })

// 게임 순위
const much = (g, s) => g === 'sort' ? `${Math.floor(s / 1000)}단계, 별 ${s % 1000}` : g === 'pair' ? `${Math.floor(s / 100)}판, 별 ${s % 100}` : g === 'shop' ? `동전 ${comma(s)}개` : comma(s) + '점'
async function top() { const g = $('g').value, r = await api('top', { g, w: $('w').value }); if (!r.ok) return; $('top-rows').replaceChildren(...r.rows.map((x, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'text'; b.textContent = '빼기'; b.setAttribute('aria-label', `${x.name} 기록 빼기`); b.onclick = async () => { if (await sure(`${x.name} 기록을 뺄까요`, '이번 주와 전체 순위에서 모두 빠져요.', '빼기')) { await api('untop', { g, id: x.id }); top(); stat() } }; return row([i + 1, x.name, much(g, x.s), when(x.at), b]) })); $('top-none').hidden = r.rows.length > 0 }
$('g').addEventListener('change', top); $('w').addEventListener('change', top)

// 설정 확인: 이벤트_설정.json을 서버가 어떻게 읽었는지 그대로 보여요
const full = (s, bare) => { const t = Date.parse(s); if (!Number.isFinite(t)) return '[?]'; const d = kst(t / 1000), h = d.getUTCHours(), m = d.getUTCMinutes(); return `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${'일월화수목금토'[d.getUTCDay()]}요일${bare ? '' : ` ${h ? h === 12 ? '낮 12시' : `${h < 12 ? '오전' : '오후'} ${h % 12}시` : '0시'}${m ? ` ${m}분` : ''}`}` }
function look(r) {
  const E = r.event, v = s => s === undefined || s === '' ? '[?]' : String(s), sh = s => s && !/\[\?\]/.test(s), ready = r.state.s !== 'unset'
  $('set-lead').textContent = r.wrong ? ready ? '방금 고친 설정에 틀린 곳이 있어서 고치기 전 내용으로 열려 있어요. 맨 위의 글을 보고 고쳐 주세요.' : '설정에 틀린 곳이 있어서 응모를 받지 않아요. 맨 위의 글을 보고 고쳐 주세요.' : ready ? '이대로 올리면 응모를 받을 수 있어요. 날짜와 글이 맞는지 한 번 봐 주세요.' : '아직 이대로 올리면 응모를 받지 않아요. [?]로 된 칸을 채워 주세요.'
  const gone = r.free ? `마지막 추첨 ${E.eraseDays}일 뒤, 길어져도 응모한 날부터 1년 뒤` : r.last ? full(new Date((r.last + E.eraseDays * 86400 - 1) * 1000).toISOString(), true) + '이 지나면' : `마지막 추첨 ${E.eraseDays}일 뒤`
  const L = [['이벤트 이름', v(E.title)], ['선물', v(E.prize)], ['당첨 인원', E.daily ? `하루 ${E.daily}명${r.days && !r.free ? `, ${r.days}일 동안 모두 ${E.daily * r.days}명` : ''}` : '[?]'], ['응모 시작', full(E.start)], ['응모 끝', r.free ? "끝낼 때까지. 맨 위의 '이벤트 끝내기'에서 끝내요" : full(E.end)], ['추첨', '날마다 밤 12시가 지나면 저절로'], ['응모 늘리는 방법', r.step ? `주스 정렬 ${r.step}단계를 깨야 응모하고, ${r.step}단계마다 한 번 더` : r.how === 'step' ? '단계라고 적었지만 게임을 아직 이어 두지 않아서 응모를 받지 않아요' : r.lot ? `게임을 한 판 깰 때마다 한 번, 하루 ${r.lot}번까지` : r.how === 'game' ? '게임이라고 적었지만 아직 이어 두지 않아서 응모는 한 번만 돼요' : r.how === 'daily' ? '게임과 상관없이 날마다 한 번 더' : '끔. 응모는 한 번만 돼요'], ['쇼핑몰 주소', r.mall], ['개인정보처리방침', v(E.policy)], ['이름, 번호, 주소 지우기', gone], ['당첨자 답', parseInt(E.waitDays, 10) > 0 ? `주소를 다시 여쭤보고 ${parseInt(E.waitDays, 10)}일 기다려요` : '기다리는 날을 적지 않아요'], ['인증 문자', `${r.test ? '시험판이라 보내지 않아요. ' : `오늘 ${comma(r.texts)}건 보냈어요. `}하루 ${comma(r.textMax)}건까지`], ['문의', v(E.contact)], ['받는 곳', sh(E.keeper) ? `정담하루(${E.keeper})` : '[?]'], ['맡기는 곳', sh(E.helpers) ? E.helpers : '[?]'],
    ['쿠폰', r.test && !(sh(E.coupon) && r.hasCode) ? `${sh(E.coupon) ? E.coupon : '[?]'}. 쿠폰과 쿠폰 번호를 다 적어야 실제 페이지에 나와요` : r.coupon ? `${r.coupon}. 광고 문자에 동의한 분께만 번호를 보여요` : '안 정했어요. 쿠폰 이야기는 나오지 않아요'], ['쿠폰 쓰는 법', sh(E.couponUse) ? E.couponUse : '안 적었어요'], ['가게 전화번호', v(E.tel)], ['무료수신거부 번호', v(E.stop)], ['가게 정보', sh(E.shop) ? E.shop : '안 적었어요'], ['동의문 판', v(E.notice)]]
  $('set-rows').replaceChildren(...L.map(([k, s]) => { const tr = document.createElement('tr'), th = document.createElement('th'), td = document.createElement('td'); th.scope = 'row'; th.textContent = k; td.textContent = s; tr.append(th, td); return tr })); $('set-see').hidden = !r.test
}

// 광고 문자. 받을 글을 그대로 보여 드리고, 한 번 더 확인한 뒤에만 보내요
const MSG = { ad: '광고 문자', told: '동의 처리 결과', ask: '계속 받으실지 여쭤보기' }; let wait = 0
function msgs(r) {
  clearTimeout(wait); if (!r.ok) return void ($('e-msg').textContent = r.say); $('m-who').textContent = r.ad ? `지금 보낼 수 있는 분은 ${comma(r.ad)}명이에요` : '아직 동의한 분이 없어요'
  $('m-lack').textContent = r.lack.length ? `이벤트_설정.json에 ${r.lack.join(', ')}를 적어야 보낼 수 있어요` : !r.test && !r.open ? '지금은 광고 문자를 보낼 수 없는 시간이에요. 아침 8시부터 밤 9시까지 보낼 수 있어요' : r.test ? '시험판이라 문자가 실제로 나가지 않아요' : ''
  $('m-told-box').hidden = !r.told; $('m-told').textContent = `동의한 결과를 아직 알리지 않은 분이 ${comma(r.told)}명이에요. 동의하신 날부터 14일 안에 알려야 해요`; $('m-ask-box').hidden = !r.ask; $('m-ask').textContent = `동의하신 지 2년이 다 되어 가는 분이 ${comma(r.ask)}명이에요. 2년마다 계속 받으실지 여쭤봐야 해요`
  $('m-none').hidden = r.rows.length > 0; $('m-rows').replaceChildren(...r.rows.map(m => {
    const d = document.createElement('div'), p = document.createElement('p'), q = document.createElement('p'); d.className = 'card'; d.dataset.msg = m.id; p.textContent = `${when(m.at)} ${MSG[m.kind]}${m.text ? '\n' + m.text : ''}`; q.className = 'lead'
    q.textContent = [`${comma(m.n)}명 가운데 ${comma(m.ok)}명께 ${r.test ? '보낸 것으로 적었어요' : '보냈어요'}`, m.w ? `남은 분 ${comma(m.w)}명` : '', m.bad ? `못 보낸 분 ${comma(m.bad)}명` : '', m.off ? `그사이 그만 받으신 분 ${comma(m.off)}명` : '', m.dim ? `나갔는지 알 수 없는 분 ${comma(m.dim)}명. 문자 업체에서 확인해 주세요` : ''].filter(Boolean).join(', '); d.append(p, q)
    if (m.state !== 'done') { const a = document.createElement('div'); a.className = 'acts'; const go = (t, what) => btn(t, async () => { $('e-msg').textContent = ''; msgs(await api('halt', { id: m.id, what })) }, 'btn ghost'); a.append(...(m.state === 'go' ? [go('멈추기', 'stop')] : [go('이어 보내기', 'go'), go('남은 분께는 보내지 않기', 'end')])); d.append(a) } return d
  })); if (r.rows.some(m => m.state === 'go') && !$('p-ads').hidden) wait = setTimeout(async () => msgs(await api('msgs')), 1500)
}
const idOf = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('')
async function sendMsg(kind, text = '') {
  $('e-msg').textContent = $('ok-msg').textContent = ''; const id = idOf(), d = await api('draft', { kind, text }); if (!d.ok) return void ($('e-msg').textContent = d.say); if (!d.people) return void ($('e-msg').textContent = '받을 분이 없어요')
  if (!(await sure(`${comma(d.people)}명께 보낼까요`, `${d.text}\n\n${d.long ? '장문' : '단문'} 문자 한 분에 한 통이에요.${d.risk.length ? ` 식품 광고에서 조심해야 하는 말이 있어요: ${d.risk.join(', ')}` : ''}${S?.test ? ' 시험판이라 실제로 나가지 않아요.' : ' 보낸 뒤에는 되돌릴 수 없어요.'}`, '보내기'))) return
  const r = await api('say', { kind, text, id }); if (!r.ok) return void ($('e-msg').textContent = r.say); msgs(r); if (kind === 'ad') $('m-text').value = ''; $('ok-msg').textContent = S?.test ? '보내는 시험을 했어요' : '보내기 시작했어요'; stat()
}
$('m-form').addEventListener('submit', e => { e.preventDefault(); sendMsg('ad', $('m-text').value) }); $('m-told-b').addEventListener('click', () => sendMsg('told')); $('m-ask-b').addEventListener('click', () => sendMsg('ask'))
$('m-drop').addEventListener('submit', async e => {
  e.preventDefault(); $('e-msg').textContent = $('ok-msg').textContent = ''; const L = [...new Set($('m-nums').value.split(/[\n,;]+/).map(s => s.trim()).filter(Boolean))]; if (!L.length) return void ($('e-msg').textContent = '뺄 번호를 적어 주세요'); if (!(await sure(`번호 ${comma(L.length)}개를 뺄까요`, '광고 문자를 더 보내지 않아요. 응모는 그대로 남아요.', '빼기'))) return
  let n = 0, quiet = 0, none = 0; for (let i = 0; i < L.length; i += 100) { const r = await api('drop', { phones: L.slice(i, i + 100) }); if (!r.ok) { if (L.length > 100 && r.why === 'phone') continue; return void ($('e-msg').textContent = r.say) } n += r.n; quiet += r.quiet; none += r.none }
  $('m-nums').value = ''; $('ok-msg').textContent = `${comma(n)}명을 뺐어요${none ? `. ${comma(none)}개는 명단에 없는 번호예요` : ''}${quiet ? `. ${comma(quiet)}명께는 뺐다는 문자를 보내지 못했어요` : ''}`; msgs(await api('msgs')); stat()
})

const TABS = ['list', 'draw', 'ads', 'find', 'game', 'log', 'set']
function tab(id, focus) { shut(); for (const t of TABS) { const on = t === id; $('t-' + t).setAttribute('aria-selected', on); $('t-' + t).tabIndex = on ? 0 : -1; $('p-' + t).hidden = !on } if (focus) $('t-' + id).focus(); if (id === 'game') top(); clearTimeout(wait); if (id === 'ads') stat().then(async ok => ok && msgs(await api('msgs'))); if (['log', 'set', 'draw'].includes(id)) stat(); if (id === 'list') stat().then(ok => ok && list(0)) }
for (const t of TABS) { $('t-' + t).addEventListener('click', () => tab(t)); $('t-' + t).addEventListener('keydown', e => { const i = TABS.indexOf(t); if (e.key === 'ArrowRight') tab(TABS[(i + 1) % TABS.length], true); if (e.key === 'ArrowLeft') tab(TABS[(i + TABS.length - 1) % TABS.length], true) }) }
const start = () => tab('list')
start()
