(() => {
  'use strict';

  const SHEET_ID = '1XG-K-VQhDrZjrELcUT98fPYCCtWLZXk5bUo-_YY8Pfo';
  const SHEET_TABS = [
    { gid: '1883165282', group: 'pattani', province: 'ปัตตานี' },
    { gid: '245435277', group: 'yala', province: 'ยะลา' },
    { gid: '2058133565', group: 'narathiwat', province: 'นราธิวาส' },
    { gid: '1266448468', group: 'songkhla4', province: 'สงขลา' }
  ];
  const CACHE_KEY = 'orporpor_jct_dataset_v1';
  const PAGE_SIZE = 60;

  const PROVINCE_LABELS = {
    pattani: 'จังหวัดปัตตานี',
    yala: 'จังหวัดยะลา',
    narathiwat: 'จังหวัดนราธิวาส',
    songkhla4: '4 อำเภอของจังหวัดสงขลา'
  };

  const state = {
    villages: [],
    filtered: [],
    renderedCount: 0,
    group: null,
    amphoe: '',
    tambon: '',
    query: '',
    sortByName: false,
    updatedAt: '',
    sourceLabel: 'ข้อมูลออฟไลน์ในแอป',
    deferredPrompt: null
  };

  const els = {
    installGate: document.getElementById('installGate'),
    btnInstallApp: document.getElementById('btnInstallApp'),
    btnSkipInstall: document.getElementById('btnSkipInstall'),
    installGuideBox: document.getElementById('installGuideBox'),
    btnHeaderInstall: document.getElementById('btnHeaderInstall'),
    btnModalInstall: document.getElementById('btnModalInstall'),
    aboutInstallSection: document.getElementById('aboutInstallSection'),

    homeView: document.getElementById('homeView'),
    searchView: document.getElementById('searchView'),
    btnBackHome: document.getElementById('btnBackHome'),
    activeProvinceTitle: document.getElementById('activeProvinceTitle'),
    provinceTiles: Array.from(document.querySelectorAll('.province-tile')),

    searchInput: document.getElementById('searchInput'),
    btnClearSearch: document.getElementById('btnClearSearch'),
    amphoeSelect: document.getElementById('amphoeSelect'),
    tambonSelect: document.getElementById('tambonSelect'),
    resultsToolbar: document.getElementById('resultsToolbar'),
    resultsSummary: document.getElementById('resultsSummary'),
    appFooter: document.getElementById('appFooter'),
    btnResetFilters: document.getElementById('btnResetFilters'),
    btnSortToggle: document.getElementById('btnSortToggle'),
    sortLabel: document.getElementById('sortLabel'),
    villageList: document.getElementById('villageList'),
    emptyState: document.getElementById('emptyState'),
    btnEmptyReset: document.getElementById('btnEmptyReset'),
    loadMoreWrap: document.getElementById('loadMoreWrap'),
    btnLoadMore: document.getElementById('btnLoadMore'),

    btnAbout: document.getElementById('btnAbout'),
    aboutModal: document.getElementById('aboutModal'),
    btnCloseAbout: document.getElementById('btnCloseAbout'),
    aboutStatsGrid: document.getElementById('aboutStatsGrid'),
    syncStatusText: document.getElementById('syncStatusText'),
    btnSyncSheet: document.getElementById('btnSyncSheet'),
    dataStatusMeta: document.getElementById('dataStatusMeta'),
    toast: document.getElementById('toast')
  };

  let toastTimer = null;

  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 2400);
  }

  function isStandalone() {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true
    );
  }

  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  }

  function initInstallFlow() {
    if (isStandalone()) {
      els.installGate.hidden = true;
      els.btnHeaderInstall.hidden = true;
      els.aboutInstallSection.hidden = true;
      return;
    }

    // แสดงหน้าติดตั้งทุกครั้งเมื่อเปิดในเบราว์เซอร์ (กดข้ามได้ และจะแสดงอีกในรอบถัดไป)
    els.installGate.hidden = false;
    els.btnHeaderInstall.hidden = false;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredPrompt = e;
    });

    window.addEventListener('appinstalled', () => {
      state.deferredPrompt = null;
      els.installGate.hidden = true;
      els.btnHeaderInstall.hidden = true;
      els.aboutInstallSection.hidden = true;
      showToast('ติดตั้งแอป อพป.จชต. เรียบร้อยแล้ว');
    });

    const triggerInstall = async (fromGate = false) => {
      if (state.deferredPrompt) {
        state.deferredPrompt.prompt();
        const choice = await state.deferredPrompt.userChoice;
        state.deferredPrompt = null;
        if (choice.outcome === 'accepted') {
          els.installGate.hidden = true;
          els.aboutModal.hidden = true;
        }
        return;
      }

      let guideHtml = '';
      if (isIOS()) {
        guideHtml =
          '<strong>วิธีติดตั้งบน iPhone / iPad (Safari):</strong><br>' +
          '1. แตะปุ่ม <strong>แชร์ (Share)</strong> ที่แถบเมนูของ Safari<br>' +
          '2. เลื่อนลงแล้วเลือก <strong>เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)</strong>';
      } else {
        guideHtml =
          '<strong>วิธีติดตั้งบนสมาร์ทโฟน / เบราว์เซอร์:</strong><br>' +
          '1. แตะปุ่มเมนู <strong>⋮</strong> ที่มุมขวาบนของเบราว์เซอร์<br>' +
          '2. เลือก <strong>ติดตั้งแอป</strong> หรือ <strong>เพิ่มไปยังหน้าจอหลัก</strong>';
      }

      if (fromGate) {
        els.installGuideBox.innerHTML = guideHtml;
        els.installGuideBox.hidden = false;
      } else {
        els.aboutModal.hidden = true;
        els.installGate.hidden = false;
        els.installGuideBox.innerHTML = guideHtml;
        els.installGuideBox.hidden = false;
      }
    };

    els.btnInstallApp.addEventListener('click', () => triggerInstall(true));
    els.btnHeaderInstall.addEventListener('click', () => {
      if (state.deferredPrompt) {
        triggerInstall(false);
      } else {
        els.installGate.hidden = false;
        triggerInstall(true);
      }
    });
    els.btnModalInstall.addEventListener('click', () => triggerInstall(false));

    els.btnSkipInstall.addEventListener('click', () => {
      els.installGate.hidden = true;
      els.installGuideBox.hidden = true;
    });
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeSearchText(str) {
    return (str || '').trim().replace(/\s+/g, ' ').toLowerCase();
  }

  function stripBaanPrefix(str) {
    return str.startsWith('บ้าน') ? str.slice(4).trim() : str;
  }

  function formatFullVillageTitle(item) {
    if (item.v.startsWith('บ้าน') || item.v.startsWith('ชุมชน')) {
      return item.v;
    }
    return 'บ้าน' + item.v;
  }

  function formatFullAddress(item) {
    return `${formatFullVillageTitle(item)} หมู่ที่ ${item.m} ต.${item.t} อ.${item.a} จ.${item.p}`;
  }

  function highlightText(text, query) {
    const safeText = escapeHtml(text);
    const cleanQ = query.trim();
    if (!cleanQ) return safeText;

    const terms = [cleanQ, stripBaanPrefix(cleanQ)].filter((t) => t.length > 0);
    const uniqueTerms = Array.from(new Set(terms)).sort((a, b) => b.length - a.length);
    const escaped = uniqueTerms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (!escaped.length) return safeText;

    const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
    return safeText.replace(regex, '<mark class="hl">$1</mark>');
  }

  function updateProvinceCounts() {
    const counts = { all: state.villages.length, pattani: 0, yala: 0, narathiwat: 0, songkhla4: 0 };
    for (const item of state.villages) {
      if (counts[item.g] !== undefined) counts[item.g]++;
    }

    if (els.aboutStatsGrid) {
      const tiles = [
        { label: 'ทั้งหมด', val: counts.all },
        { label: 'ปัตตานี', val: counts.pattani },
        { label: 'ยะลา', val: counts.yala },
        { label: 'นราธิวาส', val: counts.narathiwat },
        { label: '4 อำเภอของจังหวัดสงขลา', val: counts.songkhla4 }
      ];
      els.aboutStatsGrid.innerHTML = tiles
        .map(
          (t) =>
            `<div class="stat-tile"><div class="stat-tile-label">${t.label}</div><div class="stat-tile-val">${t.val.toLocaleString('th-TH')} หมู่บ้าน</div></div>`
        )
        .join('');
    }
  }

  function populateAmphoeOptions() {
    if (!state.group) return;
    const map = new Map();
    for (const item of state.villages) {
      if (item.g !== state.group) continue;
      map.set(item.a, (map.get(item.a) || 0) + 1);
    }

    const sorted = Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0], 'th'));
    const prev = state.amphoe;
    els.amphoeSelect.innerHTML =
      '<option value="">ทุกอำเภอ</option>' +
      sorted
        .map(([name, cnt]) => `<option value="${escapeHtml(name)}">${escapeHtml(name)} (${cnt})</option>`)
        .join('');

    if (prev && map.has(prev)) {
      els.amphoeSelect.value = prev;
    } else {
      state.amphoe = '';
      els.amphoeSelect.value = '';
    }
  }

  function populateTambonOptions() {
    if (!state.group) return;
    const map = new Map();
    for (const item of state.villages) {
      if (item.g !== state.group) continue;
      if (state.amphoe && item.a !== state.amphoe) continue;
      map.set(item.t, (map.get(item.t) || 0) + 1);
    }

    const sorted = Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0], 'th'));
    const prev = state.tambon;
    els.tambonSelect.innerHTML =
      '<option value="">ทุกตำบล</option>' +
      sorted
        .map(([name, cnt]) => `<option value="${escapeHtml(name)}">${escapeHtml(name)} (${cnt})</option>`)
        .join('');

    if (prev && map.has(prev)) {
      els.tambonSelect.value = prev;
    } else {
      state.tambon = '';
      els.tambonSelect.value = '';
    }
  }

  function showHomeView() {
    state.group = null;
    state.amphoe = '';
    state.tambon = '';
    state.query = '';
    els.searchInput.value = '';
    els.btnClearSearch.hidden = true;
    els.homeView.hidden = false;
    els.searchView.hidden = true;
    els.appFooter.hidden = true;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function selectProvince(group) {
    state.group = group;
    state.amphoe = '';
    state.tambon = '';
    state.query = '';
    els.searchInput.value = '';
    els.btnClearSearch.hidden = true;

    els.activeProvinceTitle.textContent = PROVINCE_LABELS[group] || '';

    els.homeView.hidden = true;
    els.searchView.hidden = false;
    els.appFooter.hidden = false;

    populateAmphoeOptions();
    populateTambonOptions();
    applyFilters();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function applyFilters() {
    if (!state.group) return;

    const rawQ = normalizeSearchText(state.query);
    const strippedQ = stripBaanPrefix(rawQ);
    const mooNumMatch = rawQ.match(/^หมู่(?:ที่)?\s*(\d+)$/);
    const mooQuery = mooNumMatch ? mooNumMatch[1] : null;

    const hasSubFilters = state.amphoe !== '' || state.tambon !== '' || rawQ !== '';

    let result = state.villages.filter((item) => {
      if (item.g !== state.group) return false;
      if (state.amphoe && item.a !== state.amphoe) return false;
      if (state.tambon && item.t !== state.tambon) return false;

      if (rawQ) {
        if (mooQuery) {
          return item.m === mooQuery;
        }
        const vLower = item.v.toLowerCase();
        const vStripped = stripBaanPrefix(vLower);
        const tLower = item.t.toLowerCase();
        const aLower = item.a.toLowerCase();
        const pLower = item.p.toLowerCase();
        const mooStr = `หมู่ที่ ${item.m}`;

        const matchDirect =
          vLower.includes(rawQ) ||
          vStripped.includes(strippedQ) ||
          tLower.includes(rawQ) ||
          aLower.includes(rawQ) ||
          pLower.includes(rawQ) ||
          item.m === rawQ ||
          mooStr.includes(rawQ);

        if (!matchDirect) return false;
      }
      return true;
    });

    if (state.sortByName) {
      result = [...result].sort((x, y) => {
        const cmp = stripBaanPrefix(x.v).localeCompare(stripBaanPrefix(y.v), 'th');
        if (cmp !== 0) return cmp;
        return Number(x.m) - Number(y.m);
      });
    }

    state.filtered = result;
    state.renderedCount = 0;

    els.btnResetFilters.hidden = !hasSubFilters;
    els.resultsSummary.innerHTML = `พบ <strong>${result.length.toLocaleString('th-TH')}</strong> หมู่บ้าน`;

    els.villageList.innerHTML = '';
    if (result.length === 0) {
      els.emptyState.hidden = false;
      els.loadMoreWrap.hidden = true;
    } else {
      els.emptyState.hidden = true;
      renderNextChunk();
    }
  }

  function createVillageCard(item) {
    const card = document.createElement('article');
    card.className = 'village-card';

    const fullAddr = formatFullAddress(item);
    const mapQuery = encodeURIComponent(fullAddr);
    const mapUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;

    card.innerHTML = `
      <div class="village-main">
        <div class="village-head">
          <h2 class="village-name">${highlightText(item.v, state.query)}</h2>
          <span class="moo-badge">หมู่ที่ ${escapeHtml(item.m)}</span>
        </div>
        <div class="village-meta">
          <span>ต.${highlightText(item.t, state.query)}</span>
          <span class="meta-sep">•</span>
          <span>อ.${highlightText(item.a, state.query)}</span>
          <span class="meta-sep">•</span>
          <span class="province-tag">จ.${escapeHtml(item.p)}</span>
        </div>
      </div>
      <div class="village-actions">
        <button type="button" class="action-chip btn-copy" aria-label="คัดลอกข้อมูล">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
          </svg>
          <span>คัดลอก</span>
        </button>
        <a href="${mapUrl}" target="_blank" rel="noopener noreferrer" class="action-chip" aria-label="เปิดใน Google Maps">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
            <circle cx="12" cy="10" r="3"/>
          </svg>
          <span>แผนที่</span>
        </a>
      </div>
    `;

    const copyBtn = card.querySelector('.btn-copy');
    copyBtn.addEventListener('click', async () => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(fullAddr);
        } else {
          const ta = document.createElement('textarea');
          ta.value = fullAddr;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        showToast('คัดลอกข้อมูลหมู่บ้านแล้ว');
      } catch {
        showToast('ไม่สามารถคัดลอกอัตโนมัติได้');
      }
    });

    return card;
  }

  function renderNextChunk() {
    const end = Math.min(state.renderedCount + PAGE_SIZE, state.filtered.length);
    const frag = document.createDocumentFragment();

    for (let i = state.renderedCount; i < end; i++) {
      frag.appendChild(createVillageCard(state.filtered[i]));
    }

    els.villageList.appendChild(frag);
    state.renderedCount = end;

    const remaining = state.filtered.length - state.renderedCount;
    if (remaining > 0) {
      els.loadMoreWrap.hidden = false;
      els.btnLoadMore.textContent = `โหลดเพิ่มเติม (อีก ${remaining.toLocaleString('th-TH')} หมู่บ้าน)`;
    } else {
      els.loadMoreWrap.hidden = true;
    }
  }

  function parseCsv(text) {
    const rows = [];
    let row = [];
    let cur = '';
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"' && text[i + 1] === '"') {
          cur += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          cur += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          row.push(cur);
          cur = '';
        } else if (ch === '\r' || ch === '\n') {
          if (ch === '\r' && text[i + 1] === '\n') i++;
          row.push(cur);
          if (row.some((cell) => cell.trim() !== '')) rows.push(row);
          row = [];
          cur = '';
        } else {
          cur += ch;
        }
      }
    }
    if (cur !== '' || row.length > 0) {
      row.push(cur);
      if (row.some((cell) => cell.trim() !== '')) rows.push(row);
    }
    return rows;
  }

  async function syncFromGoogleSheets() {
    els.btnSyncSheet.disabled = true;
    els.btnSyncSheet.textContent = 'กำลังอัปเดต...';

    try {
      const fetched = [];
      for (const tab of SHEET_TABS) {
        const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${tab.gid}`;
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) throw new Error('ไม่สามารถเข้าถึงชีตได้');
        const csvText = await res.text();
        if (csvText.trim().startsWith('<')) throw new Error('ชีตไม่ได้เปิดเป็นสาธารณะ');

        const rows = parseCsv(csvText);
        for (let r = 1; r < rows.length; r++) {
          const cols = rows[r];
          const v = (cols[0] || '').replace(/\s+/g, ' ').trim();
          const m = (cols[1] || '').replace(/\s+/g, ' ').trim();
          const t = (cols[2] || '').replace(/\s+/g, ' ').trim();
          const a = (cols[3] || '').replace(/\s+/g, ' ').trim();
          if (!v && !t && !a) continue;
          fetched.push({
            id: fetched.length + 1,
            g: tab.group,
            p: tab.province,
            a,
            t,
            m,
            v
          });
        }
      }

      if (fetched.length === 0) throw new Error('ไม่พบข้อมูลในชีต');

      const now = new Date().toLocaleDateString('th-TH');
      const payload = { updatedAt: now, villages: fetched };
      localStorage.setItem(CACHE_KEY, JSON.stringify(payload));

      state.villages = fetched;
      state.updatedAt = now;
      state.sourceLabel = `อัปเดตจาก Google Sheets (${now})`;
      updateStatusMeta();
      updateProvinceCounts();
      populateAmphoeOptions();
      populateTambonOptions();
      applyFilters();
      showToast(`อัปเดตข้อมูลล่าสุด ${fetched.length.toLocaleString('th-TH')} หมู่บ้านแล้ว`);
    } catch {
      showToast('ใช้ฐานข้อมูลออฟไลน์ในแอป (ชีตยังไม่ได้เปิดแชร์สาธารณะ)');
    } finally {
      els.btnSyncSheet.disabled = false;
      els.btnSyncSheet.textContent = 'อัปเดตข้อมูล';
    }
  }

  function updateStatusMeta() {
    const total = state.villages.length.toLocaleString('th-TH');
    els.syncStatusText.textContent = `${state.sourceLabel} • ${total} หมู่บ้าน`;
    els.dataStatusMeta.textContent = `ฐานข้อมูลหมู่บ้าน อพป.จชต. (${total} หมู่บ้าน)`;
  }

  async function loadData() {
    try {
      const cachedRaw = localStorage.getItem(CACHE_KEY);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        if (Array.isArray(cached.villages) && cached.villages.length > 0) {
          state.villages = cached.villages;
          state.updatedAt = cached.updatedAt || '';
          state.sourceLabel = `ข้อมูลแคชจาก Google Sheets (${state.updatedAt})`;
          updateStatusMeta();
          updateProvinceCounts();
          populateAmphoeOptions();
          populateTambonOptions();
          applyFilters();
          return;
        }
      }
    } catch {
      // ignore invalid cache
    }

    try {
      const res = await fetch('./data/villages.json');
      const data = await res.json();
      state.villages = data.villages || [];
      state.updatedAt = data.updatedAt || '';
      state.sourceLabel = `ข้อมูลฐานในแอป (${state.updatedAt})`;
      updateStatusMeta();
      updateProvinceCounts();
      populateAmphoeOptions();
      populateTambonOptions();
      applyFilters();
    } catch {
      els.resultsSummary.textContent = 'โหลดข้อมูลไม่สำเร็จ';
    }
  }

  function resetSubFilters() {
    state.amphoe = '';
    state.tambon = '';
    state.query = '';
    els.searchInput.value = '';
    els.btnClearSearch.hidden = true;

    populateAmphoeOptions();
    populateTambonOptions();
    applyFilters();
  }

  function bindEvents() {
    els.provinceTiles.forEach((tile) => {
      tile.addEventListener('click', () => {
        selectProvince(tile.dataset.group);
      });
    });

    els.btnBackHome.addEventListener('click', showHomeView);

    let searchDebounce = null;
    els.searchInput.addEventListener('input', (e) => {
      const val = e.target.value;
      els.btnClearSearch.hidden = val.length === 0;
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => {
        state.query = val;
        applyFilters();
      }, 120);
    });

    els.btnClearSearch.addEventListener('click', () => {
      els.searchInput.value = '';
      els.btnClearSearch.hidden = true;
      state.query = '';
      applyFilters();
      els.searchInput.focus();
    });

    els.amphoeSelect.addEventListener('change', (e) => {
      state.amphoe = e.target.value;
      state.tambon = '';
      populateTambonOptions();
      applyFilters();
    });

    els.tambonSelect.addEventListener('change', (e) => {
      state.tambon = e.target.value;
      applyFilters();
    });

    els.btnResetFilters.addEventListener('click', resetSubFilters);
    els.btnEmptyReset.addEventListener('click', resetSubFilters);

    els.btnSortToggle.addEventListener('click', () => {
      state.sortByName = !state.sortByName;
      els.sortLabel.textContent = state.sortByName ? 'เรียงตามชื่อ ก-ฮ' : 'เรียงตามพื้นที่';
      applyFilters();
    });

    els.btnLoadMore.addEventListener('click', renderNextChunk);

    els.btnAbout.addEventListener('click', () => {
      els.aboutModal.hidden = false;
    });

    els.btnCloseAbout.addEventListener('click', () => {
      els.aboutModal.hidden = true;
    });

    els.aboutModal.addEventListener('click', (e) => {
      if (e.target === els.aboutModal) {
        els.aboutModal.hidden = true;
      }
    });

    els.btnSyncSheet.addEventListener('click', syncFromGoogleSheets);
  }

  initInstallFlow();
  registerServiceWorker();
  bindEvents();
  loadData();
})();
