document.addEventListener('DOMContentLoaded', () => {
  const STORAGE_KEY = 'certificates_saas_draft_v2';
  const TOKEN_KEY = 'certificates_saas_token';

  const ornamentOptions = [
    { id: 'arabesque-corners', label: 'زخرفة أرابيسك أركان' },
    { id: 'royal-filigree', label: 'إطار ملكي مزخرف' },
    { id: 'andalusian-lattice', label: 'شبكة أندلسية ناعمة' },
    { id: 'laurel-crest', label: 'تاج وأغصان أكاديمية' },
    { id: 'geometric-star', label: 'إطار هندسي مزدوج' },
    { id: 'none', label: 'بدون زخرفة إضافية' }
  ];

  const stagePresets = {
    primary: {
      institutionName: 'مدرسة النجاح الابتدائية',
      title: 'شهادة تفوق ونجاح',
      subtitle: 'المرحلة الابتدائية',
      bodyText: 'تتقدم إدارة المدرسة بأسمى عبارات التهنئة والتقدير بمناسبة نجاحكم وتفوقكم الدراسي، متمنين لكم دوام التألق والتميز.',
      primaryColor: '#0f766e',
      accentColor: '#f59e0b',
      template: 'primary-joy',
      ornament: 'laurel-crest',
      font: 'Cairo'
    },
    middle: {
      institutionName: 'متوسطة المستقبل',
      title: 'شهادة إتمام المرحلة المتوسطة',
      subtitle: 'المرحلة المتوسطة',
      bodyText: 'تشهد إدارة المتوسطة بأن التلميذ(ة) قد أتم متطلبات المرحلة المتوسطة بنجاح وتميز، متمنين له مسيرة علمية موفقة.',
      primaryColor: '#1d4ed8',
      accentColor: '#d97706',
      template: 'modern-geo',
      ornament: 'geometric-star',
      font: 'Tajawal'
    },
    high: {
      institutionName: 'ثانوية التميز التعليمية',
      title: 'شهادة تخرج المرحلة الثانوية',
      subtitle: 'المرحلة الثانوية',
      bodyText: 'تمنح هذه الشهادة تقديراً لإتمام المرحلة الثانوية واجتياز متطلباتها بنجاح، مع أطيب التمنيات بالتوفيق في المسار الجامعي.',
      primaryColor: '#1e3a8a',
      accentColor: '#d4af37',
      template: 'classic-gold',
      ornament: 'arabesque-corners',
      font: 'Amiri'
    },
    university: {
      institutionName: 'جامعة العلوم والتكنولوجيا',
      title: 'وثيقة تخرج جامعية',
      subtitle: 'التعليم العالي والبحث العلمي',
      bodyText: 'تشهد الكلية بأن الخريج(ة) قد استكمل جميع المتطلبات الأكاديمية المقررة لنيل درجة التخرج بتفوق وجدارة.',
      primaryColor: '#312e81',
      accentColor: '#ca8a04',
      template: 'academic-formal',
      ornament: 'royal-filigree',
      font: 'Reem Kufi'
    }
  };

  const defaultState = {
    stage: 'high',
    directorateName: 'مديرية التربية لولاية البويرة',
    institutionName: stagePresets.high.institutionName,
    universityNumber: 'UNIV-2026-001',
    academicYear: '2025 / 2026 م',
    certTitle: stagePresets.high.title,
    certSubtitle: stagePresets.high.subtitle,
    studentName: 'أحمد بن محمد المنصور',
    gradeText: 'التقدير: ممتاز — المعدل: 17.50 / 20',
    bodyText: stagePresets.high.bodyText,
    serialNumber: 'CERT-2026-001',
    directorTitle: 'مدير المؤسسة',
    directorName: 'أ. عبدالله السالم',
    issueDate: new Date().toISOString().slice(0, 10),
    template: stagePresets.high.template,
    ornament: stagePresets.high.ornament,
    font: stagePresets.high.font,
    primaryColor: stagePresets.high.primaryColor,
    accentColor: stagePresets.high.accentColor,
    zoom: 0.78,
    autoFit: true,
    logoDataUrl: '',
    sealDataUrl: '',
    sealLabel: 'الختم الرسمي',
    batchList: [
      { name: 'أحمد بن محمد المنصور', grade: 'ممتاز (17.50 / 20)', serial: 'CERT-2026-001' },
      { name: 'سارة بنت خالد العتيبي', grade: 'ممتاز (18.25 / 20)', serial: 'CERT-2026-002' },
      { name: 'يوسف بن عمر القحطاني', grade: 'جيد جداً (16.10 / 20)', serial: 'CERT-2026-003' }
    ],
    batchIndex: 0,
    printAllBatch: false
  };

  let state = loadDraft();
  let authToken = localStorage.getItem(TOKEN_KEY) || '';
  let currentUser = null;
  let currentSub = null;
  let authMode = 'login';

  const el = (id) => document.getElementById(id);

  function showToast(msg) {
    const t = el('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => t.classList.remove('show'), 3200);
  }

  function loadDraft() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      return { ...structuredClone(defaultState), ...JSON.parse(raw) };
    } catch {
      return structuredClone(defaultState);
    }
  }

  function saveDraft() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }

  async function api(path, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (authToken) headers.Authorization = `Bearer ${authToken}`;
    const res = await fetch(path, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  }

  // Free trial: no active subscription => watermarked output and small batches.
  let trialMaxBatch = 3;
  function isTrial() {
    return !(currentSub && currentSub.status === 'active');
  }

  function updateAuthAndSubUI() {
    const badge = el('subBadge');
    const authBtn = el('authOpenBtn');
    const logoutBtn = el('logoutBtn');
    const accountBox = el('accountStatusBox');

    if (currentUser) {
      authBtn.textContent = currentUser.organization_name || currentUser.full_name;
      logoutBtn.style.display = 'inline-block';
    } else {
      authBtn.textContent = 'تسجيل الدخول / حساب جديد';
      logoutBtn.style.display = 'none';
    }

    if (currentSub && currentSub.status === 'active') {
      badge.className = 'sub-badge active';
      badge.textContent = `اشتراك مفعل: ${currentSub.plan_name}`;
      if (accountBox) {
        accountBox.innerHTML = `<div style="color:#34d399;font-weight:700;">✓ الاشتراك ساري المفعول</div>
          <div style="font-size:11px;color:#94a3b8;">الباقة: ${escapeHtml(currentSub.plan_name)} — ينتهي في: ${escapeHtml(currentSub.expires_at)}</div>`;
      }
    } else {
      badge.className = 'sub-badge inactive';
      badge.textContent = 'بدون اشتراك مفعل';
      if (accountBox) {
        accountBox.innerHTML = `<div style="color:#fbbf24;font-weight:700;">⚠ لا يوجد اشتراك نشط حالياً</div>
          <div style="font-size:11px;color:#94a3b8;">اختر باقة وادفع عبر شارحيلي لتفعيل الحفظ السحابي والطباعة الجماعية.</div>`;
      }
    }
    if (typeof render === 'function' && el('singlePreviewWrap')) render();
  }

  async function refreshSessionAndBilling() {
    if (!authToken) {
      currentUser = null;
      currentSub = null;
      updateAuthAndSubUI();
      return;
    }
    const { status, data } = await api('/api/auth/me');
    if (status === 200 && data.ok) {
      currentUser = data.user;
      currentSub = data.subscription;
      updateAuthAndSubUI();
      await loadPlansAndHistory();
      await loadSavedCertificates();
    } else {
      authToken = '';
      localStorage.removeItem(TOKEN_KEY);
      currentUser = null;
      currentSub = null;
      updateAuthAndSubUI();
    }
  }

  async function loadPlansAndHistory() {
    const { data: plansData } = await api('/api/billing/plans');
    const plansWrap = el('plansList');
    if (plansWrap && plansData.ok) {
      plansWrap.innerHTML = '';
      plansData.plans.forEach((plan) => {
        const card = document.createElement('div');
        card.className = 'plan-card';
        card.innerHTML = `
          <div class="plan-header">
            <span>${escapeHtml(plan.name_ar)}</span>
            <span class="plan-price">${Number(plan.amount_dzd).toLocaleString()} د.ج</span>
          </div>
          <div class="plan-desc">${escapeHtml(plan.description_ar)} (${plan.duration_days} يوم)</div>
          <button type="button" class="btn btn-success" style="width:100%;" data-plan-id="${escapeHtml(plan.id)}">
            دفع واشتراك عبر شارحيلي (Chargily)
          </button>
        `;
        card.querySelector('button').addEventListener('click', () => startChargilyCheckout(plan.id));
        plansWrap.appendChild(card);
      });
    }

    if (authToken) {
      const { data: st } = await api('/api/billing/status');
      const payWrap = el('paymentsHistory');
      if (payWrap && st.ok) {
        if (!st.payments.length) {
          payWrap.innerHTML = '<div style="font-size:12px;color:#94a3b8;">لا توجد عمليات دفع بعد.</div>';
        } else {
          payWrap.innerHTML = st.payments
            .map((p) => `<div class="saved-item"><span>${escapeHtml(p.plan_name || p.plan_id)} (${p.amount_dzd} د.ج)</span><strong>${escapeHtml(p.status)}</strong></div>`)
            .join('');
        }
      }
    }
  }

  async function startChargilyCheckout(planId) {
    if (!authToken) {
      openAuthModal('login');
      showToast('سجّل الدخول أو أنشئ حساباً أولاً لإتمام الدفع.');
      return;
    }
    const { status, data } = await api('/api/billing/create-checkout', {
      method: 'POST',
      body: JSON.stringify({ plan_id: planId })
    });
    if (status !== 200 || !data.ok) {
      showToast(data.error || 'تعذر بدء عملية الدفع.');
      return;
    }
    if (data.simulated) {
      const confirmSim = confirm('أنت في وضع الاختبار المحلي (بدون مفتاح شارحيلي حقيقي). هل تريد محاكاة نجاح الدفع وتفعيل الاشتراك الآن؟');
      if (confirmSim) {
        const simRes = await api('/api/billing/simulate-confirm', {
          method: 'POST',
          body: JSON.stringify({ payment_id: data.payment_id })
        });
        if (simRes.status === 200 && simRes.data.ok) {
          currentSub = simRes.data.subscription;
          updateAuthAndSubUI();
          await loadPlansAndHistory();
          showToast('تم تفعيل الاشتراك بنجاح (محاكاة اختبار).');
        }
      }
      return;
    }
    if (data.checkout_url) {
      window.location.href = data.checkout_url;
    }
  }

  async function loadSavedCertificates() {
    const wrap = el('savedCertsList');
    if (!wrap) return;
    if (!authToken) {
      wrap.innerHTML = '<div style="font-size:12px;color:#94a3b8;">سجّل الدخول لعرض الشهادات المحفوظة سحابياً.</div>';
      return;
    }
    const { status, data } = await api('/api/certificates');
    if (status === 200 && data.ok) {
      if (!data.certificates.length) {
        wrap.innerHTML = '<div style="font-size:12px;color:#94a3b8;">لا توجد شهادات محفوظة بعد.</div>';
        return;
      }
      wrap.innerHTML = data.certificates
        .map(
          (c) => `<div class="saved-item">
            <div><strong>${escapeHtml(c.student_name)}</strong><div style="font-size:11px;color:#94a3b8;">${escapeHtml(c.serial_number)}</div></div>
            <button type="button" class="btn btn-outline" data-del-cert="${c.id}">حذف</button>
          </div>`
        )
        .join('');
      wrap.querySelectorAll('[data-del-cert]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          await api(`/api/certificates/${btn.dataset.delCert}`, { method: 'DELETE' });
          await loadSavedCertificates();
          showToast('تم حذف السجل.');
        });
      });
    }
  }

  function openAuthModal(mode = 'login') {
    authMode = mode;
    el('authModalTitle').textContent = mode === 'login' ? 'تسجيل الدخول إلى المنصة' : 'إنشاء حساب مؤسسة جديدة';
    el('registerFields').style.display = mode === 'register' ? 'block' : 'none';
    el('authSwitchBtn').textContent = mode === 'login' ? 'ليس لديك حساب؟ أنشئ حساباً' : 'لديك حساب بالفعل؟ سجّل الدخول';
    el('authModal').classList.add('open');
  }

  function closeAuthModal() {
    el('authModal').classList.remove('open');
  }

  function updateStageFieldVisibility() {
    const isUniversity = state.stage === 'university';
    const isSchoolStage = ['primary', 'middle', 'high'].includes(state.stage);
    el('universityNumberGroup')?.classList.toggle('hidden-field', !isUniversity);
    el('directorateNameGroup')?.classList.toggle('hidden-field', !isSchoolStage);
  }

  function renderOrnamentGallery() {
    const grid = el('ornamentGrid');
    if (!grid) return;
    grid.innerHTML = '';
    ornamentOptions.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ornament-card ${state.ornament === opt.id ? 'active' : ''}`;
      btn.innerHTML = `<div class="ornament-thumb">${getOrnamentMiniSvg(opt.id, state.primaryColor, state.accentColor)}</div><div>${escapeHtml(opt.label)}</div>`;
      btn.addEventListener('click', () => {
        state.ornament = opt.id;
        renderOrnamentGallery();
        render();
      });
      grid.appendChild(btn);
    });
  }

  function getOrnamentMiniSvg(ornamentId, primary, accent) {
    if (ornamentId === 'arabesque-corners') {
      return `<svg width="64" height="32" viewBox="0 0 64 32"><path d="M4 28 L4 8 Q4 4 8 4 L28 4" fill="none" stroke="${primary}" stroke-width="2.5"/><circle cx="14" cy="14" r="6" fill="none" stroke="${accent}" stroke-width="2"/><path d="M58 28 L58 8 Q58 4 54 4 L36 4" fill="none" stroke="${primary}" stroke-width="2.5"/></svg>`;
    }
    if (ornamentId === 'royal-filigree') {
      return `<svg width="64" height="32" viewBox="0 0 64 32"><rect x="6" y="5" width="52" height="22" rx="4" fill="none" stroke="${primary}" stroke-width="2"/><rect x="10" y="9" width="44" height="14" rx="2" fill="none" stroke="${accent}" stroke-width="1.5" stroke-dasharray="3 2"/></svg>`;
    }
    if (ornamentId === 'andalusian-lattice') {
      return `<svg width="64" height="32" viewBox="0 0 64 32"><circle cx="16" cy="16" r="8" fill="none" stroke="${accent}" stroke-width="1.8"/><circle cx="32" cy="16" r="8" fill="none" stroke="${primary}" stroke-width="1.8"/><circle cx="48" cy="16" r="8" fill="none" stroke="${accent}" stroke-width="1.8"/></svg>`;
    }
    if (ornamentId === 'laurel-crest') {
      return `<svg width="64" height="32" viewBox="0 0 64 32"><path d="M16 24 Q10 16 20 8" fill="none" stroke="${accent}" stroke-width="2.2"/><path d="M48 24 Q54 16 44 8" fill="none" stroke="${accent}" stroke-width="2.2"/><polygon points="32,7 35,14 42,14 36,18 38,25 32,21 26,25 28,18 22,14 29,14" fill="${primary}"/></svg>`;
    }
    if (ornamentId === 'geometric-star') {
      return `<svg width="64" height="32" viewBox="0 0 64 32"><polygon points="32,4 38,16 32,28 26,16" fill="none" stroke="${accent}" stroke-width="2"/><line x1="8" y1="16" x2="56" y2="16" stroke="${primary}" stroke-width="1.5"/></svg>`;
    }
    return `<span style="color:#64748b;font-size:10px;">بسيط</span>`;
  }

  function buildOrnamentOverlay() {
    if (state.ornament === 'none') return '';
    const cornersHtml = ['arabesque-corners', 'royal-filigree', 'laurel-crest'].includes(state.ornament)
      ? `
        <svg class="cert-corner-svg top-right" viewBox="0 0 80 80"><path d="M8 72 L8 18 Q8 8 18 8 L72 8" fill="none" stroke="${state.primaryColor}" stroke-width="3"/><path d="M16 64 L16 24 Q16 16 24 16 L64 16" fill="none" stroke="${state.accentColor}" stroke-width="2"/><circle cx="24" cy="24" r="7" fill="none" stroke="${state.accentColor}" stroke-width="2"/><circle cx="24" cy="24" r="2.5" fill="${state.primaryColor}"/></svg>
        <svg class="cert-corner-svg top-left" viewBox="0 0 80 80"><path d="M8 72 L8 18 Q8 8 18 8 L72 8" fill="none" stroke="${state.primaryColor}" stroke-width="3"/><path d="M16 64 L16 24 Q16 16 24 16 L64 16" fill="none" stroke="${state.accentColor}" stroke-width="2"/><circle cx="24" cy="24" r="7" fill="none" stroke="${state.accentColor}" stroke-width="2"/><circle cx="24" cy="24" r="2.5" fill="${state.primaryColor}"/></svg>
        <svg class="cert-corner-svg bottom-right" viewBox="0 0 80 80"><path d="M8 72 L8 18 Q8 8 18 8 L72 8" fill="none" stroke="${state.primaryColor}" stroke-width="3"/><path d="M16 64 L16 24 Q16 16 24 16 L64 16" fill="none" stroke="${state.accentColor}" stroke-width="2"/><circle cx="24" cy="24" r="7" fill="none" stroke="${state.accentColor}" stroke-width="2"/><circle cx="24" cy="24" r="2.5" fill="${state.primaryColor}"/></svg>
        <svg class="cert-corner-svg bottom-left" viewBox="0 0 80 80"><path d="M8 72 L8 18 Q8 8 18 8 L72 8" fill="none" stroke="${state.primaryColor}" stroke-width="3"/><path d="M16 64 L16 24 Q16 16 24 16 L64 16" fill="none" stroke="${state.accentColor}" stroke-width="2"/><circle cx="24" cy="24" r="7" fill="none" stroke="${state.accentColor}" stroke-width="2"/><circle cx="24" cy="24" r="2.5" fill="${state.primaryColor}"/></svg>
      `
      : '';
    return `<div class="cert-ornament-layer">${cornersHtml}</div>`;
  }

  function applyStagePreset(stageKey) {
    const preset = stagePresets[stageKey];
    if (!preset) return;
    state.stage = stageKey;
    state.institutionName = preset.institutionName;
    state.certTitle = preset.title;
    state.certSubtitle = preset.subtitle;
    state.bodyText = preset.bodyText;
    state.template = preset.template;
    state.ornament = preset.ornament;
    state.font = preset.font;
    state.primaryColor = preset.primaryColor;
    state.accentColor = preset.accentColor;
    syncInputsFromState();
    renderOrnamentGallery();
    render();
  }

  function syncInputsFromState() {
    document.querySelectorAll('.stage-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.stage === state.stage);
    });
    el('directorateName').value = state.directorateName;
    el('institutionName').value = state.institutionName;
    el('universityNumber').value = state.universityNumber;
    el('academicYear').value = state.academicYear;
    el('certTitle').value = state.certTitle;
    el('certSubtitle').value = state.certSubtitle;
    el('studentName').value = state.studentName;
    el('gradeText').value = state.gradeText;
    el('bodyText').value = state.bodyText;
    el('serialNumber').value = state.serialNumber;
    el('directorTitle').value = state.directorTitle;
    el('directorName').value = state.directorName;
    el('issueDate').value = state.issueDate;
    el('templateSelect').value = state.template;
    el('fontSelect').value = state.font;
    el('primaryColor').value = state.primaryColor;
    el('accentColor').value = state.accentColor;
    el('sealLabel').value = state.sealLabel;
    el('batchTextarea').value = state.batchList.map((i) => `${i.name} | ${i.grade} | ${i.serial}`).join('\n');
    updateStageFieldVisibility();
  }

  function calculateAutoFitZoom() {
    const stageEl = el('previewStage');
    const availableWidth = Math.max(260, stageEl.clientWidth - 48);
    return Number(Math.min(1, Math.max(0.35, availableWidth / 1122.5)).toFixed(2));
  }

  function buildCertificateElement(recordOverride = null) {
    const sheet = document.createElement('div');
    sheet.className = 'certificate-sheet';
    sheet.dataset.template = state.template;
    sheet.dataset.ornament = state.ornament;
    sheet.style.setProperty('--cert-primary', state.primaryColor);
    sheet.style.setProperty('--cert-accent', state.accentColor);
    sheet.style.setProperty('--cert-font', `'${state.font}', sans-serif`);

    const student = recordOverride ? recordOverride.name : state.studentName;
    const grade = recordOverride ? recordOverride.grade : state.gradeText;
    const serial = recordOverride ? recordOverride.serial : state.serialNumber;

    const isSchoolStage = ['primary', 'middle', 'high'].includes(state.stage);
    const isUniversityStage = state.stage === 'university';

    const officialBannerHtml = isSchoolStage
      ? `<div class="cert-official-banner"><div class="cert-republic">الجمهورية الجزائرية الديمقراطية الشعبية</div><div class="cert-ministry">وزارة التربية الوطنية</div></div>`
      : isUniversityStage
      ? `<div class="cert-official-banner"><div class="cert-republic">الجمهورية الجزائرية الديمقراطية الشعبية</div><div class="cert-ministry">وزارة التعليم العالي والبحث العلمي</div></div>`
      : '';

    const rightHeaderHtml = isSchoolStage
      ? `<div class="cert-top-right"><div class="cert-directorate">${escapeHtml(state.directorateName)}</div><div class="cert-institution">${escapeHtml(state.institutionName)}</div></div>`
      : isUniversityStage
      ? `<div class="cert-top-right"><div class="cert-institution">${escapeHtml(state.institutionName)}</div><div class="cert-university-number">الرقم: <strong>${escapeHtml(state.universityNumber)}</strong></div></div>`
      : `<div class="cert-top-right"><div class="cert-institution">${escapeHtml(state.institutionName)}</div></div>`;

    const centerLogoHtml = state.logoDataUrl ? `<img src="${state.logoDataUrl}" alt="شعار المؤسسة" class="cert-logo-img">` : '';
    const sealHtml = state.sealDataUrl ? `<img src="${state.sealDataUrl}" alt="الختم" class="cert-seal-img">` : `<div class="cert-seal-circle">${escapeHtml(state.sealLabel)}</div>`;
    const dividerOrnamentHtml = state.ornament !== 'none'
      ? `<div class="cert-divider-ornament"><span class="cert-divider-line"></span><span style="color:${state.accentColor};font-size:15px;">✦</span><span class="cert-divider-line"></span></div>`
      : '';

    sheet.innerHTML = `
      ${buildOrnamentOverlay()}
      <div class="cert-frame">
        <div>
          ${officialBannerHtml}
          <div class="cert-top">
            ${rightHeaderHtml}
            <div class="cert-top-center">${centerLogoHtml}</div>
            <div class="cert-meta">
              <div>العام الدراسي: <strong>${escapeHtml(state.academicYear)}</strong></div>
              <div>الرقم التسلسلي: <strong>${escapeHtml(serial)}</strong></div>
            </div>
          </div>
        </div>
        <div class="cert-center">
          <h1 class="cert-title">${escapeHtml(state.certTitle)}</h1>
          <p class="cert-subtitle">${escapeHtml(state.certSubtitle)}</p>
          ${dividerOrnamentHtml}
          <div class="cert-student">${escapeHtml(student || 'اسم التلميذ(ة) / الطالب(ة)')}</div>
          <p class="cert-body">${escapeHtml(state.bodyText)}</p>
          <div class="cert-grade">${escapeHtml(grade)}</div>
        </div>
        <div class="cert-footer">
          <div class="cert-sig"><div>${escapeHtml(state.directorTitle)}</div><div class="cert-sig-line">${escapeHtml(state.directorName)}</div></div>
          ${sealHtml}
          <div class="cert-sig"><div>تاريخ الإصدار</div><div class="cert-sig-line">${escapeHtml(state.issueDate)}</div></div>
        </div>
      </div>
    `;
    if (isTrial()) {
      const wm = document.createElement('div');
      wm.className = 'cert-watermark';
      wm.setAttribute('aria-hidden', 'true');
      wm.textContent = 'نسخة تجريبية';
      sheet.appendChild(wm);
    }
    return sheet;
  }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function parseBatchText(text) {
    return text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line, idx) => {
        const parts = line.split(/[|,;	]+/).map((p) => p.trim());
        return {
          name: parts[0] || `تلميذ ${idx + 1}`,
          grade: parts[1] || 'ناجح',
          serial: parts[2] || `CERT-${String(idx + 1).padStart(3, '0')}`
        };
      });
  }

  function render() {
    if (state.autoFit) state.zoom = calculateAutoFitZoom();
    el('zoomLabel').textContent = `${Math.round(state.zoom * 100)}%`;

    const activeRecord = state.batchList.length > 0 ? state.batchList[Math.min(state.batchIndex, state.batchList.length - 1)] : null;
    const previewWrap = el('singlePreviewWrap');
    previewWrap.innerHTML = '';
    const mainSheet = buildCertificateElement(activeRecord || { name: state.studentName, grade: state.gradeText, serial: state.serialNumber });
    mainSheet.style.transform = `scale(${state.zoom})`;
    previewWrap.appendChild(mainSheet);

    el('batchCounter').textContent = state.batchList.length ? `${state.batchIndex + 1} / ${state.batchList.length}` : '0 / 0';

    const batchContainer = el('batchPrintContainer');
    batchContainer.innerHTML = '';
    if (state.printAllBatch && state.batchList.length > 0) {
      batchContainer.classList.add('active');
      previewWrap.classList.add('batch-mode-hidden');
      state.batchList.forEach((rec) => batchContainer.appendChild(buildCertificateElement(rec)));
    } else {
      batchContainer.classList.remove('active');
      previewWrap.classList.remove('batch-mode-hidden');
    }
    saveDraft();
  }

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      el(`tab-${btn.dataset.tab}`).classList.add('active');
    });
  });

  document.querySelectorAll('.stage-btn').forEach((btn) => {
    btn.addEventListener('click', () => applyStagePreset(btn.dataset.stage));
  });

  const bindInput = (id, key, syncStudent = false) => {
    el(id).addEventListener('input', (e) => {
      state[key] = e.target.value;
      if (syncStudent && state.batchList[state.batchIndex]) state.batchList[state.batchIndex].name = e.target.value;
      render();
    });
  };

  bindInput('directorateName', 'directorateName');
  bindInput('institutionName', 'institutionName');
  bindInput('universityNumber', 'universityNumber');
  bindInput('academicYear', 'academicYear');
  bindInput('certTitle', 'certTitle');
  bindInput('certSubtitle', 'certSubtitle');
  bindInput('studentName', 'studentName', true);
  bindInput('gradeText', 'gradeText');
  bindInput('bodyText', 'bodyText');
  bindInput('serialNumber', 'serialNumber');
  bindInput('directorTitle', 'directorTitle');
  bindInput('directorName', 'directorName');
  bindInput('issueDate', 'issueDate');
  bindInput('sealLabel', 'sealLabel');

  el('templateSelect').addEventListener('change', (e) => { state.template = e.target.value; render(); });
  el('fontSelect').addEventListener('change', (e) => { state.font = e.target.value; render(); });
  el('primaryColor').addEventListener('input', (e) => { state.primaryColor = e.target.value; renderOrnamentGallery(); render(); });
  el('accentColor').addEventListener('input', (e) => { state.accentColor = e.target.value; renderOrnamentGallery(); render(); });

  const readFileAsDataUrl = (inputEl, stateKey) => {
    inputEl.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => { state[stateKey] = reader.result; render(); };
      reader.readAsDataURL(file);
    });
  };

  readFileAsDataUrl(el('logoUpload'), 'logoDataUrl');
  readFileAsDataUrl(el('sealUpload'), 'sealDataUrl');

  el('clearLogoBtn').addEventListener('click', () => { state.logoDataUrl = ''; el('logoUpload').value = ''; render(); });
  el('clearSealBtn').addEventListener('click', () => { state.sealDataUrl = ''; el('sealUpload').value = ''; render(); });

  el('applyBatchBtn').addEventListener('click', () => {
    const parsed = parseBatchText(el('batchTextarea').value);
    if (parsed.length > 0) {
      state.batchList = parsed;
      state.batchIndex = 0;
      state.studentName = parsed[0].name;
      state.gradeText = parsed[0].grade;
      state.serialNumber = parsed[0].serial;
      syncInputsFromState();
    }
    render();
  });

  el('prevStudentBtn').addEventListener('click', () => {
    if (!state.batchList.length) return;
    state.batchIndex = (state.batchIndex - 1 + state.batchList.length) % state.batchList.length;
    const rec = state.batchList[state.batchIndex];
    state.studentName = rec.name; state.gradeText = rec.grade; state.serialNumber = rec.serial;
    syncInputsFromState(); render();
  });

  el('nextStudentBtn').addEventListener('click', () => {
    if (!state.batchList.length) return;
    state.batchIndex = (state.batchIndex + 1) % state.batchList.length;
    const rec = state.batchList[state.batchIndex];
    state.studentName = rec.name; state.gradeText = rec.grade; state.serialNumber = rec.serial;
    syncInputsFromState(); render();
  });

  el('zoomInBtn').addEventListener('click', () => { state.autoFit = false; state.zoom = Math.min(1.5, Number((state.zoom + 0.1).toFixed(2))); render(); });
  el('zoomOutBtn').addEventListener('click', () => { state.autoFit = false; state.zoom = Math.max(0.35, Number((state.zoom - 0.1).toFixed(2))); render(); });
  el('fitZoomBtn').addEventListener('click', () => { state.autoFit = true; state.zoom = calculateAutoFitZoom(); render(); });
  window.addEventListener('resize', () => { if (state.autoFit) render(); });

  el('saveCloudBtn').addEventListener('click', async () => {
    if (!authToken) {
      openAuthModal('login');
      showToast('سجّل الدخول أولاً لحفظ الشهادة في حسابك.');
      return;
    }
    const rec = state.batchList[state.batchIndex] || { name: state.studentName, grade: state.gradeText, serial: state.serialNumber };
    const { status, data } = await api('/api/certificates', {
      method: 'POST',
      body: JSON.stringify({
        stage: state.stage,
        student_name: rec.name,
        serial_number: rec.serial,
        grade_text: rec.grade,
        payload: state
      })
    });
    if (status === 402) {
      showToast(data.error);
      document.querySelector('[data-tab="billing"]')?.click();
      return;
    }
    if (status === 201 && data.ok) {
      showToast('تم حفظ الشهادة بنجاح في السحابة.');
      await loadSavedCertificates();
    } else {
      showToast(data.error || 'تعذر الحفظ.');
    }
  });

  el('printSingleBtn').addEventListener('click', () => {
    state.printAllBatch = false;
    render();
    setTimeout(() => window.print(), 100);
  });

  el('printBatchBtn').addEventListener('click', async () => {
    if (!authToken && isTrial() && state.batchList.length > trialMaxBatch) {
      showToast(`النسخة التجريبية تسمح بطباعة ${trialMaxBatch} شهادات كحد أقصى. أنشئ حساباً واشترك للطباعة الجماعية الكاملة.`);
      openAuthModal('register');
      return;
    }
    if (authToken) {
      const { status, data } = await api('/api/certificates/batch-authorize', {
        method: 'POST',
        body: JSON.stringify({ count: state.batchList.length })
      });
      if (status === 402 || status === 403) {
        showToast(data.error);
        document.querySelector('[data-tab="billing"]')?.click();
        return;
      }
    }
    state.printAllBatch = true;
    render();
    setTimeout(() => {
      window.print();
      state.printAllBatch = false;
      render();
    }, 150);
  });

  el('authOpenBtn').addEventListener('click', () => openAuthModal('login'));
  el('authCloseBtn').addEventListener('click', closeAuthModal);
  el('authSwitchBtn').addEventListener('click', () => openAuthModal(authMode === 'login' ? 'register' : 'login'));

  el('logoutBtn').addEventListener('click', () => {
    authToken = '';
    currentUser = null;
    currentSub = null;
    localStorage.removeItem(TOKEN_KEY);
    updateAuthAndSubUI();
    loadSavedCertificates();
    showToast('تم تسجيل الخروج.');
  });

  el('authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
    const body = {
      email: el('authEmail').value.trim(),
      password: el('authPassword').value
    };
    if (authMode === 'register') {
      body.full_name = el('authFullName').value.trim();
      body.organization_name = el('authOrgName').value.trim();
    }
    const { status, data } = await api(endpoint, { method: 'POST', body: JSON.stringify(body) });
    if ((status === 200 || status === 201) && data.ok) {
      authToken = data.token;
      localStorage.setItem(TOKEN_KEY, authToken);
      currentUser = data.user;
      currentSub = data.subscription;
      closeAuthModal();
      updateAuthAndSubUI();
      await loadPlansAndHistory();
      await loadSavedCertificates();
      showToast('تم الدخول بنجاح.');
    } else {
      showToast(data.error || 'فشل المصادقة.');
    }
  });

  const urlParams = new URLSearchParams(window.location.search);
  const payStatus = urlParams.get('payment_status');
  if (payStatus === 'success') {
    showToast('تمت عملية الدفع! جارٍ تحديث حالة الاشتراك...');
    window.history.replaceState({}, '', '/');
  } else if (payStatus === 'failed') {
    showToast('لم تكتمل عملية الدفع عبر شارحيلي.');
    window.history.replaceState({}, '', '/');
  }

  syncInputsFromState();
  renderOrnamentGallery();
  render();
  loadPlansAndHistory();
  api('/api/config').then(({ data }) => {
    if (data && data.ok && data.trial) trialMaxBatch = Number(data.trial.max_batch) || trialMaxBatch;
  }).catch(() => {});
  refreshSessionAndBilling();
});
