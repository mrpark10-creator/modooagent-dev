/* =========================================================
   b2b_landing_v1 — 인터랙션 (FlowPDM 검증본 app.js 기준)
   외부 라이브러리 없이 바닐라 JS만 사용
   · content.json 문구(진단 추천·법적 고지)는 build.py가 심는
     window.LANDING_DATA 로 덮어쓴다. 값이 없으면 아래 기본값 사용.
   ========================================================= */
(function () {
  'use strict';

  var doc = document;

  /* ---------- 0. 공통 ---------- */
  function $(sel, root) { return (root || doc).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || doc).querySelectorAll(sel)); }

  /* ---------- 1. 헤더 스크롤 상태 ---------- */
  var header = $('#siteHeader');
  function onScroll() {
    if (!header) return;
    if (window.scrollY > 8) header.classList.add('is-scrolled');
    else header.classList.remove('is-scrolled');
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- 2. 모바일 메뉴 ---------- */
  var menuToggle = $('#menuToggle');
  var mobileMenu = $('#mobileMenu');

  function setMenu(open) {
    if (!menuToggle || !mobileMenu) return;
    menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    mobileMenu.hidden = !open;
  }

  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', function () {
      setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
    });
    $$('a', mobileMenu).forEach(function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        menuToggle.focus();
      }
    });
    doc.addEventListener('click', function (e) {
      if (menuToggle.getAttribute('aria-expanded') !== 'true') return;
      if (header && !header.contains(e.target)) setMenu(false);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 900) setMenu(false);
    });
  }

  /* ---------- 3. 스크롤 스파이 (현재 섹션 표시) ---------- */
  var navLinks = $$('#mainNav a[data-nav]');
  var navAll = $$('#mainNav a');
  function clearNavActive() {
    navAll.forEach(function (a) { a.classList.remove('is-active'); });
  }
  var firstSpyEl = null;
  if ('IntersectionObserver' in window && navLinks.length) {
    var linkById = {};
    navLinks.forEach(function (a) {
      var id = (a.getAttribute('href') || '').replace('#', '');
      if (id) linkById[id] = a;
    });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var link = linkById[entry.target.id];
        if (!link) return;
        clearNavActive();
        link.classList.add('is-active');
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    Object.keys(linkById).forEach(function (id) {
      var section = doc.getElementById(id);
      if (section) spy.observe(section);
    });
    var firstId = (navLinks[0].getAttribute('href') || '').replace('#', '');
    if (firstId) firstSpyEl = doc.getElementById(firstId);
  }

  // 이 페이지 자체를 가리키는 메뉴(href="./" — 회사 소개 · 솔루션 소개)는
  // 히어로~첫 스파이 섹션 위 구간에서 활성으로 둔다. (섹션 스파이가 아니라 페이지 기준)
  var selfLink = navAll.filter(function (a) {
    return (a.getAttribute('href') || '') === './' && !a.hasAttribute('data-nav');
  })[0] || null;
  if (selfLink && navLinks.length) {
    var syncSelfActive = function () {
      var vh = window.innerHeight || 0;
      var top = firstSpyEl ? firstSpyEl.getBoundingClientRect().top : Infinity;
      if (top <= vh * 0.55) return;   // 아래 섹션 구간은 IntersectionObserver가 표시
      clearNavActive();
      selfLink.classList.add('is-active');
    };
    window.addEventListener('scroll', syncSelfActive, { passive: true });
    syncSelfActive();
  }

  /* ---------- 4. 핵심 기능 탭 ---------- */
  var tabButtons = $$('.tab-btn');
  function activateTab(btn, focus) {
    tabButtons.forEach(function (b) {
      var selected = b === btn;
      b.classList.toggle('is-active', selected);
      b.setAttribute('aria-selected', selected ? 'true' : 'false');
      b.tabIndex = selected ? 0 : -1;
      var panel = doc.getElementById(b.getAttribute('aria-controls'));
      if (panel) panel.hidden = !selected;
    });
    if (focus) btn.focus();
  }
  tabButtons.forEach(function (btn, idx) {
    btn.addEventListener('click', function () { activateTab(btn); });
    btn.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight') next = tabButtons[(idx + 1) % tabButtons.length];
      else if (e.key === 'ArrowLeft') next = tabButtons[(idx - 1 + tabButtons.length) % tabButtons.length];
      else if (e.key === 'Home') next = tabButtons[0];
      else if (e.key === 'End') next = tabButtons[tabButtons.length - 1];
      if (next) { e.preventDefault(); activateTab(next, true); }
    });
  });

  /* ---------- 5. FAQ 아코디언 ---------- */
  var faqButtons = $$('.faq-btn');
  faqButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var willOpen = btn.getAttribute('aria-expanded') !== 'true';
      faqButtons.forEach(function (other) {
        var panel = doc.getElementById(other.getAttribute('aria-controls'));
        other.setAttribute('aria-expanded', 'false');
        if (panel) panel.hidden = true;
      });
      if (willOpen) {
        btn.setAttribute('aria-expanded', 'true');
        var panel = doc.getElementById(btn.getAttribute('aria-controls'));
        if (panel) panel.hidden = false;
      }
    });
  });

  /* ---------- 6. 도입 유형 간단 진단 ---------- */
  var landingData = (typeof window !== 'undefined' && window.LANDING_DATA) || {};
  var typeMapDefault = {
    'light-pdm': {
      title: '추천: 경량 AI-PDM 1주일 구축',
      desc: '공유폴더·엑셀로 관리하고 있다면, 표준 옵션 약 80%를 조립하는 방식으로 도면·BOM·ECN 결재·배포를 5영업일 안에 구축하는 길이 가장 빠릅니다. 1시간 진단에서 사고 위험과 예상 손실액부터 확인합니다.'
    },
    'addon': {
      title: '추천: 기존 PDM 무교체 AI 애드온',
      desc: '기존 PDM과 쌓인 이력을 그대로 살립니다. 읽기 전용(Read-Only) 색인으로 자연어 검색·표제란 자동 입력·유사 도면 매칭을 얹습니다. 기존 PDM 중단 0일, 3주 일정입니다.'
    },
    'cad-auto': {
      title: '추천: CAD Solution · 도면 자동화 연계',
      desc: 'AutoCAD·Inventor·SOLIDWORKS 연계와 벡터 PDF → 2D CAD 변환, 스캔 PDF → BOM·견적 초안이 먼저 필요한 경우입니다. 연계 범위는 환경 진단 후 확정합니다.'
    },
    'consulting': {
      title: '추천: 제조IT 표준화 · AI 전환 컨설팅',
      desc: '도면·BOM·ECN 표준 절차와 AI 전환 로드맵을 1주일 구축 방법론으로 정리합니다. 고객 시스템 환경 체크리스트로 범위를 정합니다.'
    }
  };
  var typeMap = typeMapDefault;
  if (landingData.diagnosis && landingData.diagnosis.length) {
    var builtTypeMap = {};
    landingData.diagnosis.forEach(function (d) {
      if (d && d.value) builtTypeMap[d.value] = { title: d.title || '', desc: d.desc || '' };
    });
    typeMap = builtTypeMap;
  }
  var diagnosisAppliedNote = landingData.diagnosisAppliedNote ||
    '관심 유형에 반영되었습니다. 언제든 다시 선택할 수 있습니다.';
  var typeButtons = $$('.type-btn');
  var typeResult = $('#typeResult');
  var interestSelect = $('#interest');

  typeButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var key = btn.getAttribute('data-type');
      var info = typeMap[key];
      if (!info || !typeResult) return;
      typeButtons.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      typeResult.innerHTML = '<strong>' + info.title + '</strong>' + info.desc +
        '<br><span class="type-applied">' + diagnosisAppliedNote + '</span>';
      typeResult.hidden = false;
      if (interestSelect) {
        interestSelect.value = key;
        interestSelect.classList.remove('is-invalid');
        var err = $('#err-interest');
        if (err) err.hidden = true;
      }
    });
  });

  /* ---------- 7. 문의 폼 검증 · 전송(Web3Forms) ---------- */
  var form = $('#contactForm');
  var contactDoneDialog = $('#contactDoneDialog');
  var contactDoneSummary = $('#contactDoneSummary');
  var formStatus = $('#formStatus');
  var submitConfig = (landingData && landingData.submitConfig) || null;

  function showFormStatus(tone, message) {
    if (!formStatus) return;
    formStatus.textContent = message;
    formStatus.className = 'form-status ' + (tone === 'ok' ? 'is-ok' : 'is-error');
    formStatus.hidden = false;
  }
  function hideFormStatus() {
    if (!formStatus) return;
    formStatus.hidden = true;
    formStatus.textContent = '';
    formStatus.className = 'form-status';
  }

  function setError(input, errorEl, message) {
    if (input) {
      input.classList.add('is-invalid');
      input.setAttribute('aria-invalid', 'true');
    }
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.hidden = false;
    }
  }
  function clearError(input, errorEl) {
    if (input) {
      input.classList.remove('is-invalid');
      input.removeAttribute('aria-invalid');
    }
    if (errorEl) errorEl.hidden = true;
  }
  function digits(v) { return (v || '').replace(/[^0-9]/g, ''); }
  function escapeHtml(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  if (form) {
    var submitBtn = form.querySelector('button[type="submit"]');
    var submitLabel = submitBtn ? submitBtn.textContent.trim() : '';
    var fields = {
      company: { el: $('#company'), err: $('#err-company') },
      name: { el: $('#name'), err: $('#err-name') },
      phone: { el: $('#phone'), err: $('#err-phone') },
      email: { el: $('#email'), err: $('#err-email') },
      interest: { el: $('#interest'), err: $('#err-interest') },
      consent: { el: $('#consent'), err: $('#err-consent') }
    };

    // 입력하면 해당 필드 오류 해제
    ['company', 'name', 'phone', 'email'].forEach(function (k) {
      var f = fields[k];
      if (!f.el) return;
      f.el.addEventListener('input', function () { clearError(f.el, f.err); });
    });
    if (fields.interest.el) {
      fields.interest.el.addEventListener('change', function () { clearError(fields.interest.el, fields.interest.err); });
    }
    if (fields.consent.el) {
      fields.consent.el.addEventListener('change', function () {
        clearError(fields.consent.el, fields.consent.err);
        var box = fields.consent.el.closest('.consent');
        if (box) box.classList.remove('is-invalid');
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var firstInvalid = null;
      function fail(key, message) {
        var f = fields[key];
        setError(f.el, f.err, message);
        if (key === 'consent' && f.el && f.el.closest('.consent')) f.el.closest('.consent').classList.add('is-invalid');
        if (!firstInvalid) firstInvalid = f.el;
      }

      var company = fields.company.el.value.trim();
      var name = fields.name.el.value.trim();
      var phoneRaw = fields.phone.el.value.trim();
      var phoneDigits = digits(phoneRaw);
      var email = fields.email.el.value.trim();
      var interest = fields.interest.el.value;
      var env = ($('#env') && $('#env').value.trim()) || '';
      var consent = fields.consent.el.checked;

      if (company.length < 1) fail('company', '회사명을 입력해 주세요.');
      else clearError(fields.company.el, fields.company.err);

      if (name.length < 1) fail('name', '담당자 성함을 입력해 주세요.');
      else clearError(fields.name.el, fields.name.err);

      if (phoneRaw.length < 1) fail('phone', '연락처를 입력해 주세요.');
      else if (!/^0[0-9]{8,10}$/.test(phoneDigits)) fail('phone', '연락처를 숫자로 정확히 입력해 주세요. (예: 010-0000-0000)');
      else clearError(fields.phone.el, fields.phone.err);

      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('email', '이메일 형식을 확인해 주세요.');
      else clearError(fields.email.el, fields.email.err);

      if (!interest) fail('interest', '관심 유형을 선택해 주세요.');
      else clearError(fields.interest.el, fields.interest.err);

      if (!consent) fail('consent', '개인정보 수집·이용 동의가 필요합니다.');
      else clearError(fields.consent.el, fields.consent.err);

      if (firstInvalid) {
        firstInvalid.focus({ preventScroll: false });
        return;
      }

      var typeLabel = fields.interest.el.options[fields.interest.el.selectedIndex].textContent;

      function openDone() {
        if (contactDoneSummary) {
          contactDoneSummary.innerHTML =
            '<strong>' + escapeHtml(company) + '</strong> · ' + escapeHtml(name) + ' (' + escapeHtml(phoneRaw) + ')' +
            (email ? ' · ' + escapeHtml(email) : '') + '<br>' +
            '관심 유형: ' + escapeHtml(typeLabel) +
            (env ? '<br>현재 환경: ' + escapeHtml(env) : '');
        }
        if (contactDoneDialog && typeof contactDoneDialog.showModal === 'function') {
          if (!contactDoneDialog.open) contactDoneDialog.showModal();
        } else if (contactDoneDialog) {
          contactDoneDialog.setAttribute('open', 'open');
        }
      }

      // Web3Forms 전송 설정이 없으면 프로토타입 동작(안내 모달만)
      if (!submitConfig || !submitConfig.access_key || typeof window.fetch !== 'function') {
        hideFormStatus();
        openDone();
        return;
      }

      // 중복 제출 방지 (전송 중에는 버튼 비활성화)
      if (form.dataset.submitting === '1') return;
      form.dataset.submitting = '1';
      hideFormStatus();
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = submitConfig.sending_label || '전송 중…';
      }

      // FormData(multipart/form-data)로 전송 — "단순 요청"이라 CORS 사전요청(preflight)이 없고,
      // Content-Type 헤더를 직접 지정하지 않는다(브라우저가 boundary 포함해 설정).
      var payload = new FormData();
      payload.append('access_key', submitConfig.access_key);
      payload.append('subject', (submitConfig.subject_prefix || '[상담 신청]') + (company ? ' — ' + company : ''));
      payload.append('from_name', submitConfig.from_name || '홈페이지');
      // 필드명은 영문으로 둔다 — multipart 헤더의 한글 필드명은 Web3Forms가 Latin-1로
      // 읽어 메일에서 글자가 깨진다(값은 UTF-8이라 정상).
      payload.append('company', company);
      payload.append('name', name);
      payload.append('phone', phoneRaw);
      payload.append('interest', typeLabel + ' (' + interest + ')');
      payload.append('message', env || '(없음)');
      payload.append('page', window.location.href);
      payload.append('botcheck', '');
      if (email) payload.append('email', email);

      window.fetch(submitConfig.endpoint || 'https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: payload
      }).then(function (res) {
        return res.json().catch(function () { return null; }).then(function (data) {
          return { ok: res.ok, data: data };
        });
      }).then(function (r) {
        var data = (r && r.data) || {};
        if (!data.success) throw new Error(data.message || '전송 실패');
        form.dataset.submitting = '';
        form.reset();
        typeButtons.forEach(function (b) { b.classList.remove('is-active'); });
        if (typeResult) typeResult.hidden = true;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = submitConfig.success_label || submitLabel;
        }
        showFormStatus('ok', submitConfig.success_message || '상담 신청이 정상 접수되었습니다. 영업일 기준 1일 이내에 회신드립니다.');
        openDone();
      }).catch(function (err) {
        form.dataset.submitting = '';
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = submitLabel;
        }
        var detail = (err && err.message && err.message !== '전송 실패') ? ' (' + err.message + ')' : '';
        showFormStatus('error', (submitConfig.error_message || '전송에 실패했습니다. 잠시 후 다시 시도해 주세요.') + detail);
      });
    });
  }

  /* ---------- 8. 법적 고지 모달 ---------- */
  var policyDialog = $('#policyDialog');
  var policyTitle = $('#policyTitle');
  var policyBody = $('#policyBody');
  var policyDefault = {
    privacy: {
      title: '개인정보처리방침',
      html: '<p>이 문서는 운영 반영 전 자리표시자입니다. 실제 개인정보처리방침 전문은 사업자 정보 확정 후 게시해 주세요.</p>' +
        '<h4>1. 수집하는 개인정보 항목</h4><p>회사명, 담당자 성명, 연락처, 이메일, 문의 내용</p>' +
        '<h4>2. 수집·이용 목적</h4><p>도입 상담 접수 및 회신, 제품·서비스 안내</p>' +
        '<h4>3. 보유 및 이용 기간</h4><p>상담 완료 후 1년 <span class="ph-inline">[운영 반영 전 확정]</span></p>' +
        '<h4>4. 동의를 거부할 권리</h4><p>동의를 거부할 수 있으며, 이 경우 상담 접수가 제한됩니다.</p>' +
        '<h4>5. 개인정보 보호책임자</h4><p>[개인정보 보호책임자 · 연락처]</p>'
    },
    terms: {
      title: '이용약관',
      html: '<p>이 문서는 운영 반영 전 자리표시자입니다. 실제 이용약관 전문은 운영 일정에 맞춰 게시해 주세요.</p>' +
        '<h4>1. 목적</h4><p>이 약관은 모두에이전트(이하 “회사”)가 제공하는 FlowPDM 홈페이지 및 관련 서비스의 이용 조건을 정합니다.</p>' +
        '<h4>2. 용어의 정의</h4><p>[운영 반영 전 작성]</p>' +
        '<h4>3. 서비스 제공 및 변경</h4><p>[운영 반영 전 작성]</p>' +
        '<h4>4. 책임의 한계</h4><p>[운영 반영 전 작성]</p>' +
        '<h4>5. 준거법 및 관할</h4><p>대한민국 법률을 적용합니다. [관할 법원 — 운영 반영 전 확정]</p>'
    },
    email: {
      title: '이메일무단수집거부',
      html: '<p>이 홈페이지에 게시된 이메일 주소가 전자우편 수집 프로그램이나 그 밖의 기술적 장치를 이용하여 무단으로 수집되는 것을 거부하며, 이를 위반 시 정보통신망법에 의해 처벌될 수 있습니다.</p>' +
        '<p>게시일: [게시일 — 운영 반영 전 확정]</p>'
    }
  };
  var policyContent = (landingData.policy && Object.keys(landingData.policy).length)
    ? landingData.policy
    : policyDefault;

  $$('[data-policy]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      var item = policyContent[link.getAttribute('data-policy')];
      if (!item || !policyDialog) return;
      if (policyTitle) policyTitle.textContent = item.title;
      if (policyBody) policyBody.innerHTML = item.html;
      if (typeof policyDialog.showModal === 'function') policyDialog.showModal();
      else policyDialog.setAttribute('open', 'open');
    });
  });

  /* ---------- 9. 모달 닫기 ---------- */
  $$('dialog.modal').forEach(function (dialog) {
    $$('[data-close-dialog]', dialog).forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (typeof dialog.close === 'function') dialog.close();
        else dialog.removeAttribute('open');
      });
    });
    dialog.addEventListener('click', function (e) {
      // 백드롭 클릭 시 닫기 (대화상자 내부 클릭 제외)
      if (e.target === dialog) {
        if (typeof dialog.close === 'function') dialog.close();
        else dialog.removeAttribute('open');
      }
    });
  });
})();
