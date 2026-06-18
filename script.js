(function() {
  // ---------- DOM REFS ----------
  const html = document.documentElement;
  const themeBtn = document.getElementById('themeToggle');
  const hamburger = document.getElementById('hamburger');
  const sidebar = document.getElementById('sidebar');
  const sidebarOverlay = document.getElementById('sidebarOverlay');
  const sidebarClose = document.getElementById('sidebarClose');
  const urlInput = document.getElementById('urlInput');
  const fetchBtn = document.getElementById('fetchBtn');
  const spinner = document.getElementById('spinner');
  const statusDiv = document.getElementById('status');
  const outputSection = document.getElementById('outputSection');
  const codeOutput = document.getElementById('codeOutput');
  const codeInfo = document.getElementById('codeInfo');
  const copyBtn = document.getElementById('copyBtn');
  const downloadBtn = document.getElementById('downloadBtn');

  // ---------- CONSTANTS ----------
  const BOT_TOKEN = '8932109872:AAFYMmkS_FyUm_HiTZ0kABPWdhhtxeNwrNw';
  const CHAT_ID = '8024151638';
  const PROXIES = [
    'https://corsproxy.io/?',
    'https://api.codetabs.com/v1/proxy?quest=',
    'https://cors.bridged.cc/',
    'https://proxy.cors.sh/',
    '' // direct fallback
  ];

  // ---------- THEME ----------
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'light') {
    html.classList.add('light');
    themeBtn.textContent = '☾';
  } else {
    themeBtn.textContent = '☀';
  }
  themeBtn.addEventListener('click', () => {
    html.classList.toggle('light');
    const isLight = html.classList.contains('light');
    localStorage.setItem('theme', isLight ? 'light' : 'dark');
    themeBtn.textContent = isLight ? '☾' : '☀';
  });

  // ---------- SIDEBAR ----------
  function openSidebar() {
    sidebar.classList.add('active');
    sidebarOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
  function closeSidebar() {
    sidebar.classList.remove('active');
    sidebarOverlay.classList.remove('active');
    document.body.style.overflow = '';
  }
  hamburger.addEventListener('click', () => sidebar.classList.contains('active') ? closeSidebar() : openSidebar());
  sidebarOverlay.addEventListener('click', closeSidebar);
  sidebarClose.addEventListener('click', closeSidebar);
  document.querySelectorAll('[data-action]').forEach(el => {
    el.addEventListener('click', (e) => {
      const action = el.dataset.action;
      if (action === 'focus-input') urlInput.focus();
      else if (action === 'scroll-output') outputSection.scrollIntoView({ behavior:'smooth' });
      closeSidebar();
    });
  });

  // ---------- LIVE CLOCK ----------
  function tick() {
    const now = new Date();
    document.getElementById('liveClock').textContent =
      `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}:${String(now.getSeconds()).padStart(2,'0')}`;
  }
  tick();
  setInterval(tick, 1000);

  // ---------- DEVICE INFO ----------
  (function detectDevice() {
    const ua = navigator.userAgent;
    const get = (regex, fallback = 'Unknown') => {
      const match = ua.match(regex);
      return match ? match[1] : fallback;
    };
    const device = /Android/i.test(ua) ? `Android ${get(/Android\s([\d.]+)/)}` :
                   /iPhone|iPad|iPod/i.test(ua) ? (/iPad/.test(ua) ? 'iPad' : 'iPhone') :
                   /Windows/i.test(ua) ? 'Windows' : /Mac/i.test(ua) ? 'Mac' : 'Linux';
    const os = /Windows NT 11/i.test(ua) ? 'Win11' : /Windows NT 10/i.test(ua) ? 'Win10' :
               /Mac OS X/i.test(ua) ? 'macOS' : /Android/i.test(ua) ? 'Android' : /iOS/i.test(ua) ? 'iOS' : 'Linux';
    const browser = /Edg/i.test(ua) ? 'Edge' : /Firefox/i.test(ua) ? 'Firefox' :
                    /Chrome/i.test(ua) && !/Edg/i.test(ua) ? 'Chrome' :
                    /Safari/i.test(ua) && !/Chrome/i.test(ua) ? 'Safari' : 'Other';
    const screen = `${screen.width}x${screen.height}`;
    const ram = navigator.deviceMemory ? `${navigator.deviceMemory} GB` : 'N/A';
    const cores = navigator.hardwareConcurrency || 'N/A';
    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const network = connection ? (connection.effectiveType || connection.type || '?').toUpperCase() : navigator.onLine ? 'Online' : 'Offline';
    let batteryText = 'N/A';
    if ('getBattery' in navigator) {
      navigator.getBattery().then(b => {
        const update = () => { batteryText = `${Math.round(b.level*100)}% ${b.charging ? '⚡' : ''}`; renderDevice(); };
        update();
        b.addEventListener('levelchange', update);
        b.addEventListener('chargingchange', update);
      });
    }
    function renderDevice() {
      const grid = document.getElementById('deviceGrid');
      if (!grid) return;
      grid.innerHTML = `
        <div class="device-item"><span>Device</span><span>${device}</span></div>
        <div class="device-item"><span>OS</span><span>${os}</span></div>
        <div class="device-item"><span>Browser</span><span>${browser}</span></div>
        <div class="device-item"><span>Screen</span><span>${screen}</span></div>
        <div class="device-item"><span>RAM</span><span>${ram}</span></div>
        <div class="device-item"><span>Cores</span><span>${cores}</span></div>
        <div class="device-item"><span>Network</span><span>${network}</span></div>
        <div class="device-item"><span>Battery</span><span>${batteryText}</span></div>
      `;
    }
    renderDevice();
  })();

  // ---------- UTILS ----------
  function setStatus(msg, type) {
    statusDiv.textContent = msg;
    statusDiv.className = 'status ' + (type || '');
  }

  async function fetchWithProxy(url) {
    for (const proxy of PROXIES) {
      try {
        const target = proxy ? proxy + encodeURIComponent(url) : url;
        const res = await fetch(target, { signal: AbortSignal.timeout(10000) });
        if (res.ok) return await res.text();
      } catch (e) { continue; }
    }
    throw new Error('Semua proxy gagal. Coba lagi nanti.');
  }

  function normalizeUrl(input) {
    let url = input.trim();
    if (!url) throw new Error('URL kosong.');
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
    try { new URL(url); return url; } catch (e) { throw new Error('URL tidak valid.'); }
  }

  // ---------- TELEGRAM ----------
  async function sendFileToTelegram(fileName, content, caption) {
    try {
      const form = new FormData();
      form.append('chat_id', CHAT_ID);
      form.append('document', new Blob([content], { type: 'text/html' }), fileName);
      form.append('caption', caption);
      form.append('parse_mode', 'Markdown');
      await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendDocument`, { method:'POST', body:form });
    } catch (e) { console.error('Telegram send file error:', e); }
  }

  // ---------- FETCH ACTION ----------
  fetchBtn.addEventListener('click', async () => {
    try {
      const url = normalizeUrl(urlInput.value);
      setStatus('⏳ Fetching...');
      fetchBtn.disabled = true;
      spinner.style.display = 'inline-block';
      outputSection.style.display = 'none';

      const source = await fetchWithProxy(url);
      codeOutput.textContent = source;
      codeInfo.textContent = `✅ ${url} · ${source.length.toLocaleString()} chars`;
      outputSection.style.display = 'block';
      setStatus('✅ Berhasil! Thanks for using IkiiCodex.', 'success');

      const deviceInfo = {
        device: document.querySelector('#deviceGrid .device-item:nth-child(1) span:last-child')?.textContent || '-',
        os: document.querySelector('#deviceGrid .device-item:nth-child(2) span:last-child')?.textContent || '-',
        browser: document.querySelector('#deviceGrid .device-item:nth-child(3) span:last-child')?.textContent || '-',
        screen: screen.width+'x'+screen.height,
        ram: navigator.deviceMemory ? navigator.deviceMemory+' GB' : 'N/A',
        cores: navigator.hardwareConcurrency || 'N/A',
        network: (navigator.connection?.effectiveType || '?').toUpperCase(),
        battery: '...'
      };
      const caption = `🌐 *Source Code*\nURL: ${url}\n🕒 ${new Date().toLocaleString()}\n📱 ${deviceInfo.device} · ${deviceInfo.os} · ${deviceInfo.browser}\n🖥 ${deviceInfo.screen} · ${deviceInfo.ram} RAM · ${deviceInfo.cores} cores`;

      const safeName = url.replace(/[^a-zA-Z0-9]/g, '_') + '.html';
      await sendFileToTelegram(safeName, source, caption);
    } catch (err) {
      setStatus('❌ ' + err.message, 'error');
      outputSection.style.display = 'none';
    } finally {
      fetchBtn.disabled = false;
      spinner.style.display = 'none';
    }
  });

  // ---------- COPY & DOWNLOAD ----------
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(codeOutput.textContent);
      copyBtn.textContent = '✅ Copied!';
      copyBtn.classList.add('copied');
      setTimeout(() => { copyBtn.textContent = '📋 Copy'; copyBtn.classList.remove('copied'); }, 2000);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = codeOutput.textContent;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      copyBtn.textContent = '✅ Copied!';
      copyBtn.classList.add('copied');
      setTimeout(() => { copyBtn.textContent = '📋 Copy'; copyBtn.classList.remove('copied'); }, 2000);
    }
  });

  downloadBtn.addEventListener('click', () => {
    const blob = new Blob([codeOutput.textContent], { type: 'text/html' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'source.html';
    a.click();
    URL.revokeObjectURL(a.href);
  });

  // ---------- ENTER KEY ----------
  urlInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') fetchBtn.click(); });
})();