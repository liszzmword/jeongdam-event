fetch('/api/game').then(r => (r.ok ? r.text() : '')).catch(() => '').then(s => { if (!s) return void location.replace('event/'); document.open(); document.write(s); document.close() })
