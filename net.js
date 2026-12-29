// net.js — 화면은 여기, 서버는 Supabase에 있어요. 화면이 부르는 /api/ 를 Supabase로 보내 줘요
// 주소가 서로 달라서 쿠키를 못 써요. 서버가 준 표식은 이 휴대폰에, 명단에 들어간 표시는 이 창에만 둬요
(() => {
  const API = 'https://bnkyuvaoqeujkfbixzio.supabase.co/functions/v1/jd', get = (s, k) => { try { return s.getItem(k) || '' } catch { return '' } }, put = (s, k, v) => { try { v ? s.setItem(k, v) : s.removeItem(k) } catch {} }, L = localStorage, S = sessionStorage, u = new URL(location.href), h = new URLSearchParams(u.hash.slice(1))
  const JD = window.JD = { gate: u.searchParams.get('k') || get(L, 'jd-gate'), setup: h.get('setup') || '' }
  if (u.searchParams.has('k') || JD.setup) { if (/^[\w-]{16,100}$/.test(JD.gate)) put(L, 'jd-gate', JD.gate); u.searchParams.delete('k'); if (JD.setup) u.hash = ''; history.replaceState(null, '', u.pathname + u.search + u.hash) }
  const old = window.fetch.bind(window)
  window.fetch = async (p, o = {}) => {
    if (typeof p !== 'string' || !p.startsWith('/api/')) return old(p, o)
    const jar = ['jd_dev', 'jd_list'].map(k => [k, get(k === 'jd_list' ? S : L, k)]).filter(x => x[1]).map(x => x.join('=')).join('; ')
    const r = await old(API + p, { ...o, credentials: 'omit', referrerPolicy: 'no-referrer', headers: { ...(o.headers || {}), ...(jar ? { 'x-jd-jar': jar } : {}), ...(JD.gate ? { 'x-jd-gate': JD.gate } : {}) } })
    const m = (r.headers.get('x-jd-set') || '').match(/^(jd_dev|jd_list)=([\w.-]*)$/); if (m) put(m[1] === 'jd_list' ? S : L, m[1], m[2]); return r
  }
})()
