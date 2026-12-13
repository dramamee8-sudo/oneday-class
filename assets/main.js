// 공방 전화번호: 사이트에 공개돼요. 정해지면 따옴표 안에 적기만 하면 전화 버튼이 나타나요. (예: '010-1234-5678')
const PHONE = '';

(function () {
  if (PHONE) {
    const line = document.getElementById('phone-line');
    const link = document.getElementById('phone-link');
    link.textContent = PHONE;
    link.href = 'tel:' + PHONE.replace(/[^0-9+]/g, '');
    line.hidden = false;
  }

  const form = document.getElementById('inquiry-form');
  if (!form) return;
  const status = document.getElementById('form-status');
  const submit = document.getElementById('form-submit');
  const done = document.getElementById('form-done');

  const say = (text, kind) => {
    status.textContent = text;
    status.className = 'form-status' + (kind ? ' is-' + kind : '');
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = form.name.value.trim();
    const contact = form.contact.value.trim();
    const consent = document.getElementById('f-consent').checked;

    if (!name) { say('이름을 적어 주세요.', 'error'); form.name.focus(); return; }
    if (!contact) { say('연락받을 전화번호나 이메일을 적어 주세요.', 'error'); form.contact.focus(); return; }
    if (!consent) { say('개인정보 수집·이용에 동의해야 문의를 보낼 수 있어요.', 'error'); document.getElementById('f-consent').focus(); return; }

    submit.disabled = true;
    say('보내는 중이에요…');
    try {
      const r = await fetch('/api/inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          contact,
          message: form.message.value.trim(),
          consent,
          website: form.website.value,
        }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || '문의를 보내지 못했어요. 잠시 뒤 다시 보내 주세요.');
      form.hidden = true;
      done.hidden = false;
      done.focus();
    } catch (err) {
      say(err.message || '문의를 보내지 못했어요. 잠시 뒤 다시 보내 주세요.', 'error');
      submit.disabled = false;
    }
  });
})();
