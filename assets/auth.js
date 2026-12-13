// 회원가입·로그인·회원 페이지 공통 — 공개 키만 쓴다. 로그인 표(세션)는 탭을 닫으면 사라지는 sessionStorage에 둔다.
(function () {
  const TOKEN = 'member-token';
  const $ = (id) => document.getElementById(id);
  let cfg = null;

  async function config() {
    if (cfg) return cfg;
    const r = await fetch('/api/auth-config');
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || '회원 기능에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.');
    cfg = data;
    return cfg;
  }

  async function auth(path, body, token) {
    const { url, key } = await config();
    const r = await fetch(`${url}/auth/v1/${path}`, {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, data };
  }

  const say = (el, text, kind) => { el.textContent = text; el.className = 'form-status' + (kind ? ' is-' + kind : ''); };
  const busy = (btn, on) => { btn.disabled = on; };

  // 회원가입
  const signup = $('signup-form');
  if (signup) {
    const msg = $('signup-msg');
    signup.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = signup.email.value.trim();
      const password = signup.password.value;
      if (!email) return say(msg, '이메일을 적어 주세요.', 'error');
      if (password.length < 8) return say(msg, '비밀번호는 8자 이상으로 정해 주세요.', 'error');
      if (!$('s-consent').checked) return say(msg, '개인정보 수집·이용에 동의해야 가입할 수 있어요.', 'error');
      const btn = signup.querySelector('button[type=submit]');
      busy(btn, true); say(msg, '가입하는 중이에요…');
      try {
        const { ok, data } = await auth('signup', { email, password, data: { consent: true, consent_at: new Date().toISOString() } });
        if (!ok) throw new Error(/registered|exists/i.test(data.msg || data.error_description || '') ? '이미 가입된 이메일이에요. 로그인해 주세요.' : '가입하지 못했어요. 이메일 주소를 확인하고 다시 시도해 주세요.');
        if (data.access_token) { sessionStorage.setItem(TOKEN, data.access_token); location.href = '/members.html'; return; }
        signup.hidden = true;
        $('signup-done').hidden = false;
      } catch (err) { say(msg, err.message, 'error'); busy(btn, false); }
    });
  }

  // 로그인
  const login = $('login-form');
  if (login) {
    const msg = $('login-msg');
    login.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = login.email.value.trim();
      const password = login.password.value;
      if (!email || !password) return say(msg, '이메일과 비밀번호를 적어 주세요.', 'error');
      const btn = login.querySelector('button[type=submit]');
      busy(btn, true); say(msg, '로그인하는 중이에요…');
      try {
        const { url, key } = await config();
        const r = await fetch(`${url}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
        const data = await r.json().catch(() => ({}));
        if (!r.ok || !data.access_token) {
          throw new Error(/confirm/i.test(data.error_code || data.msg || '') ? '가입 확인 메일의 링크를 먼저 눌러 주세요.' : '이메일 또는 비밀번호가 맞지 않아요.');
        }
        sessionStorage.setItem(TOKEN, data.access_token);
        location.href = '/members.html';
      } catch (err) { say(msg, err.message, 'error'); busy(btn, false); login.password.value = ''; login.password.focus(); }
    });

    const forgot = $('forgot');
    if (forgot) forgot.addEventListener('click', async () => {
      const email = login.email.value.trim();
      if (!email) { say(msg, '비밀번호를 다시 정할 이메일을 먼저 적어 주세요.', 'error'); login.email.focus(); return; }
      try { await auth('recover', { email }); } catch (_) { /* 가입 여부는 알려 주지 않는다 */ }
      say(msg, '메일을 확인해 주세요. 가입된 이메일이면 비밀번호를 다시 정하는 링크가 가요.', 'ok');
    });
  }

  // 회원 전용 페이지
  const members = $('members-view');
  if (members) {
    const token = sessionStorage.getItem(TOKEN);
    if (!token) { location.replace('/login.html'); return; }
    fetch('/api/members', { headers: { Authorization: `Bearer ${token}` } })
      .then(async (r) => {
        const data = await r.json().catch(() => ({}));
        if (r.status === 401) { sessionStorage.removeItem(TOKEN); location.replace('/login.html'); return; }
        if (!r.ok) throw new Error(data.error || '불러오지 못했어요.');
        $('m-email').textContent = data.email;
        $('m-content').textContent = data.content;
        members.hidden = false;
      })
      .catch((err) => { $('m-msg').textContent = err.message; });

    $('logout').addEventListener('click', async () => {
      try { await auth('logout', null, token); } catch (_) { /* 이미 끊긴 표여도 화면은 로그아웃 */ }
      sessionStorage.removeItem(TOKEN);
      location.href = '/';
    });
  }
})();
