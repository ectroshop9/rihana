import { chromium } from 'playwright';
import fs from 'fs';

if (fs.existsSync('.env')) {
  for (const line of fs.readFileSync('.env', 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
}

const BASE_URL = 'https://ultimatedz.com';
const APPS_SCRIPT_URL =
  process.env.APPS_SCRIPT_URL ||
  'https://script.google.com/macros/s/AKfycbzQQcJYtyuX0g-oFDWhs7GV8kCSdrNNMYnugLZvmcdwU1zZtMMJ13TUBBhZbyV3P3Ch/exec';

const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';
const DRY_RUN = String(process.env.DRY_RUN || 'true').toLowerCase() === 'true';
const FORCE_MODE = (process.env.ORDER_MODE || '').trim().toLowerCase();

const WILAYAS = {
  '01': '1', '1': '1', 'adrar': '1', 'أدرار': '1',
  '02': '2', '2': '2', 'chlef': '2', 'الشلف': '2',
  '03': '3', '3': '3', 'laghouat': '3', 'الأغواط': '3',
  '04': '4', '4': '4', 'oum el bouaghi': '4', 'أم البواقي': '4',
  '05': '5', '5': '5', 'batna': '5', 'باتنة': '5',
  '06': '6', '6': '6', 'bejaia': '6', 'béjaïa': '6', 'بجاية': '6',
  '07': '7', '7': '7', 'biskra': '7', 'بسكرة': '7',
  '08': '8', '8': '8', 'bechar': '8', 'béchar': '8', 'بشار': '8',
  '09': '9', '9': '9', 'blida': '9', 'البليدة': '9',
  '10': '10', 'bouira': '10', 'البويرة': '10',
  '11': '11', 'tamanrasset': '11', 'تمنراست': '11',
  '12': '12', 'tebessa': '12', 'tébessa': '12', 'تبسة': '12',
  '13': '13', 'tlemcen': '13', 'تلمسان': '13',
  '14': '14', 'tiaret': '14', 'تيارت': '14',
  '15': '15', 'tizi ouzou': '15', 'تيزي وزو': '15',
  '16': '16', 'alger': '16', 'algiers': '16', 'الجزائر': '16',
  '17': '17', 'djelfa': '17', 'الجلفة': '17',
  '18': '18', 'jijel': '18', 'جيجل': '18',
  '19': '19', 'setif': '19', 'sétif': '19', 'سطيف': '19',
  '20': '20', 'saida': '20', 'saïda': '20', 'سعيدة': '20',
  '21': '21', 'skikda': '21', 'سكيكدة': '21',
  '22': '22', 'sidi bel abbes': '22', 'سيدي بلعباس': '22',
  '23': '23', 'annaba': '23', 'عنابة': '23',
  '24': '24', 'guelma': '24', 'قالمة': '24',
  '25': '25', 'constantine': '25', 'قسنطينة': '25',
  '26': '26', 'medea': '26', 'médéa': '26', 'المدية': '26',
  '27': '27', 'mostaganem': '27', 'مستغانم': '27',
  '28': '28', 'msila': '28', "m'sila": '28', 'المسيلة': '28',
  '29': '29', 'mascara': '29', 'معسكر': '29',
  '30': '30', 'ouargla': '30', 'ورقلة': '30',
  '31': '31', 'oran': '31', 'وهران': '31',
  '32': '32', 'el bayadh': '32', 'البيض': '32',
  '33': '33', 'illizi': '33', 'إليزي': '33',
  '34': '34', 'bordj bou arreridj': '34', 'برج بوعريريج': '34',
  '35': '35', 'boumerdes': '35', 'boumerdès': '35', 'بومرداس': '35',
  '36': '36', 'el tarf': '36', 'الطارف': '36',
  '37': '37', 'tindouf': '37', 'تندوف': '37',
  '38': '38', 'tissemsilt': '38', 'تيسمسيلت': '38',
  '39': '39', 'el oued': '39', 'الوادي': '39',
  '40': '40', 'khenchela': '40', 'خنشلة': '40',
  '41': '41', 'souk ahras': '41', 'سوق أهراس': '41',
  '42': '42', 'tipaza': '42', 'تيبازة': '42',
  '43': '43', 'mila': '43', 'ميلة': '43',
  '44': '44', 'ain defla': '44', 'aïn defla': '44', 'عين الدفلى': '44',
  '45': '45', 'naama': '45', 'naâma': '45', 'النعامة': '45',
  '46': '46', 'ain temouchent': '46', 'aïn témouchent': '46', 'عين تموشنت': '46',
  '47': '47', 'ghardaia': '47', 'ghardaïa': '47', 'غرداية': '47',
  '48': '48', 'relizane': '48', 'غليزان': '48',
  '49': '49', 'timimoun': '49', 'تيميمون': '49',
  '50': '50', 'bordj badji mokhtar': '50', 'برج باجي مختار': '50',
  '51': '51', 'ouled djellal': '51', 'أولاد جلال': '51',
  '52': '52', 'beni abbes': '52', 'béni abbès': '52', 'بني عباس': '52',
  '53': '53', 'in salah': '53', 'عين صالح': '53',
  '54': '54', 'in guezzam': '54', 'عين قزام': '54',
  '55': '55', 'touggourt': '55', 'تقرت': '55',
  '57': '57', 'el mghair': '57', "el m'ghair": '57', 'المغير': '57',
  '58': '58', 'el meniaa': '58', 'el menia': '58', 'المنيعة': '58',
};

function resolveWilayaCode(raw = '') {
  const clean = String(raw).trim().toLowerCase();
  if (!clean) return '';
  if (WILAYAS[clean]) return WILAYAS[clean];
  const leadingNum = clean.match(/^(\d{1,2})\b/);
  if (leadingNum && WILAYAS[leadingNum[1]]) return WILAYAS[leadingNum[1]];
  for (const [key, code] of Object.entries(WILAYAS)) {
    if (clean.includes(key)) return code;
  }
  return '';
}

function resolveMode(rawMode = '') {
  const chosen = (FORCE_MODE || String(rawMode || '')).trim().toLowerCase();
  if (chosen === 'dropshipping' || chosen === 'drop' || chosen === 'client') {
    return 'dropshipping';
  }
  return 'personnelle';
}

function loadCookies() {
  if (!fs.existsSync('cookies.json')) {
    throw new Error('ملف cookies.json غير موجود.');
  }
  const raw = JSON.parse(fs.readFileSync('cookies.json', 'utf8'));
  return (Array.isArray(raw) ? raw : [])
    .filter((c) => c && c.name && c.value)
    .map((c) => ({
      name: String(c.name),
      value: decodeURIComponent(String(c.value)),
      domain: c.domain || 'ultimatedz.com',
      path: c.path || '/',
      httpOnly: Boolean(c.httpOnly),
      secure: false,
      sameSite: 'Lax',
    }));
}

async function fetchConfirmedOrders() {
  const res = await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'get_confirmed_orders',
      token: ADMIN_TOKEN,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.orders)) return data.orders;
  if (Array.isArray(data.data)) return data.data;
  return [];
}

async function updateSupplierStatus(order, statusPayload) {
  await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'update_supplier_status',
      token: ADMIN_TOKEN,
      row_number: order.row_number || 0,
      order_number: order.order_number || '',
      ...statusPayload,
    }),
  }).catch((e) => console.error('⚠️ تعذر تحديث حالة المورد في الشيت:', e.message));
}

async function tryFillDropshippingFields(page, order) {
  const nameSelectors = ['#client_name', '#dropship_name', 'input[name="client_name"]', 'input[name="recipient_name"]'];
  const phoneSelectors = ['#client_phone', '#dropship_phone', 'input[name="client_phone"]', 'input[name="recipient_phone"]'];

  let filledDirect = false;

  for (const sel of nameSelectors) {
    const el = await page.$(sel);
    if (el && !(await el.isDisabled())) {
      await el.fill(String(order.customer_name || ''));
      filledDirect = true;
      break;
    }
  }

  for (const sel of phoneSelectors) {
    const el = await page.$(sel);
    if (el && !(await el.isDisabled())) {
      await el.fill(String(order.phone || ''));
      filledDirect = true;
      break;
    }
  }

  if (!filledDirect && (await page.$('#phone_number_2'))) {
    await page.fill('#phone_number_2', String(order.extra_phone || order.phone || ''));
  }

  return filledDirect;
}

async function submitOrderForm(page) {
  const submitCandidates = [
    '#modal-confirm-order button[type="submit"]',
    '#modal-confirm-order button',
    'form#order-form button[type="submit"]',
    'form button[type="submit"]',
    'button[type="submit"]',
  ];

  const confirmTrigger = await page.$('button.modal-open[data-modal-id="modal-confirm-order"]');
  if (confirmTrigger) {
    await confirmTrigger.click({ timeout: 4000 });
    await page.waitForTimeout(400);
  }

  for (const sel of submitCandidates) {
    const loc = page.locator(sel).first();
    if ((await loc.count()) > 0) {
      try {
        await loc.click({ timeout: 4000 });
        await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
        return sel;
      } catch {
        // جرّب المرشح التالي
      }
    }
  }

  const pageSummary = await page.evaluate(() => {
    const forms = [...document.querySelectorAll('form')].map((f) => ({
      id: f.id || null,
      action: f.action || null,
      method: f.method || null,
    }));
    const buttons = [...document.querySelectorAll('button, input[type="submit"]')].map((b) => ({
      tag: b.tagName.toLowerCase(),
      type: b.type || null,
      id: b.id || null,
      class: b.className || null,
      text: (b.innerText || b.value || '').trim().slice(0, 60),
      disabled: Boolean(b.disabled),
    }));
    return { url: location.href, forms, buttons };
  });

  await page.screenshot({ path: 'debug_order_page.png', fullPage: true }).catch(() => {});
  throw new Error(`تعذر العثور على زر الإرسال أو النقر عليه. التفاصيل: ${JSON.stringify(pageSummary)}`);
}

(async () => {
  const cookies = loadCookies();
  const orders = await fetchConfirmedOrders();
  console.log(`📦 الطلبات المؤكدة الجاهزة للتنفيذ: ${orders.length} | DRY_RUN=${DRY_RUN}`);
  if (!orders.length) return;

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1366, height: 850 },
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  });

  await context.addCookies(cookies);

  const page = await context.newPage();
  await page.goto(`${BASE_URL}/member`, { waitUntil: 'networkidle' });

  if (page.url().includes('/sign-in')) {
    console.error('❌ الجلسة غير صالحة أو منتهية (تم التوجيه إلى /sign-in). يرجى تحديث cookies.json.');
    await browser.close();
    process.exit(1);
  }

  for (const order of orders) {
    const mode = resolveMode(order.order_type);
    const wilayaCode = resolveWilayaCode(order.wilaya);
    const communeName = String(order.commune || '').trim();
    const address = String(order.address || '').trim() || communeName || 'توصيل';
    const primaryPhone = String(order.phone || '').trim();
    const extraPhone = String(order.extra_phone || '').trim();
    const skuOrProduct = String(order.product_sku || '').trim();
    const qty = Number(order.quantity || 1);
    const notesDelivery = String(order.notes_delivery || '').trim();
    const orderRef = String(order.order_number || '').trim();

    console.log(`\n➡️ [${orderRef || `Row #${order.row_number}`}] الوضع=${mode} | الزبون=${order.customer_name}`);

    try {
      await page.goto(`${BASE_URL}/member/orders?target=self`, { waitUntil: 'networkidle' });

      if (mode === 'dropshipping') {
        await tryFillDropshippingFields(page, order);
      } else if (await page.$('#phone_number_2')) {
        await page.fill('#phone_number_2', extraPhone || primaryPhone);
      }

      if (wilayaCode && (await page.$('#state_number'))) {
        await page.selectOption('#state_number', wilayaCode);
        await page.waitForTimeout(500);
      }

      if (communeName && (await page.$('#province'))) {
        const matchedOption = await page.$$eval('#province option', (opts, target) => {
          const needle = target.toLowerCase();
          const found = opts.find((o) => o.textContent.toLowerCase().includes(needle));
          return found ? found.value : '';
        }, communeName);

        if (matchedOption) {
          await page.selectOption('#province', matchedOption);
        }
      }

      if (address && (await page.$('#address'))) {
        await page.fill('#address', address);
      }

      const descriptionLines = [
        `Mode: ${mode}`,
        order.customer_name ? `Client: ${order.customer_name}` : '',
        primaryPhone ? `Tel1: ${primaryPhone}` : '',
        extraPhone ? `Tel2: ${extraPhone}` : '',
        skuOrProduct ? `Produit/SKU: ${skuOrProduct}` : '',
        `Qty: ${qty}`,
        notesDelivery ? `Livraison/Note: ${notesDelivery}` : '',
        orderRef ? `Ref: ${orderRef}` : '',
      ]
        .filter(Boolean)
        .join(' | ');

      if (await page.$('#description')) {
        await page.fill('#description', descriptionLines);
      }

      if (DRY_RUN) {
        console.log('🧪 [DRY_RUN] تم تجهيز البيانات دون إرسال نهائي:', {
          order_number: orderRef,
          mode,
          wilayaCode,
          communeName,
          address,
          descriptionLines,
        });
        continue;
      }

      const usedSelector = await submitOrderForm(page);
      console.log(`✅ تم إرسال الطلب بنجاح (${usedSelector}):`, orderRef || `Row #${order.row_number}`);
      await updateSupplierStatus(order, {
        supplier_status: 'مرسل للمورد',
        details: `Mode: ${mode}`,
      });
    } catch (err) {
      const msg = err && err.message ? err.message : String(err);
      console.error('❌ فشل تنفيذ الطلب:', orderRef || `Row #${order.row_number}`, msg);
      if (!DRY_RUN) {
        await updateSupplierStatus(order, {
          supplier_status: 'فشل الإرسال',
          details: msg.slice(0, 120),
        });
      }
    }
  }

  await browser.close();
})();
