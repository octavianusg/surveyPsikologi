(() => {
  const section = {
    title: 'Pola Komunikasi', code: '', art: 2, intro: 'Pikirkan bagaimana anda dan pasangan ketika menghadapi persoalan. Pilih angka yang menggambarkan seberapa mungkin setiap perilaku terjadi.', questions: [
      'Kedua pasangan sama-sama menghindari pembahasan masalah tersebut.', 'Kedua pasangan sama-sama berusaha mendiskusikan masalah tersebut.', 'Saya berusaha memulai diskusi, sementara pasangan saya berusaha menghindari diskusi tersebut.', 'Pasangan saya berusaha memulai diskusi, sementara saya berusaha menghindari diskusi tersebut.', 'Kedua pasangan saling mengungkapkan perasaan satu sama lain.', 'Kedua pasangan saling menyalahkan, menuduh, atau mengkritik satu sama lain.', 'Kedua pasangan saling mengusulkan kemungkinan solusi dan jalan tengah (kompromi).', 'Saya menekan, mengomel, atau menuntut, sementara pasangan saya menarik diri, terdiam, atau menolak membahas masalah itu lebih lanjut.', 'Pasangan saya menekan, mengomel, atau menuntut, sementara saya menarik diri, terdiam, atau menolak membahas masalah itu lebih lanjut.', 'Saya melontarkan kritik, sementara pasangan saya membela diri.', 'Pasangan saya melontarkan kritik, sementara saya membela diri.']
  };
  let state;
  // crypto.randomUUID is missing on older Safari/Android (iOS < 15.4); build a v4 UUID by hand there.
  const uuid = () => {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    const h = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  };
  const fresh = () => ({ id: uuid(), i: 0, answers: Array(section.questions.length).fill(null), profile: {}, eligible: {}, consent: false });
  const mount = () => document.getElementById('main');
  // A single canvas stays mounted throughout the questionnaire. The pigment
  // changes in irregular bands while a slow wave continues across each print.
  let paintStage;
  function preparePaint(canvas) {
    const ctx = canvas.getContext('2d');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const cache = new Map();
    let frameId = 0, previous = null, incoming = null, begun = 0, requested = -1;
    function pigment(index) {
      if (!cache.has(index)) {
        const image = new Image();
        image.src = 'items/' + String(index + 1).padStart(2, '0') + '.webp';
        cache.set(index, image.decode().then(() => image).catch(() => null));
      }
      return cache.get(index);
    }
    function paint(time) {
      cancelAnimationFrame(frameId);
      if (!incoming || !canvas.isConnected) return;
      if (!ctx) { canvas.style.backgroundImage = 'url(' + incoming.src + ')'; return; }
      const size = canvas.width;
      const still = motion.matches;
      const progress = still ? 1 : Math.min(1, (time - begun) / 1200);
      ctx.clearRect(0, 0, size, size);
      if (still) { ctx.drawImage(incoming, 0, 0, size, size); return; }
      for (let y = 0; y < size; y += 6) {
        const v = y / size;
        const phase = time / 3800;
        const wave = Math.sin(v * 7 + phase) * 2.2 + Math.sin(v * 13 - phase * .7) * .8;
        const drift = Math.sin(phase * .7 + v * 4) * 1.3;
        const height = Math.min(6, size - y);
        const stripe = (img, alpha, shift) => {
          if (!img || alpha <= 0) return;
          ctx.globalAlpha = alpha;
          ctx.drawImage(img, 0, Math.max(0, Math.min(img.height - 1, v * img.height + drift)), img.width, Math.max(1, height * img.height / size), wave + shift - 5, y, size + 10, height);
        };
        const mix = Math.min(1, Math.max(0, progress * 1.65 - v * .45 - .10 * (1 + Math.sin(v * 8))));
        const ease = mix * mix * (3 - 2 * mix);
        if (previous && progress < 1) stripe(previous, 1, -ease * 1.5);
        stripe(incoming, previous && progress < 1 ? ease : 1, (1 - ease) * 1.5);
      }
      ctx.globalAlpha = 1;
      if (progress >= 1) previous = null;
      if (!document.hidden) frameId = requestAnimationFrame(paint);
    }
    const refresh = () => paint(performance.now());
    // Safari < 14 only supports the older addListener API on media queries.
    if (motion.addEventListener) motion.addEventListener('change', refresh); else motion.addListener(refresh);
    document.addEventListener('visibilitychange', refresh);
    return {
      async show(index) {
        requested = index;
        const image = await pigment(index);
        if (index !== requested || !canvas.isConnected || !image) return;
        previous = incoming; incoming = image; begun = performance.now(); refresh();
        if (index < 28) void pigment(index + 1);
      },
      dispose() { requested = -1; cancelAnimationFrame(frameId); if (motion.removeEventListener) motion.removeEventListener('change', refresh); else motion.removeListener(refresh); document.removeEventListener('visibilitychange', refresh); }
    };
  }
  function frame(label, title, body, art = 2, questionIndex = null, lead = '') {
    document.body.dataset.chapter = String(art);
    const main = mount(), question = questionIndex !== null;
    let page = main.querySelector('.survey-page');
    if (!page) {
      main.innerHTML = '<section class="survey-page"><div class="survey-art" aria-hidden="true"><canvas width="480" height="480"></canvas></div><div class="survey-shell"><div class="survey-sheet"></div></div></section>';
      page = main.querySelector('.survey-page');
    }
    page.style.setProperty('--chapter', 'url(chapter' + art + '.webp)');
    page.classList.toggle('question-spread', question);
    if (question) {
      if (!paintStage) paintStage = preparePaint(page.querySelector('canvas'));
      paintStage.show(questionIndex);
    } else if (paintStage) {
      paintStage.dispose(); paintStage = null;
      const canvas = page.querySelector('canvas');
      canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height);
    }
    page.querySelector('.survey-sheet').innerHTML = (label ? '<p class="survey-label">' + label + '</p>' : '') + (lead ? '<p class="survey-context">' + lead + '</p>' : '') + '<h1 tabindex="-1">' + title + '</h1>' + body;
    window.scrollTo(0, 0); page.querySelector('h1').focus({ preventScroll: true });
  }
  const actions = (next = 'Lanjut', back = 'Kembali') => '<div class="survey-actions"><button type="button" class="survey-back">' + back + '</button><button class="survey-next" type="submit">' + next + '</button></div>';
  function bind(next, back) {
    const form = mount().querySelector('form');
    form.onsubmit = e => { e.preventDefault(); next(form) };
    form.querySelector('.survey-back').onclick = back;
  }
  const home = () => location.reload();
  function eligibility() {
    const choices = (name, label) => '<fieldset><legend>' + label + '</legend><div class="survey-choices">' + ['Ya', 'Tidak'].map(val => '<label><input required type="radio" name="' + name + '" value="' + val + '" ' + (state.eligible[name] === val ? 'checked' : '') + '>' + val + '</label>').join('') + '</div></fieldset>';
    frame('Sebelum mulai', 'Apakah survei ini sesuai untuk anda?', '<form>' + choices('married', 'Apakah saat ini status anda menikah?') + choices('ethnic', 'Apakah anda dan pasangan memiliki latar belakang etnis yang berbeda?') + choices('adult', 'Apakah usia pernikahan anda di atas 5 tahun?') + actions() + '</form>');
    bind(f => { state.eligible = Object.fromEntries(new FormData(f)); if (Object.values(state.eligible).every(v => v === 'Ya')) consent(); else end('Terima kasih atas minat anda.', 'Survei ini ditujukan untuk pasangan lintas etnis yang sudah menikah di atas 5 tahun.') }, home);
  }
  function consent() {
    const cards = [['Tujuan Penelitian', 'Memahami pola komunikasi pasangan lintas etnis ketika menghadapi persoalan dan cara mengkomunikasikannya.'], ['Pengalaman anda', 'Mohon untuk menjawab survei ini di tempat yang terpisah dengan pasangan anda.'], ['Nama dan Privasi', 'Dalam penelitian ini, nama lengkap anda dan pasangan digunakan untuk memasangkan jawaban. Jawaban anda akan dirahasiakan dari pasangan anda.'], ['Pilihan anda', 'Partisipasi bersifat sukarela. Anda dapat berhenti kapan saja sebelum mengirim jawaban.'], ['Tentang pratinjau ini', 'Gunakan nama rekaan. Isian hanya berada di halaman ini dan tidak dikirim. Kontak peneliti, akses data, masa simpan, dan ketentuan penarikan akan dilengkapi sebelum penelitian dibuka.']];
    if (window.cpqCollector.enabled) cards.pop();
    frame('Persetujuan partisipasi', 'Sebelum kita mulai', cards.map(([h, p]) => '<div class="survey-note"><h2>' + h + '</h2><p>' + p + '</p></div>').join('') + '<form><label class="survey-check"><input id="agree" required type="checkbox" ' + (state.consent ? 'checked' : '') + '>Saya telah membaca informasi di atas dan bersedia berpartisipasi.</label>' + actions('Saya setuju, lanjutkan', 'Saya tidak bersedia') + '</form>');
    const agree = mount().querySelector('#agree'), btn = mount().querySelector('.survey-next'); btn.disabled = !agree.checked; agree.onchange = () => btn.disabled = !agree.checked;
    bind(() => { state.consent = true; profile() }, () => end('Terima kasih.', 'Anda telah memilih untuk tidak berpartisipasi. Tidak ada jawaban yang dikirim.'));
  }
  function profile() {
    const fields = [['self', 'Nama lengkap anda'], ['partner', 'Nama lengkap pasangan anda'], ['ethnicity', 'Etnis anda'], ['partnerEthnicity', 'Etnis pasangan anda']];
    const numbers = ['relYears'];
    const num = (name, label, min, max) => '<label class="survey-field">' + label + '<input required type="number" inputmode="numeric" step="1" min="' + min + '" max="' + max + '" autocomplete="off" name="' + name + '"></label>';
    const gender = '<fieldset><legend>Jenis kelamin</legend><div class="survey-choices">' + ['Laki-laki', 'Perempuan'].map(val => '<label><input required type="radio" name="gender" value="' + val + '" ' + (state.profile.gender === val ? 'checked' : '') + '>' + val + '</label>').join('') + '</div></fieldset>';
    const duration = '<fieldset><legend>Lama hubungan pernikahan dengan pasangan</legend><div class="survey-duration">' + num('relYears', 'Tahun', 0, 80) + '</div></fieldset>';
    frame('Tentang anda', 'Tentang anda dan Pasangan', (window.cpqCollector.enabled ? '' : '<p>Untuk pratinjau, gunakan nama rekaan.</p>') + '<form>' + fields.map(([key, label]) => '<label class="survey-field">' + label + '<input required maxlength="120" autocomplete="off" name="' + key + '"></label>').join('') + gender + duration + actions() + '</form>');
    for (const key of [...fields.map(([k]) => k), ...numbers]) mount().querySelector('[name="' + key + '"]').value = state.profile[key] ?? '';
    bind(f => { for (const field of f.querySelectorAll('input:not([type=radio])')) { if (!field.value.trim()) { field.value = ''; field.reportValidity(); return } } const data = Object.fromEntries(new FormData(f)); for (const key of numbers) data[key] = Number(data[key]); state.profile = data; intro() }, consent);
  }
  function intro() {
    frame(section.code, section.title, '<p>' + section.intro + '</p><p>Empat pertanyaan pertama membahas saat persoalan muncul. Tujuh pertanyaan berikutnya membahas saat persoalan sedang dibicarakan.</p><form>' + actions('Mulai 11 pertanyaan') + '</form>', section.art);
    bind(() => { state.i = 0; question() }, profile);
  }
  function question() {
    const i = state.i, number = i + 1;
    const context = i < 4 ? 'Ketika suatu masalah atau persoalan muncul dalam hubungan, seberapa besar kemungkinan…' : 'Selama diskusi mengenai masalah atau persoalan tersebut berlangsung, seberapa besar kemungkinan…';
    const options = Array.from({ length: 9 }, (_, j) => '<label><input required type="radio" name="answer" value="' + (j + 1) + '" ' + (state.answers[i] === j + 1 ? 'checked' : '') + '><span>' + (j + 1) + '</span></label>').join('');
    frame('Pola Komunikasi · ' + number + ' / 11', section.questions[i], '<progress max="11" value="' + number + '" aria-label="Pertanyaan ' + number + ' dari 11"></progress><form><fieldset><legend>Pilih satu jawaban</legend><div class="survey-scale">' + options + '</div><div class="survey-cues"><span>1 · Sangat tidak mungkin</span><span>5 · Netral</span><span>9 · Sangat mungkin</span></div></fieldset>' + actions('Lanjut') + '</form>', section.art, i + 18, context);
    const form = mount().querySelector('form');
    form.onchange = () => state.answers[i] = Number(form.elements.answer.value);
    bind(() => {
      if (number === section.questions.length) confirmSubmit();
      else { state.i++; question() }
    }, () => {
      if (i === 0) intro();
      else { state.i--; question() }
    });
  }
  function confirmSubmit() {
    frame('Konfirmasi', 'Apakah anda sudah yakin untuk mengirim semua jawaban anda?', '<p>Setelah dikirim, jawaban anda akan disimpan dan tidak dapat diubah lagi.</p><form>' + actions('Ya, kirim jawaban') + '<p role="status" aria-live="polite" id="send-status"></p></form>', section.art);
    const form = mount().querySelector('form');
    const spinner = document.createElement('span');
    spinner.className = 'survey-spinner';
    spinner.setAttribute('aria-label', 'Menyimpan');
    spinner.hidden = true;
    form.querySelector('.survey-actions').appendChild(spinner);
    let sending = false;
    bind(async () => {
      if (sending) return;
      sending = true;
      const buttons = [...mount().querySelectorAll('button')];
      buttons.forEach(b => b.disabled = true);
      const status = form.querySelector('#send-status');
      status.textContent = '';
      spinner.hidden = false;
      try {
        await window.cpqCollector.send(state.id, state.answers, state.profile, state.consent);
      } catch {
        sending = false;
        spinner.hidden = true;
        buttons.forEach(b => b.disabled = false);
        status.textContent = 'Penyimpanan belum terkonfirmasi. Periksa koneksi, lalu pilih Ya, kirim jawaban untuk mencoba lagi.';
        return;
      }
      document.body.classList.add('confirmed');
      end('Terima kasih sudah berbagi.', 'Jawaban anda sudah tersimpan. Terima kasih telah meluangkan waktu untuk menceritakan pengalaman anda.');
    }, () => { state.i = section.questions.length - 1; question() });
  }
  function end(title, p) { state = fresh(); frame('Penelitian pasangan', title, '<p>' + p + '</p><button class="survey-next" id="survey-home">Kembali ke beranda</button>'); mount().querySelector('#survey-home').onclick = home }
  function meetResearcher() {
    state = fresh();
    frame('Perkenalan peneliti', 'Salam kenal, saya Noviani.', '<p>Saya Noviani Sujarwo, mahasiswa Magister Psikologi Unika Atma Jaya. Saat ini saya sedang meneliti pengalaman pasangan suami istri yang berasal dari latar belakang etnis berbeda.</p><p>Saya ingin memahami cara pasangan berkomunikasi ketika menghadapi persoalan dan cara mereka mengkomunikasikannya. Anda dan pasangan akan mengisi survei ini secara terpisah, dari sudut pandang masing-masing.</p><p>Silahkan luangkan sedikit waktu, survei ini akan memakan waktu sekitar <b>5 menit</b>.</p><form>' + actions('Lanjut ke survei', 'Kembali ke beranda') + '</form>');
    bind(eligibility, home);
  }
  window.meetResearcher = meetResearcher;
  window.startSurvey = meetResearcher;
})();
