const CURRENCIES = {
  USD: 'دولار أمريكي',
  TRY: 'ليرة تركية',
  SYP: 'ليرة سورية',
  EUR: 'يورو'
};

const DEFAULT_RATES = {
  USD: 1,
  TRY: 51.67,
  SYP: 142.5,
  EUR: 0.92
};

const state = {
  mode: 'buy',
  spread: 0.01,
  from: 'USD',
  to: 'TRY',
  rates: { ...(JSON.parse(localStorage.getItem('rates_v2') || 'null') || DEFAULT_RATES) },
  alert: JSON.parse(localStorage.getItem('alert_v2') || 'null')
};

const $ = (id) => document.getElementById(id);

function showToast(msg) {
  const el = $('toastMsg');
  if (!el) return;
  el.textContent = msg;
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => { el.textContent = ''; }, 2500);
}

function fillSelects() {
  const opts = Object.entries(CURRENCIES).map(([k, v]) => `<option value="${k}">${v} (${k})</option>`).join('');
  ['fromCur', 'toCur', 'billCur', 'paidCur', 'changeOutCur'].forEach((id) => { $(id).innerHTML = opts; });
  $('fromCur').value = state.from;
  $('toCur').value = state.to;
  $('billCur').value = 'SYP';
  $('paidCur').value = 'USD';
  $('changeOutCur').value = 'SYP';
  $('sypRateInput').value = Number(state.rates.SYP).toFixed(2);
}

function effectiveRate(from, to) {
  const base = state.rates[to] / state.rates[from];
  const factor = state.mode === 'buy' ? (1 - state.spread) : (1 + state.spread);
  return base * factor;
}

function renderCalc() {
  const amt = parseFloat($('fromAmt').value) || 0;
  const r = effectiveRate(state.from, state.to);
  $('manualRate').value = r.toFixed(4);
  $('toResult').textContent = (amt * r).toLocaleString('en-US', { maximumFractionDigits: 2 }) + ' ' + state.to;
}

function renderChange() {
  const bill = parseFloat($('billAmt').value) || 0;
  const paid = parseFloat($('paidAmt').value) || 0;
  const bCur = $('billCur').value;
  const pCur = $('paidCur').value;
  const outCur = $('changeOutCur').value;

  const paidInBill = paid * (state.rates[bCur] / state.rates[pCur]);
  const diffInBill = paidInBill - bill;

  if (diffInBill < 0) {
    const deficit = Math.abs(diffInBill) * (state.rates[outCur] / state.rates[bCur]);
    $('changeOut').textContent = 'ناقص ' + deficit.toFixed(2) + ' ' + outCur;
    $('changeSub').textContent = 'المبلغ المدفوع أقل من الفاتورة';
  } else {
    const diffOut = diffInBill * (state.rates[outCur] / state.rates[bCur]);
    $('changeOut').textContent = diffOut.toFixed(2) + ' ' + outCur;
    const inUsd = diffInBill * (state.rates.USD / state.rates[bCur]);
    const inTry = diffInBill * (state.rates.TRY / state.rates[bCur]);
    const inSyp = diffInBill * (state.rates.SYP / state.rates[bCur]);
    $('changeSub').textContent = `${inUsd.toFixed(2)} USD  |  ${inTry.toFixed(2)} TRY  |  ${inSyp.toFixed(0)} SYP`;
  }
}

function renderQuickChips() {
  const presets = [1, 5, 10, 20, 50, 100];
  $('quickBills').innerHTML = presets.map((n) => `<button type="button" class="chip" data-v="${n}">${n}</button>`).join('');
  $('quickBills').querySelectorAll('.chip').forEach((btn) => {
    btn.onclick = () => { $('paidAmt').value = btn.dataset.v; renderChange(); };
  });
}

function renderRates() {
  const usdToTry = state.rates.TRY;
  const usdToSyp = state.rates.SYP;
  const eurToUsd = 1 / state.rates.EUR;

  const cards = [
    { name: 'الدولار الأمريكي (USD)', buy: (usdToSyp * 0.993).toFixed(2), sell: (usdToSyp * 1.007).toFixed(2), sub: `1 USD = ${usdToTry.toFixed(2)} TRY` },
    { name: 'الليرة التركية (TRY)', buy: ((usdToSyp / usdToTry) * 0.99).toFixed(2), sell: ((usdToSyp / usdToTry) * 1.01).toFixed(2), sub: `1 USD = ${usdToTry.toFixed(2)} TRY` },
    { name: 'اليورو (EUR)', buy: ((usdToSyp * eurToUsd) * 0.993).toFixed(2), sell: ((usdToSyp * eurToUsd) * 1.007).toFixed(2), sub: `1 EUR ≈ ${eurToUsd.toFixed(2)} USD` }
  ];

  $('ratesList').innerHTML = cards.map((c) => `
    <div class="card">
      <div class="row"><strong>${c.name}</strong><span class="muted">${c.sub}</span></div>
      <div class="row"><span>شراء: <b>${c.buy} SYP</b></span><span>بيع: <b>${c.sell} SYP</b></span></div>
    </div>
  `).join('');

  if (state.alert) {
    const hit = (state.alert.dir === 'gte' && usdToSyp >= state.alert.target) ||
                (state.alert.dir === 'lte' && usdToSyp <= state.alert.target);
    $('alertState').textContent = hit ? 'تحقق الهدف!' : `هدف ${state.alert.target}`;
  }
}

function renderGold() {
  const oz = parseFloat($('goldOz').value) || 0;
  const grams = parseFloat($('goldGrams').value) || 1;
  const labor = parseFloat($('goldLabor').value) || 0;
  const gram24 = oz / 31.1035;

  const karats = [
    { k: 'عيار 24', f: 1 },
    { k: 'عيار 22', f: 22 / 24 },
    { k: 'عيار 21', f: 21 / 24 },
    { k: 'عيار 18', f: 18 / 24 },
    { k: 'عيار 14', f: 14 / 24 }
  ];

  $('goldList').innerHTML = karats.map(({ k, f }) => {
    const totalUsd = (gram24 * f + labor) * grams;
    const totalSyp = totalUsd * state.rates.SYP;
    return `
      <div class="card">
        <div class="row"><strong>${k}</strong><span class="badge">$${totalUsd.toFixed(2)}</span></div>
        <div class="muted">${totalSyp.toLocaleString('en-US', { maximumFractionDigits: 0 })} SYP (لوزن ${grams} غ)</div>
      </div>
    `;
  }).join('');
}

async function syncRates() {
  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD');
    const data = await res.json();
    if (data?.rates?.TRY) state.rates.TRY = Number(data.rates.TRY);
    if (data?.rates?.EUR) state.rates.EUR = Number(data.rates.EUR);
    localStorage.setItem('rates_v2', JSON.stringify(state.rates));
    $('syncStatus').textContent = 'محدّث تلقائياً';
  } catch {
    $('syncStatus').textContent = 'وضع أوفلاين / محفوظ';
  }
  renderCalc(); renderChange(); renderRates(); renderGold();
}

document.querySelectorAll('.bottom-nav button').forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll('.bottom-nav button').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    $('tab-' + btn.dataset.tab).classList.add('active');
  };
});

document.querySelectorAll('.seg button').forEach((btn) => {
  btn.onclick = () => {
    document.querySelectorAll('.seg button').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.mode = btn.dataset.mode;
    renderCalc();
  };
});

$('swapBtn').onclick = () => {
  [state.from, state.to] = [state.to, state.from];
  $('fromCur').value = state.from;
  $('toCur').value = state.to;
  renderCalc();
};

$('fromCur').onchange = (e) => { state.from = e.target.value; renderCalc(); };
$('toCur').onchange = (e) => { state.to = e.target.value; renderCalc(); };
$('fromAmt').oninput = renderCalc;

$('manualRate').onchange = (e) => {
  const val = parseFloat(e.target.value);
  if (val > 0) {
    state.rates[state.to] = val * state.rates[state.from];
    localStorage.setItem('rates_v2', JSON.stringify(state.rates));
    $('sypRateInput').value = Number(state.rates.SYP).toFixed(2);
    renderCalc(); renderChange(); renderRates(); renderGold();
    showToast('تم حفظ سعر الصرف');
  }
};

$('sypRateInput').onchange = (e) => {
  const val = parseFloat(e.target.value);
  if (val > 0) {
    state.rates.SYP = val;
    localStorage.setItem('rates_v2', JSON.stringify(state.rates));
    renderCalc(); renderChange(); renderRates(); renderGold();
    showToast('تم تحديث سعر الليرة السورية');
  }
};

$('copyBtn').onclick = async () => {
  const text = `${$('fromAmt').value || 0} ${state.from} = ${$('toResult').textContent}`;
  try { await navigator.clipboard?.writeText(text); showToast('تم النسخ'); } catch { showToast('تعذر النسخ'); }
};
$('shareBtn').onclick = () => {
  const text = `${$('fromAmt').value || 0} ${state.from} = ${$('toResult').textContent}`;
  navigator.share?.({ text }).catch(() => {});
};

['billAmt', 'paidAmt', 'billCur', 'paidCur', 'changeOutCur'].forEach((id) => {
  $(id).oninput = renderChange;
  $(id).onchange = renderChange;
});
['goldOz', 'goldGrams', 'goldLabor'].forEach((id) => { $(id).oninput = renderGold; });

$('saveAlertBtn').onclick = () => {
  const target = parseFloat($('alertTarget').value);
  if (!target) return;
  state.alert = { target, dir: $('alertDir').value };
  localStorage.setItem('alert_v2', JSON.stringify(state.alert));
  renderRates();
  showToast('تم حفظ التنبيه');
};

$('syncBtn').onclick = syncRates;
$('themeBtn').onclick = () => {
  const cur = document.documentElement.dataset.theme;
  const next = cur === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  $('themeBtn').textContent = next === 'dark' ? 'نهاري' : 'ليلي';
};

fillSelects();
renderQuickChips();
renderCalc();
renderChange();
renderRates();
renderGold();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
