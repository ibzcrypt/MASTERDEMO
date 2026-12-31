(() => {
  'use strict';

  const cities = ['Oakville', 'Burlington', 'Milton', 'Mississauga', 'Brampton'];
  const defaults = { brand: 'HaltonPeak Climate Co.', accent: 'sage', city: 'Oakville' };
  const fallback = {
    config: { default_deposit_percent: 25 },
    sample: { quote: { subtotal: 4900, line_items: [{ item: 'High-efficiency furnace unit & install', amount: 4200 }] } }
  };
  const reviews = [
    { name: 'Sarah M.', city: 'Oakville', service: 'Furnace installation', date: 'May 2025', stars: 5, text: 'The whole process felt easy and straightforward. Our home has never felt more comfortable.' },
    { name: 'Daniel R.', city: 'Burlington', service: 'Central AC service', date: 'April 2025', stars: 5, text: 'Friendly, thoughtful service and a clear explanation of our options. Exactly what we needed.' },
    { name: 'Priya S.', city: 'Milton', service: 'Heat pump installation', date: 'March 2025', stars: 5, text: 'We appreciated the care taken with our home and the time spent answering our questions.' },
    { name: 'Alex T.', city: 'Mississauga', service: 'Annual tune-up', date: 'February 2025', stars: 5, text: 'A smooth visit from start to finish. It is reassuring to know our system is ready for the season.' }
  ];
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const money = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD' });
  const storageKey = 'haltonpeak-demo-settings';
  const form = $('#booking-form');
  let settings = { ...defaults };
  let filter = 'All';
  let basePrices = { Good: 4200, Better: 4900, Best: 6100 };
  let depositDefault = 25;
  let lastFocus = null;
  let quote;

  function readSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
      if (typeof saved.brand === 'string' && saved.brand.trim()) settings.brand = saved.brand.trim().slice(0, 60);
      if (['sage', 'blue', 'clay'].includes(saved.accent)) settings.accent = saved.accent;
      if (cities.includes(saved.city)) settings.city = saved.city;
    } catch (_) { /* Storage is optional. */ }
  }
  function saveSettings() {
    try { localStorage.setItem(storageKey, JSON.stringify(settings)); } catch (_) { /* Storage is optional. */ }
  }
  function applySettings() {
    $$('.brand-name').forEach(element => {
      element.textContent = settings.brand;
    });
    $$('.brand-full').forEach(element => { element.textContent = settings.brand; });
    document.title = `${settings.brand} | Comfort, close to home`;
    $('#brand-input').value = settings.brand;
    $('#accent').value = settings.accent;
    $('#preset-city').value = settings.city;
    const palettes = {
      sage: ['#d4eaa4', '#bdd88a'],
      blue: ['#b8e3e7', '#96cdd4'],
      clay: ['#f1d0ae', '#e3b58a']
    };
    document.documentElement.style.setProperty('--accent', palettes[settings.accent][0]);
    document.documentElement.style.setProperty('--accent-dark', palettes[settings.accent][1]);
  }
  function populateCities() {
    [$('#city'), $('#preset-city'), ...$$('.city-options')].forEach(select => {
      cities.forEach(city => select.add(new Option(city, city)));
    });
  }
  function servicePrices() {
    const service = $('#service').value;
    const multiplier = {
      Furnaces: 1, 'Central AC': 0.9, 'Heat Pumps': 1.3,
      'Annual Tune-Ups': 0.06, 'Indoor Air Quality': 0.2, 'Emergency Repairs': 0.1
    }[service];
    return Object.fromEntries(Object.entries(basePrices).map(([name, price]) => [name, Math.round(price * multiplier * 100)]));
  }
  function clamp(value, min, max, fallbackValue) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallbackValue;
  }
  function calculate() {
    const quantity = Math.round(clamp($('#quantity').value || 1, 1, 10, 1));
    const depositPercent = clamp($('#deposit').value === '' ? depositDefault : $('#deposit').value, 0, 100, depositDefault);
    $('#quantity').value = quantity;
    $('#deposit').value = depositPercent;
    const selectedPackage = $('input[name="package"]:checked').value;
    const prices = servicePrices();
    $$('.package-card').forEach(card => {
      $('.package-price', card).textContent = `${money.format(prices[$('input', card).value] / 100)} / system`;
    });
    const addons = $$('.addons input:checked').map(input => ({ name: input.value, cents: Number(input.dataset.price) * 100 }));
    const subtotal = (prices[selectedPackage] + addons.reduce((sum, item) => sum + item.cents, 0)) * quantity;
    const tax = Math.round(subtotal * 0.13);
    const rebate = $('#rebate').checked ? Math.min(50000, subtotal + tax) : 0;
    const total = subtotal + tax - rebate;
    const deposit = Math.round(total * depositPercent / 100);
    quote = { service: $('#service').value, city: $('#city').value, package: selectedPackage, quantity, packageCents: prices[selectedPackage], addons, subtotal, tax, rebate, total, depositPercent, deposit, balance: total - deposit };
    $('#dispatch-note').textContent = `Local dispatch serves ${quote.city} and the surrounding Halton & Peel communities.`;
    $('#quote-description').textContent = `${quote.package} · ${quote.service} · ${quote.city} · ${quantity} ${quantity === 1 ? 'system' : 'systems'}`;
    for (const [id, value] of Object.entries({ subtotal, tax, total, 'deposit-due': deposit, balance: total - deposit, monthly: (total - deposit) / 60 })) {
      $(`#${id}`).textContent = money.format(value / 100);
    }
    $('#rebate-line').hidden = !$('#rebate').checked;
    $('#rebate-amount').textContent = `−${money.format(rebate / 100)}`;
    updateSummary();
  }
  function bookingDetails() {
    return Object.fromEntries(new FormData(form).entries());
  }
  function payload() {
    const details = bookingDetails();
    return {
      demo: true, notice: 'Demo mode — no live booking sent.',
      brand: settings.brand, booking: details,
      quote: {
        service: quote.service, city: quote.city, package: quote.package, quantity: quote.quantity,
        package_per_system_cad: quote.packageCents / 100,
        addons_per_system: quote.addons.map(item => ({ name: item.name, amount_cad: item.cents / 100 })),
        subtotal_cad: quote.subtotal / 100, hst_rate: 0.13, hst_cad: quote.tax / 100,
        illustrative_rebate_cad: quote.rebate / 100, total_cad: quote.total / 100,
        deposit_percent: quote.depositPercent, deposit_due_cad: quote.deposit / 100,
        remaining_balance_cad: quote.balance / 100, illustrative_monthly_cad: Math.round(quote.balance / 60) / 100
      }
    };
  }
  function summaryText() {
    const d = bookingDetails();
    const value = input => input.trim() || 'Not provided';
    return `${settings.brand.toUpperCase()}\nDEMO QUOTE — NO LIVE BOOKING SENT\n\nCustomer: ${value(d.name)}\nPhone: ${value(d.phone)}\nEmail: ${value(d.email)}\nCity: ${value(d.city)}\nPostal code: ${value(d.postal)}\nArrival window: ${value(d.window)}\nNotes: ${value(d.notes)}\n\nService: ${quote.service}\nService city: ${quote.city}\nPackage: ${quote.package} (${money.format(quote.packageCents / 100)} per system)\nQuantity: ${quote.quantity}\nAdd-ons per system: ${quote.addons.length ? quote.addons.map(item => `${item.name} (${money.format(item.cents / 100)})`).join(', ') : 'None'}\n\nSubtotal: ${money.format(quote.subtotal / 100)}\nHST (13% of subtotal): ${money.format(quote.tax / 100)}\nIllustrative rebate / promo after tax: −${money.format(quote.rebate / 100)}\nTotal (CAD): ${money.format(quote.total / 100)}\nDeposit due (${quote.depositPercent}%): ${money.format(quote.deposit / 100)}\nRemaining balance: ${money.format(quote.balance / 100)}\nIllustrative monthly estimate: ${money.format(quote.balance / 6000)} for 60 months, no interest or fees.\n\nEstimate only; final pricing and any rebate eligibility require confirmation.`;
  }
  function updateSummary() {
    if (!quote) return;
    const sheet = $('#print-summary');
    sheet.replaceChildren();
    const heading = document.createElement('h3');
    heading.textContent = 'Your quote summary';
    const text = document.createElement('pre');
    text.textContent = summaryText();
    sheet.append(heading, text);
  }
  function renderReviews() {
    const filters = $('#filters');
    filters.replaceChildren();
    ['All', ...cities].forEach(city => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = city;
      button.setAttribute('aria-pressed', String(city === filter));
      button.addEventListener('click', () => {
        filter = city;
        renderReviews();
        $$('#filters button').find(item => item.textContent === city).focus();
      });
      filters.append(button);
    });
    const list = $('#review-list');
    list.replaceChildren();
    const shown = reviews.filter(review => filter === 'All' || review.city === filter);
    if (!shown.length) {
      const empty = document.createElement('p');
      empty.className = 'empty-state';
      empty.textContent = `No sample reviews for ${filter} yet. Choose another city to see more.`;
      list.append(empty);
      return;
    }
    shown.forEach(review => {
      const card = document.createElement('article');
      card.className = 'review-card';
      const stars = document.createElement('div');
      stars.className = 'stars';
      stars.textContent = '★'.repeat(review.stars);
      stars.setAttribute('aria-label', `${review.stars} out of 5 stars`);
      const text = document.createElement('blockquote');
      text.textContent = `“${review.text}”`;
      const meta = document.createElement('div');
      meta.className = 'review-meta';
      const person = document.createElement('div');
      const name = document.createElement('strong');
      name.textContent = `${review.name} · ${review.city}`;
      const detail = document.createElement('small');
      detail.textContent = `${review.service} · ${review.date}`;
      const tag = document.createElement('span');
      tag.className = 'review-tag';
      tag.textContent = 'Sample demo review';
      person.append(name, detail);
      meta.append(person, tag);
      card.append(stars, text, meta);
      list.append(card);
    });
  }
  function openDialog(dialog) {
    lastFocus = document.activeElement;
    dialog.showModal();
    const target = $('input, select, textarea, button', dialog);
    if (target) target.focus();
  }
  $$('dialog').forEach(dialog => {
    $$('.close-dialog', dialog).forEach(button => button.addEventListener('click', () => dialog.close()));
    dialog.addEventListener('close', () => { if (lastFocus && lastFocus.isConnected) lastFocus.focus(); });
    dialog.addEventListener('keydown', event => {
      if (event.key !== 'Tab') return;
      const focusable = $$('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]', dialog).filter(el => el.getClientRects().length);
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });
  });
  function showInfo(title, text) {
    $('#info-title').textContent = title;
    $('#info-content').textContent = text;
    openDialog($('#info-dialog'));
  }
  $$('.dispatch-trigger').forEach(button => button.addEventListener('click', () => showInfo('Here when you need us.', 'Emergency dispatch is shown as available 24/7 across Oakville, Burlington, Milton, Mississauga and Brampton. This is a demo: no call or request is sent. If you suspect a gas leak or immediate danger, leave the area and contact your local emergency services from a safe location.')));
  $('#google-open').addEventListener('click', () => showInfo('Reviews on Google', 'This is a placeholder for a future business profile. Sample reviews on this page are fictional and are not connected to Google.'));
  $('#review-open').addEventListener('click', () => { $('#review-preview').hidden = true; openDialog($('#review-dialog')); });
  $('#review-form').addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const preview = $('#review-preview');
    preview.textContent = `Demo preview — not submitted\n${data.get('reviewer')} · ${data.get('reviewCity')} · ${data.get('rating')} / 5 stars\n${data.get('reviewText')}`;
    preview.hidden = false;
  });
  $$('.service-select').forEach(button => button.addEventListener('click', () => {
    $('#service').value = button.dataset.service;
    calculate();
    $('#estimator').scrollIntoView({ behavior: 'smooth' });
    $('#service').focus({ preventScroll: true });
  }));
  $('#estimator').addEventListener('change', calculate);
  $('#deposit').addEventListener('input', calculate);
  $('#quantity').addEventListener('input', calculate);
  $('#city').addEventListener('change', () => { $('[name="city"]', form).value = $('#city').value; updateSummary(); });
  form.addEventListener('input', updateSummary);
  form.addEventListener('change', updateSummary);
  $('#book-open').addEventListener('click', () => {
    $('[name="city"]', form).value = $('#city').value;
    updateSummary();
    openDialog($('#booking-dialog'));
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const d = bookingDetails();
    const errors = [];
    if (!d.name.trim()) errors.push('Enter your name.');
    if (!/^[+()\d.\s-]{7,25}$/.test(d.phone) || d.phone.replace(/\D/g, '').length < 10) errors.push('Enter a valid phone number.');
    if (!$('[name="email"]', form).validity.valid || !d.email.trim()) errors.push('Enter a valid email address.');
    if (!/^[A-Za-z]\d[A-Za-z][ -]?\d[A-Za-z]\d$/.test(d.postal.trim())) errors.push('Enter a valid Canadian postal code.');
    if (!d.window) errors.push('Choose an arrival window.');
    $('#booking-error').textContent = errors.join(' ');
    $('#booking-status').textContent = errors.length ? '' : 'Demo preview ready — no booking was sent.';
    updateSummary();
  });
  async function copy(content) {
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(content);
      else {
        const area = document.createElement('textarea');
        area.value = content;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        $('#booking-dialog').append(area);
        area.select();
        const success = document.execCommand('copy');
        area.remove();
        if (!success) throw new Error('Copy unavailable');
      }
      $('#action-status').textContent = 'Copied to clipboard.';
    } catch (_) { $('#action-status').textContent = 'Copy unavailable in this browser. Please use download instead.'; }
  }
  function download(content, name, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    $('#action-status').textContent = 'Download started.';
  }
  $('#copy-text').addEventListener('click', () => copy(summaryText()));
  $('#copy-json').addEventListener('click', () => copy(JSON.stringify(payload(), null, 2)));
  $('#download-text').addEventListener('click', () => download(summaryText(), 'demo-quote.txt', 'text/plain'));
  $('#download-json').addEventListener('click', () => download(JSON.stringify(payload(), null, 2), 'demo-quote.json', 'application/json'));
  $('#print').addEventListener('click', () => window.print());
  $('#brand-input').addEventListener('change', event => {
    settings.brand = event.target.value.trim().slice(0, 60) || defaults.brand;
    applySettings(); saveSettings(); updateSummary();
  });
  $('#accent').addEventListener('change', event => { settings.accent = event.target.value; applySettings(); saveSettings(); });
  $('#preset-city').addEventListener('change', event => {
    settings.city = event.target.value;
    $('#city').value = settings.city;
    $('[name="city"]', form).value = settings.city;
    filter = settings.city;
    applySettings(); saveSettings(); renderReviews(); calculate();
  });
  const chatPanel = $('#chat-panel');
  const chatToggle = $('#chat-toggle');
  const chatLog = $('#chat-log');
  const chatInput = $('#chat-input');
  let chatLastFocus = null;
  const chatReplies = {
    safety: 'Safety first: if you smell gas, a CO alarm is sounding, anyone feels unwell, or there is smoke or fire, leave right away and call 911 from a safe location. Shut off the gas only if it is safe and you know how — never delay leaving to do it. For no heat or other urgent problems, call emergency dispatch (911 for active danger). This demo cannot call or dispatch anyone.',
    quote: 'Estimates are in CAD. Ontario HST is applied once, at 13% of the subtotal. Any rebate or promo comes off after tax (total = subtotal + HST − rebate), with no compounding. Demo rebate eligibility is not verified.',
    intake: 'Thanks — this is the Halton & Peel intake demo. To continue, set your service and city in the estimator, then choose “Continue with this estimate” to prepare a quote/booking brief with your preferred arrival window. Nothing is booked or sent.'
  };
  function chatReply(message) {
    const isSafety = /\b(no[ -]heat(ing)?|(furnace|heat|heating|heater|boiler)\b.{0,20}\b(broken|broke|dead|out|off|stopped|not working|isn['’]?t working|won['’]?t (start|turn on))|gas|carbon monoxide|co|smoke|fire)\b/i.test(message);
    const isQuote = /\b(quot(e|es|ation)|hst|tax(es)?|rebates?|promos?|price|pricing|cost|estimate)\b/i.test(message);
    const replies = [];
    if (isSafety) replies.push(chatReplies.safety);
    if (isQuote) replies.push(chatReplies.quote);
    return replies.join('\n\n') || chatReplies.intake;
  }
  function addChatMessage(author, text) {
    const message = document.createElement('p');
    message.className = `chat-message chat-${author}`;
    const label = document.createElement('strong');
    label.textContent = author === 'user' ? 'You' : 'Demo assistant';
    message.append(label, text);
    chatLog.append(message);
    chatLog.scrollTop = author === 'user' ? chatLog.scrollHeight : message.offsetTop - chatLog.offsetTop;
  }
  const HALTONPEAK_API_URL = 'https://haltonpeak-chat-api.ibzcrypt.workers.dev';

async function sendChat(text) {
  const message = text.trim();
  if (!message) return;

  addChatMessage('user', message);

  const cityEl = document.querySelector('#city');
  const city = cityEl && cityEl.value ? cityEl.value : 'Halton/Peel';

  try {
    const res = await fetch(HALTONPEAK_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        city,
        brandName: 'HaltonPeak Climate Co.'
      })
    });

    const data = await res.json();
    if (!res.ok || !data?.reply) {
      throw new Error(data?.error || 'Worker error');
    }

    addChatMessage('bot', data.reply);
  } catch (err) {
    console.warn('Worker unavailable, using fallback reply:', err);
    addChatMessage('bot', chatReply(message));
  }
}

  function resetChat() {
    chatLog.replaceChildren();
    chatInput.value = '';
    addChatMessage('bot', 'Hi! Ask about quotes, HST, booking or a no-heat issue. For gas smells or CO alarms, leave and call 911.');
  }
  function openChat() {
    chatLastFocus = document.activeElement;
    chatPanel.hidden = false;
    chatToggle.setAttribute('aria-expanded', 'true');
    chatInput.focus();
  }
  function closeChat() {
    chatPanel.hidden = true;
    chatToggle.setAttribute('aria-expanded', 'false');
    const target = chatLastFocus && chatLastFocus.isConnected && chatLastFocus !== document.body ? chatLastFocus : chatToggle;
    target.focus();
  }
  chatToggle.addEventListener('click', () => (chatPanel.hidden ? openChat() : closeChat()));
  $('#chat-close').addEventListener('click', closeChat);
  document.addEventListener('keydown', event => {
    // Modal dialogs handle their own Escape.
    if (event.key !== 'Escape' || chatPanel.hidden || $('dialog[open]')) return;
    event.preventDefault();
    closeChat();
  });
  $$('.chat-chips button').forEach(button => button.addEventListener('click', () => sendChat(button.dataset.prompt)));
  $('#chat-form').addEventListener('submit', event => {
    event.preventDefault();
    sendChat(chatInput.value);
    chatInput.value = '';
    chatInput.focus();
  });
  $('#reset').addEventListener('click', () => {
    resetChat();
    settings = { ...defaults };
    try { localStorage.removeItem(storageKey); } catch (_) { /* Storage is optional. */ }
    $('#service').value = 'Furnaces';
    $('#city').value = defaults.city;
    $('input[name="package"][value="Better"]').checked = true;
    $$('.addons input').forEach(input => { input.checked = false; });
    $('#quantity').value = 1;
    $('#deposit').value = depositDefault;
    $('#rebate').checked = false;
    form.reset();
    $('#review-form').reset();
    $('#review-preview').hidden = true;
    $('#booking-error').textContent = '';
    $('#booking-status').textContent = '';
    $('#action-status').textContent = '';
    filter = 'All';
    applySettings(); renderReviews(); calculate();
  });
  async function loadData() {
    if (location.protocol === 'file:') return;
    const read = async (path, defaultValue) => {
      try {
        const response = await fetch(path);
        if (!response.ok) return defaultValue;
        return await response.json();
      } catch (_) { return defaultValue; }
    };
    const [config, sample] = await Promise.all([
      read('./config/ontario-trades.json', fallback.config),
      read('./demo-data/sample-hvac-oakville.json', fallback.sample)
    ]);
    const sampleSubtotal = Number(sample?.quote?.subtotal);
    const furnace = Number(sample?.quote?.line_items?.[0]?.amount);
    if (Number.isFinite(sampleSubtotal) && sampleSubtotal > 0 && sampleSubtotal < 1000000 && Number.isFinite(furnace) && furnace > 0 && furnace <= sampleSubtotal) {
      basePrices = { Good: furnace, Better: sampleSubtotal, Best: sampleSubtotal + 1200 };
    }
    const configuredDeposit = config?.default_deposit_percent;
    if (Number.isFinite(configuredDeposit) && configuredDeposit >= 0 && configuredDeposit <= 100) {
      if (Number($('#deposit').value) === depositDefault) $('#deposit').value = configuredDeposit;
      depositDefault = configuredDeposit;
    }
    calculate();
  }
  populateCities();
  readSettings();
  applySettings();
  $('#city').value = settings.city;
  $('[name="city"]', form).value = settings.city;
  if (settings.city !== defaults.city) filter = settings.city;
  $('#year').textContent = new Date().getFullYear();
  renderReviews();
  calculate();
  resetChat();
  loadData();
})();
