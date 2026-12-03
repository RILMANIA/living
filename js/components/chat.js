/* Ruang percakapan bot — dibuka saat sebuah kartu dipilih.
   Hubungkan ke bot-mu lewat js/config.js -> bots.<nama>.endpoint
   Suwung & Terrain: bot lokal (ndjson). API lain: POST {message, history:[{role,text}]} -> {reply:"..."} */
(function () {
  const L = window.LIVING;
  const ROOMS = {
    suwung: { title: 'SUWUNG', sub: 'Mindfulness and inner space.', ph: 'Tulis pertanyaanmu…', hello: 'Silakan bertanya. Apa yang sedang ada di benakmu?',
      chips: ['Apa itu sukma menurut SUWUNG?', 'Apa perbedaan roh, sukma, dan kesadaran?', 'Mengapa manusia dilahirkan untuk belajar?'] },
    terrain: { title: 'TERRAIN', sub: 'Health and the landscape of your body.', ph: 'Tulis pertanyaanmu…', hello: 'Silakan bertanya. Apa yang sedang ingin kamu pahami tentang tubuhmu?',
      chips: ['Apa itu terrain?', 'Kenapa pH tubuh penting?', 'Kuman ada di mana-mana, tapi kenapa hanya sebagian orang yang sakit?'] },
    living: { title: 'LIVING', sub: 'Philosophy and the art of living.', hello: 'Welcome home. What question about life, time, or wisdom is on your mind?',
      chips: ['What does a balanced life mean?', 'Ancient wisdom for a busy day', 'How do I live with intention?'] }
  };
  const $ = s => document.querySelector(s);
  const chat = L.chat = {};
  let room, log, form, input, chips, current = null, history = [], lastFocus = null;

  function add(role, text, cls) {
    const d = document.createElement('div'); d.className = 'msg ' + (role === 'me' ? 'me' : '') + (cls ? ' ' + cls : ''); d.textContent = text;
    log.appendChild(d); log.scrollTop = log.scrollHeight; return d;
  }
  /* bot lokal (ndjson): membaca aliran jawaban baris demi baris, teks tampil sambil ditulis */
  async function askStream(cfg, text, bubble) {
    const prior = history.slice(0, -1).map(h => ({ role: h.role === 'bot' ? 'assistant' : 'user', content: h.text }));
    const headers = { 'Content-Type': 'application/json' }; if (cfg.code) headers['X-Kode'] = cfg.code;
    const r = await fetch(cfg.endpoint, { method: 'POST', headers, body: JSON.stringify({ pesan: text, riwayat: prior }) });
    if (!r.ok) {
      let m = ''; try { const j = await r.json(); m = j.galat || ''; } catch (e) {}
      if (r.status === 403) throw new Error(m === 'kode' ? 'Bot ini memerlukan kode akses.' : (m || 'Akses ditolak.'));
      if (r.status === 429) throw new Error(m || 'Terlalu banyak pertanyaan. Silakan coba lagi sebentar lagi.');
      throw new Error('Server menjawab ' + r.status);
    }
    const rd = r.body.getReader(), dec = new TextDecoder('utf-8');
    let buf = '', out = '';
    for (;;) {
      const { value, done } = await rd.read(); if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!line) continue;
        let j; try { j = JSON.parse(line); } catch (e) { continue; }
        if (j.antre != null) { bubble.textContent = 'Menunggu giliran…'; bubble.classList.add('typing'); }
        if (j.t) { if (!out) { bubble.classList.remove('typing'); } out += j.t; bubble.textContent = out; log.scrollTop = log.scrollHeight; }
        if (j.galat) throw new Error(j.galat);
      }
    }
    return out;
  }
  function hint(id) {
    const c = L.config.bots[id] || {}, port = (c.endpoint || '').match(/:(\d+)/);
    return L.config.debug ? ' (Untuk Ibu Menuk: klik jalankan.bat (nyalakan Ollama + bot)' + (port ? ' — bot ' + id + ' memakai port ' + port[1] : '') + '.)' : '';
  }
  async function send(text) {
    text = (text || '').trim(); if (!text || !current) return;
    const id = current, cfg = L.config.bots[id] || {};
    add('me', text); history.push({ role: 'user', text }); input.value = ''; chips.style.display = 'none';
    const msg = add('bot', 'Listening…', 'typing');
    let reply = '';
    try {
      if (cfg.endpoint && cfg.type === 'ndjson') {
        reply = await askStream(cfg, text, msg);
        if (!reply) reply = '(Tidak ada jawaban. Silakan coba lagi.)';
      } else if (cfg.endpoint) {
        const r = await fetch(cfg.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bot: id, message: text, history }) });
        const j = await r.json(); reply = j.reply || j.message || JSON.stringify(j);
      } else {
        await new Promise(r => setTimeout(r, 900));
        reply = 'This is the front-end prototype, so I cannot answer for real yet. To connect this room, add your bot’s address in js/config.js (bots.' + id + '.endpoint) — then your words will meet its answer here.';
      }
    } catch (e) {
      const offline = e instanceof TypeError;                       // gagal menjangkau server
      reply = offline ? id.toUpperCase() + ' sedang beristirahat. Silakan coba lagi nanti.' + hint(id) : e.message;
      console.warn('[LIVING] bot ' + id + ':', e);
    }
    msg.classList.remove('typing'); msg.textContent = reply; log.scrollTop = log.scrollHeight;
    history.push({ role: 'bot', text: reply });
  }
  /* cek apakah bot sudah menyala (tampil sebagai catatan kecil di awal ruang) */
  async function checkStatus(id) {
    const cfg = L.config.bots[id] || {}; if (!cfg.status) return;
    try {
      const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 3500);
      const r = await fetch(cfg.status, { signal: ctl.signal }); clearTimeout(to);
      const s = await r.json();
      if (current !== id) return;
      if (s.ollama === false) add('bot', 'Mesin bahasa (Ollama) belum menyala.' + (L.config.debug ? ' Nyalakan Ollama lebih dulu.' : ''), 'note');
      else if (s.model_ada === false) add('bot', 'Model bahasa belum terunduh di komputer ini.', 'note');
    } catch (e) {
      if (current === id) add('bot', id.toUpperCase() + ' belum menyala.' + hint(id), 'note');
    }
  }
  chat.open = function (id, ox, oy) {
    const R = ROOMS[id]; if (!R) return; current = id; history = [];
    room.dataset.bot = id; $('#bot-title').textContent = R.title; $('#bot-sub').textContent = R.sub;
    $('#bot-sym').innerHTML = L.cards.symbol(id, 54);
    input.placeholder = R.ph || 'Write your message…';
    log.innerHTML = ''; add('bot', R.hello); checkStatus(id);
    chips.innerHTML = ''; chips.style.display = '';
    R.chips.forEach(c => { const b = document.createElement('button'); b.type = 'button'; b.textContent = c; b.addEventListener('click', () => send(c)); chips.appendChild(b); });
    room.style.setProperty('--ox', ox + 'px'); room.style.setProperty('--oy', oy + 'px');
    lastFocus = document.activeElement; room.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => room.classList.add('open'));
    setTimeout(() => input.focus({ preventScroll: true }), 700);
  };
  chat.close = function () {
    room.classList.remove('open'); room.setAttribute('aria-hidden', 'true'); document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  };
  chat.init = function () {
    room = $('#bot-room'); log = $('#bot-log'); form = $('#bot-form'); input = $('#bot-input'); chips = $('#bot-chips');
    form.addEventListener('submit', e => { e.preventDefault(); send(input.value); });
    $('#bot-close').addEventListener('click', chat.close);
    window.addEventListener('keydown', e => { if (e.key === 'Escape' && room.classList.contains('open')) chat.close(); });
  };
})();
