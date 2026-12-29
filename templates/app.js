/* standards/templates/web_page_types_v1/app.js
 * 공통 인터랙션: 모바일 메뉴, 현재 메뉴 표시, 존(#1/#2/#3) 보기 토글, 필터, FAQ, 폼 검증
 */
document.addEventListener('DOMContentLoaded', () => {
  // 1) 모바일 메뉴 토글
  const toggle = document.querySelector('[data-menu-toggle]');
  const nav = document.querySelector('[data-nav]');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', nav.classList.contains('open') ? 'true' : 'false');
    });
  }

  // 2) 스케치 영역(#1/#2/#3) 표시 토글
  const zoneBtn = document.querySelector('[data-zone-toggle]');
  if (zoneBtn) {
    zoneBtn.addEventListener('click', () => {
      document.body.classList.toggle('show-zones');
      const on = document.body.classList.contains('show-zones');
      zoneBtn.textContent = on ? '영역 숨기기' : '영역 보기';
    });
  }

  // 3) 현재 파일 기준 상단 메뉴 활성화
  const page = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav a').forEach((a) => {
    const href = a.getAttribute('href');
    if (href === page) a.classList.add('active');
  });

  // 4) Type 4: 카드 필터 탭
  const chips = document.querySelectorAll('[data-filter]');
  const items = document.querySelectorAll('[data-category]');
  if (chips.length && items.length) {
    chips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const key = chip.getAttribute('data-filter');
        chips.forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        items.forEach((item) => {
          const cat = item.getAttribute('data-category');
          item.style.display = key === 'all' || cat === key ? '' : 'none';
        });
      });
    });
  }

  // 5) Type 5: FAQ 아코디언
  document.querySelectorAll('.faq-q').forEach((btn) => {
    btn.addEventListener('click', () => {
      const parent = btn.closest('.faq-item');
      if (parent) parent.classList.toggle('open');
    });
  });

  // 6) Type 6: 문의 폼 기본 검증 (데모)
  const form = document.querySelector('[data-demo-form]');
  const msg = document.querySelector('[data-form-msg]');
  if (form && msg) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      const name = form.querySelector('[name="name"]')?.value?.trim() || '고객';
      msg.textContent = `${name}님의 문의가 정상 접수되었습니다. (템플릿 데모 — 실제 전송 시 Web3Forms/API 연결)`;
      msg.classList.add('show');
      form.reset();
    });
  }
});
