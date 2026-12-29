/* standards/templates/web_page_types_v1/app.js
 * 공통 인터랙션 (v2.0)
 *  기존: 모바일 메뉴, 현재 메뉴 표시, 존(#1/#2/#3) 보기 토글, 필터, FAQ, 폼 검증
 *  추가: Type 7 견적 선택 · Type 8 칸반 이동/승인/반려 · Type 9 캘린더/슬롯 예약
 *        Type 10 지도·리스트 연동/뷰 전환 · Type 11 채팅 데모/티켓 상태
 *        Type 12 월간·연간 요금 토글 · Type 13 로그인 탭/권한 매트릭스
 *        Type 14 갤러리 필터/라이트박스/내보내기
 */
document.addEventListener('DOMContentLoaded', () => {
  /* ── 공통: 토스트 ── */
  let toastEl = null;
  const toast = (message) => {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    toastEl.classList.add('show');
    window.clearTimeout(toastEl._timer);
    toastEl._timer = window.setTimeout(() => toastEl.classList.remove('show'), 2400);
  };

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

  // 4) 카드 필터 탭 (Type 4 목록 · index 카테고리 공용)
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

  /* ── Type 7: 견적·비교견적 빌더 (S05) ── */
  const picks = document.querySelectorAll('[data-pick]');
  if (picks.length) {
    const selectText = document.querySelector('[data-select-text]');
    const selectSub = document.querySelector('[data-select-sub]');
    const contractBtn = document.querySelector('[data-contract-btn]');
    let picked = null;

    const applyPick = () => {
      document.querySelectorAll('.cmp-table [data-vendor]').forEach((cell) => {
        cell.classList.toggle('col-picked', picked !== null && cell.getAttribute('data-vendor') === picked);
      });
      picks.forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-pick') === picked)));
      const btn = picked ? document.querySelector(`[data-pick="${picked}"]`) : null;
      if (selectText) {
        selectText.textContent = btn
          ? `선택한 견적: ${btn.dataset.name} · ${btn.dataset.price} · 납기 ${btn.dataset.due}`
          : '선택한 견적: 없음';
      }
      if (selectSub) {
        selectSub.textContent = btn
          ? '표에서 강조된 업체가 계약 대상입니다. 계약 진행을 누르면 다음 단계로 이동합니다.'
          : '표의 「선택」 버튼을 누르면 여기에 선택 결과가 표시됩니다.';
      }
      if (contractBtn) contractBtn.disabled = !picked;
    };

    picks.forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-pick');
        picked = picked === id ? null : id;
        applyPick();
        if (picked) toast(`${b.dataset.name} 견적을 선택했습니다.`);
      });
    });

    if (contractBtn) {
      contractBtn.addEventListener('click', () => {
        if (!picked) return;
        const btn = document.querySelector(`[data-pick="${picked}"]`);
        toast(`${btn ? btn.dataset.name : '선택한 업체'} 견적으로 계약 단계로 이동합니다. (데모)`);
      });
    }
    applyPick();
  }

  /* ── Type 8: 칸반·상태 파이프라인·결재 (S06) ── */
  const kanban = document.querySelector('[data-kanban]');
  if (kanban) {
    const cols = [...kanban.querySelectorAll('[data-stage]')];
    const colByStage = Object.fromEntries(cols.map((c) => [c.getAttribute('data-stage'), c]));
    const order = ['received', 'progress', 'approval', 'done'];
    const bodyOf = (col) => col.querySelector('[data-cards]');

    const refresh = () => {
      cols.forEach((col) => {
        const body = bodyOf(col);
        const n = body.querySelectorAll('.kb-card').length;
        const counter = col.querySelector('[data-count]');
        if (counter) counter.textContent = String(n);
        let empty = body.querySelector('.kb-empty');
        if (n === 0 && !empty) {
          empty = document.createElement('div');
          empty.className = 'kb-empty';
          empty.textContent = '카드가 없습니다';
          body.appendChild(empty);
        } else if (n > 0 && empty) {
          empty.remove();
        }
      });
    };

    const placeCard = (card, stage) => {
      const body = bodyOf(colByStage[stage]);
      body.insertBefore(card, body.querySelector('.kb-card') || null);
    };

    const mkBtn = (label, action, cls) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `btn btn-sm ${cls}`;
      b.dataset.action = action;
      b.textContent = label;
      return b;
    };
    const getActions = (card) => {
      let actions = card.querySelector('.kb-actions');
      if (!actions) {
        actions = document.createElement('div');
        actions.className = 'kb-actions';
        card.appendChild(actions);
      }
      return actions;
    };
    const setCardStage = (card, stage) => {
      if (stage === 'approval') {
        const actions = getActions(card);
        if (!card.querySelector('input[data-reason]')) {
          const input = document.createElement('input');
          input.className = 'kb-reason';
          input.type = 'text';
          input.setAttribute('data-reason', '');
          input.placeholder = '반려 사유 (선택 입력)';
          input.setAttribute('aria-label', '반려 사유');
          actions.before(input);
        }
        actions.replaceChildren(mkBtn('승인', 'approve', 'btn-primary'), mkBtn('반려', 'reject', 'btn-ghost'));
      } else if (stage === 'progress') {
        card.querySelector('input[data-reason]')?.remove();
        getActions(card).replaceChildren(mkBtn('승인 요청 →', 'next', 'btn-ghost'));
      } else if (stage === 'received') {
        card.querySelector('input[data-reason]')?.remove();
        getActions(card).replaceChildren(mkBtn('진행으로 →', 'next', 'btn-ghost'));
      } else if (stage === 'done') {
        card.querySelector('.kb-actions')?.remove();
        card.querySelector('input[data-reason]')?.remove();
      }
    };

    kanban.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const card = btn.closest('.kb-card');
      if (!card) return;
      const action = btn.getAttribute('data-action');
      const stage = card.closest('[data-stage]').getAttribute('data-stage');
      const title = card.dataset.title || `#${card.dataset.id || ''}`;
      const status = card.querySelector('[data-card-status]');

      if (action === 'next') {
        const idx = order.indexOf(stage);
        if (idx < 0 || idx >= order.length - 1) return;
        const next = order[idx + 1];
        placeCard(card, next);
        setCardStage(card, next);
        if (status) {
          const label = { progress: ['진행 중', 'info'], approval: ['승인 대기', 'mid'], done: ['완료', 'done'] }[next];
          if (label) {
            status.textContent = label[0];
            status.className = `tag ${label[1]}`;
          }
        }
        refresh();
        toast(`「${title}」 카드를 '${colByStage[next].dataset.label}' 단계로 옮겼습니다.`);
      } else if (action === 'approve') {
        card.querySelector('[data-reject-note]')?.remove();
        placeCard(card, 'done');
        setCardStage(card, 'done');
        if (status) {
          status.textContent = '승인 완료';
          status.className = 'tag done';
        }
        refresh();
        toast(`「${title}」 승인 완료 — '완료' 단계로 이동했습니다.`);
      } else if (action === 'reject') {
        const input = card.querySelector('input[data-reason]');
        const reason = (input && input.value.trim()) || '보완 필요';
        card.querySelector('[data-reject-note]')?.remove();
        const note = document.createElement('p');
        note.className = 'kb-reject';
        note.setAttribute('data-reject-note', '');
        note.textContent = `반려 사유: ${reason}`;
        card.appendChild(note);
        placeCard(card, 'progress');
        setCardStage(card, 'progress');
        if (status) {
          status.textContent = '반려 · 보완';
          status.className = 'tag mid';
        }
        refresh();
        toast(`「${title}」 반려 — '진행' 단계로 되돌렸습니다.`);
      }
    });
    refresh();
  }

  /* ── Type 9: 캘린더·예약 스케줄러 (S07) ── */
  const calGrid = document.querySelector('[data-cal-grid]');
  if (calGrid) {
    const slotBox = document.querySelector('[data-slots]');
    const slotTitle = document.querySelector('[data-slot-title]');
    const bookBtn = document.querySelector('[data-book-btn]');
    const bookMsg = document.querySelector('[data-book-msg]');
    const bookSummary = document.querySelector('[data-book-summary]');
    const resource = document.querySelector('[data-resource]');
    const DOW = ['일', '월', '화', '수', '목', '금', '토'];
    const ALL_SLOTS = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
    let selectedDate = calGrid.querySelector('.cal-day.selected')?.dataset.date || '';
    let selectedSlot = null;

    const fullSlotsFor = (date) => {
      const day = Number(date.slice(-2));
      if (day === 29) return ['10:00', '14:00'];
      if (day % 4 === 0) return ['15:00'];
      if (day % 7 === 0) return ['09:00', '16:00'];
      return [];
    };
    const fmtDate = (date) => {
      const [y, m, d] = date.split('-').map(Number);
      const dt = new Date(y, m - 1, d);
      return `${m}월 ${d}일 (${DOW[dt.getDay()]})`;
    };
    const updateSummary = () => {
      if (bookSummary) {
        bookSummary.textContent = selectedSlot
          ? `선택: ${fmtDate(selectedDate)} ${selectedSlot} · ${resource ? resource.value : ''}`
          : '날짜와 시간을 선택해 주세요.';
      }
      if (bookBtn) bookBtn.disabled = !selectedSlot;
    };
    const renderSlots = () => {
      if (!selectedDate || !slotBox) return;
      if (slotTitle) slotTitle.textContent = fmtDate(selectedDate);
      selectedSlot = null;
      slotBox.innerHTML = '';
      const full = fullSlotsFor(selectedDate);
      ALL_SLOTS.forEach((t) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'slot';
        b.textContent = full.includes(t) ? `${t} 마감` : t;
        if (full.includes(t)) {
          b.disabled = true;
          b.title = '예약 마감';
        }
        b.addEventListener('click', () => {
          if (b.disabled) return;
          slotBox.querySelectorAll('.slot').forEach((s) => s.classList.remove('active'));
          b.classList.add('active');
          selectedSlot = t;
          if (bookMsg) bookMsg.classList.remove('show');
          updateSummary();
        });
        slotBox.appendChild(b);
      });
      if (bookMsg) bookMsg.classList.remove('show');
      updateSummary();
    };

    calGrid.addEventListener('click', (e) => {
      const cell = e.target.closest('button.cal-day');
      if (!cell || cell.disabled) return;
      calGrid.querySelectorAll('.cal-day').forEach((c) => c.classList.remove('selected'));
      cell.classList.add('selected');
      selectedDate = cell.dataset.date;
      renderSlots();
    });

    if (resource) resource.addEventListener('change', updateSummary);

    if (bookBtn) {
      bookBtn.addEventListener('click', () => {
        if (!selectedSlot) return;
        if (bookMsg) {
          bookMsg.textContent = `${fmtDate(selectedDate)} ${selectedSlot} · ${resource ? resource.value : ''} 예약이 확정되었습니다. (데모)`;
          bookMsg.classList.add('show');
        }
        const active = slotBox?.querySelector('.slot.active');
        if (active) {
          active.classList.remove('active');
          active.disabled = true;
          active.textContent = `${selectedSlot} 예약됨`;
        }
        toast('예약이 확정되었습니다. (데모)');
        selectedSlot = null;
        updateSummary();
      });
    }
    renderSlots();
  }

  /* ── Type 10: 지도·위치 리스트 전환 (S08) ── */
  const mapShell = document.querySelector('[data-map-shell]');
  if (mapShell) {
    const places = [...mapShell.querySelectorAll('[data-place]')];
    const markers = [...mapShell.querySelectorAll('[data-marker]')];
    const popup = mapShell.querySelector('[data-map-popup]');
    const popupName = popup?.querySelector('[data-popup-name]');
    const popupAddr = popup?.querySelector('[data-popup-addr]');
    const popupMeta = popup?.querySelector('[data-popup-meta]');
    const search = document.querySelector('[data-place-search]');
    const typeChips = document.querySelectorAll('[data-place-type]');
    const viewBtns = document.querySelectorAll('[data-view-btn]');
    let activeType = 'all';
    let activeId = places.find((p) => p.classList.contains('active'))?.dataset.place || places[0]?.dataset.place || null;

    const select = (id) => {
      activeId = id;
      places.forEach((p) => p.classList.toggle('active', p.dataset.place === id));
      markers.forEach((m) => m.classList.toggle('active', m.dataset.marker === id));
      const p = places.find((el) => el.dataset.place === id);
      if (p && popup) {
        if (popupName) popupName.textContent = p.dataset.name || '';
        if (popupAddr) popupAddr.textContent = p.dataset.addr || '';
        if (popupMeta) popupMeta.textContent = p.dataset.meta || '';
        popup.classList.add('show');
      }
    };

    const applyFilter = () => {
      const q = (search?.value || '').trim().toLowerCase();
      let visible = 0;
      places.forEach((p) => {
        const matchType = activeType === 'all' || p.dataset.type === activeType;
        const hay = `${p.dataset.name || ''} ${p.dataset.addr || ''} ${p.dataset.keywords || ''}`.toLowerCase();
        const matchQ = !q || hay.includes(q);
        const show = matchType && matchQ;
        p.classList.toggle('hidden', !show);
        if (show) visible += 1;
        const m = markers.find((mk) => mk.dataset.marker === p.dataset.place);
        if (m) m.classList.toggle('hidden', !show);
      });
      const countEl = document.querySelector('[data-place-count]');
      if (countEl) countEl.textContent = `${visible}곳 표시`;
      if (visible === 0) {
        if (popup) popup.classList.remove('show');
        return;
      }
      const activeEl = places.find((p) => p.dataset.place === activeId);
      if (!activeEl || activeEl.classList.contains('hidden')) {
        const first = places.find((p) => !p.classList.contains('hidden'));
        if (first) select(first.dataset.place);
      }
    };

    places.forEach((p) => p.addEventListener('click', () => select(p.dataset.place)));
    markers.forEach((m) => m.addEventListener('click', () => {
      select(m.dataset.marker);
    }));

    popup?.querySelector('[data-popup-close]')?.addEventListener('click', () => popup.classList.remove('show'));

    if (search) search.addEventListener('input', applyFilter);
    typeChips.forEach((chip) => chip.addEventListener('click', () => {
      typeChips.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      activeType = chip.dataset.placeType;
      applyFilter();
    }));
    viewBtns.forEach((b) => b.addEventListener('click', () => {
      viewBtns.forEach((x) => x.classList.toggle('active', x === b));
      mapShell.classList.remove('view-list', 'view-map');
      if (b.dataset.viewBtn === 'list') mapShell.classList.add('view-list');
      if (b.dataset.viewBtn === 'map') mapShell.classList.add('view-map');
      if (b.dataset.viewBtn === 'map') mapShell.querySelector('[data-map-popup]')?.classList.add('show');
    }));

    if (activeId) select(activeId);
    applyFilter();
  }

  /* ── Type 11: 채팅·AI 챗봇(RAG)·티켓 (S10+S11) ── */
  const chatApp = document.querySelector('[data-chat-app]');
  if (chatApp) {
    const chatThread = chatApp.querySelector('[data-chat-thread]');
    const chatForm = chatApp.querySelector('[data-chat-form]');
    const chatInput = chatApp.querySelector('[data-chat-input]');
    const chatName = chatApp.querySelector('[data-chat-name]');
    const quickChips = chatApp.querySelectorAll('[data-quick]');
    const statusChips = chatApp.querySelectorAll('[data-ticket-status]');
    const ticketBadge = chatApp.querySelector('[data-ticket-badge]');
    const convs = chatApp.querySelectorAll('[data-conv]');

    const scrollDown = () => {
      if (chatThread) chatThread.scrollTop = chatThread.scrollHeight;
    };

    const addMsg = (role, text, withSources) => {
      if (!chatThread) return;
      const wrap = document.createElement('div');
      wrap.className = `msg ${role}`;
      const avatar = document.createElement('span');
      avatar.className = 'avatar';
      avatar.textContent = role === 'user' ? '나' : 'AI';
      const bubble = document.createElement('div');
      bubble.className = 'bubble';
      const p = document.createElement('p');
      p.textContent = text;
      bubble.appendChild(p);
      if (withSources) {
        const src = document.createElement('div');
        src.className = 'src-card';
        const strong = document.createElement('strong');
        strong.textContent = '근거 문서 · 설비 유지관리 매뉴얼 v2.1 (p.12)';
        const snip = document.createElement('p');
        snip.className = 'src-snippet';
        snip.textContent = '정기점검 주기: 콤프레셔 오일은 500시간 또는 3개월 중 먼저 도래하는 시점에 교체한다.';
        src.append(strong, snip);
        bubble.appendChild(src);
      }
      wrap.append(avatar, bubble);
      chatThread.appendChild(wrap);
      scrollDown();
    };

    const reply = (question) => {
      window.setTimeout(() => {
        addMsg(
          'ai',
          `「${question}」에 대한 데모 답변입니다. 등록된 매뉴얼 근거를 바탕으로 답변을 구성했습니다. 실제 운영 시 RAG 검색 결과가 이 자리에 표시됩니다.`,
          true
        );
      }, 450);
    };

    if (chatForm) {
      chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = chatInput.value.trim();
        if (!text) return;
        addMsg('user', text);
        chatInput.value = '';
        reply(text);
      });
    }

    quickChips.forEach((b) => b.addEventListener('click', () => {
      if (!chatInput) return;
      chatInput.value = b.textContent.trim();
      chatInput.focus();
    }));

    statusChips.forEach((chip) => chip.addEventListener('click', () => {
      statusChips.forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      if (ticketBadge) {
        ticketBadge.textContent = chip.textContent.trim();
        ticketBadge.className = `tag ${chip.dataset.tone || 'info'}`;
      }
      toast(`티켓 상태를 '${chip.textContent.trim()}'(으)로 변경했습니다. (데모)`);
    }));

    convs.forEach((c) => c.addEventListener('click', () => {
      convs.forEach((x) => x.classList.remove('active'));
      c.classList.add('active');
      if (chatName) chatName.textContent = c.dataset.conv;
      toast(`'${c.dataset.conv}' 대화방으로 전환했습니다. (데모)`);
    }));

    scrollDown();
  }

  /* ── Type 12: 결제·구독·정산·요금표 (S12) ── */
  const billingSwitch = document.querySelector('[data-billing-switch]');
  if (billingSwitch) {
    const priceEls = document.querySelectorAll('[data-price]');
    const periodLabels = document.querySelectorAll('[data-period-label]');
    const note = document.querySelector('[data-billing-note]');
    const optBtns = document.querySelectorAll('[data-billing-opt]');
    let annual = false;

    const applyBilling = () => {
      billingSwitch.setAttribute('aria-checked', String(annual));
      priceEls.forEach((el) => {
        el.textContent = annual ? el.dataset.annual : el.dataset.monthly;
      });
      periodLabels.forEach((el) => {
        el.textContent = annual ? '/월 · 연 결제' : '/월 · 월 결제';
      });
      optBtns.forEach((b) => b.classList.toggle('active', b.dataset.billingOpt === (annual ? 'annual' : 'monthly')));
      if (note) {
        note.textContent = annual
          ? '연 결제 시 2개월분(약 17%)이 절약됩니다. 카드 금액은 월 환산 데모 금액입니다.'
          : '월 결제는 언제든 해지할 수 있습니다. 금액은 데모입니다.';
      }
    };

    billingSwitch.addEventListener('click', () => {
      annual = !annual;
      applyBilling();
      toast(annual ? '연간 결제로 전환했습니다.' : '월간 결제로 전환했습니다.');
    });
    optBtns.forEach((b) => b.addEventListener('click', () => {
      annual = b.dataset.billingOpt === 'annual';
      applyBilling();
    }));
    applyBilling();
  }

  document.querySelectorAll('[data-receipt]').forEach((b) => {
    b.addEventListener('click', () => toast('영수증 PDF 생성을 시뮬레이션합니다. (데모)'));
  });

  /* ── Type 13: 회원·권한(RBAC)·로그인 (S13) ── */
  const authTabs = document.querySelectorAll('[data-auth-tab]');
  if (authTabs.length) {
    authTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const key = tab.dataset.authTab;
        authTabs.forEach((t) => {
          const on = t === tab;
          t.classList.toggle('active', on);
          t.setAttribute('aria-selected', String(on));
        });
        document.querySelectorAll('[data-auth-panel]').forEach((p) => {
          p.classList.toggle('active', p.dataset.authPanel === key);
        });
      });
    });
  }

  const loginForm = document.querySelector('[data-login-form]');
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!loginForm.checkValidity()) {
        loginForm.reportValidity();
        return;
      }
      toast('로그인 데모 — 실제 운영 시 인증 API와 연결합니다.');
    });
  }

  const signupForm = document.querySelector('[data-signup-form]');
  if (signupForm) {
    const signupMsg = document.querySelector('[data-signup-msg]');
    signupForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!signupForm.checkValidity()) {
        signupForm.reportValidity();
        return;
      }
      if (signupMsg) {
        signupMsg.textContent = '가입 신청이 접수되었습니다. 관리자 승인 후 로그인할 수 있습니다. (데모)';
        signupMsg.classList.add('show');
      }
      signupForm.reset();
    });
  }

  document.querySelectorAll('[data-social-login]').forEach((b) => {
    b.addEventListener('click', () => toast(`${b.dataset.socialLogin} 간편 로그인은 데모입니다.`));
  });

  const rbacTable = document.querySelector('[data-rbac-table]');
  if (rbacTable) {
    rbacTable.addEventListener('click', (e) => {
      const btn = e.target.closest('.perm');
      if (!btn) return;
      const on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(on));
      btn.textContent = on ? '✓' : '–';
      btn.setAttribute('aria-label', `${btn.dataset.role} · ${btn.dataset.menu} 권한 ${on ? '허용' : '차단'}`);
    });

    const roleChips = document.querySelectorAll('[data-role-filter]');
    roleChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const role = chip.dataset.roleFilter;
        roleChips.forEach((c) => c.classList.toggle('active', c === chip));
        rbacTable.querySelectorAll('[data-col]').forEach((cell) => {
          cell.classList.toggle('hidden', role !== 'all' && cell.dataset.col !== role);
        });
      });
    });
  }

  /* ── Type 14: 증빙 갤러리·리포트·프로필/리뷰 (S14+S15) ── */
  const gallery = document.querySelector('[data-gallery]');
  if (gallery) {
    const shots = [...gallery.querySelectorAll('[data-shot]')];
    const shotChips = document.querySelectorAll('[data-shot-filter]');
    const lightbox = document.querySelector('[data-lightbox]');

    shotChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        shotChips.forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        const key = chip.dataset.shotFilter;
        shots.forEach((s) => s.classList.toggle('hidden', key !== 'all' && s.dataset.shot !== key));
      });
    });

    shots.forEach((s) => {
      s.addEventListener('click', () => {
        if (!lightbox) return;
        const title = lightbox.querySelector('[data-lb-title]');
        const meta = lightbox.querySelector('[data-lb-meta]');
        const art = lightbox.querySelector('.shot-img');
        if (title) title.textContent = s.dataset.title || '';
        if (meta) meta.textContent = s.dataset.meta || '';
        if (art) art.className = `shot-img ${s.dataset.tone || 'v1'}`;
        lightbox.classList.add('show');
      });
    });

    if (lightbox) {
      lightbox.addEventListener('click', (e) => {
        if (e.target === lightbox || e.target.closest('[data-lb-close]')) {
          lightbox.classList.remove('show');
        }
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') lightbox.classList.remove('show');
      });
    }
  }

  document.querySelectorAll('[data-export]').forEach((b) => {
    b.addEventListener('click', () => toast(`${b.dataset.export} 내보내기를 시뮬레이션합니다. (데모)`));
  });
});
