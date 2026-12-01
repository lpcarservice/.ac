// ============================================================================
// LP CAR SERVICE — ระบบบัญชี สต็อกอะไหล่ และรายงานต้นทุน-กำไรรายวัน
// โทนสีน้ำเงิน-ขาว | รองรับ 3 Accounts (BOSS, แอดมิน 1, แอดมิน 2)
// ============================================================================

const STORAGE_KEY = 'LP_CAR_SERVICE_DB_V1';

const DOC_META = {
  CS: {
    code: 'CS',
    titleTh: 'บิลขายสด',
    titleEn: 'Cash Sale',
    prefix: 'CS',
    icon: 'fa-money-bill-wave',
    partyLabel: 'ลูกค้า',
    signerLeftLabel: 'ผู้จ่ายเงิน',
    signerRightLabel: 'ผู้รับเงิน',
    isRevenueSide: true,
    locksForAdmin: true, // ล็อกทันทีเมื่อแอดมินกดบันทึกขายสด (ตัดสต็อก + รับเงินทันที)
  },
  QT: {
    code: 'QT',
    titleTh: 'ใบเสนอราคา',
    titleEn: 'Quotation',
    prefix: 'QT',
    icon: 'fa-file-signature',
    partyLabel: 'ลูกค้า',
    signerLeftLabel: 'ผู้สั่งซื้อสินค้า',
    signerRightLabel: 'ผู้อนุมัติ',
    isRevenueSide: true,
    locksForAdmin: false,
  },
  BL: {
    code: 'BL',
    titleTh: 'ใบวางบิล',
    titleEn: 'Billing Note',
    prefix: 'BL',
    icon: 'fa-file-invoice',
    partyLabel: 'ลูกค้า',
    signerLeftLabel: 'ผู้รับวางบิล',
    signerRightLabel: 'ผู้วางบิล',
    isRevenueSide: true,
    locksForAdmin: false,
  },
  RE: {
    code: 'RE',
    titleTh: 'ใบเสร็จรับเงิน',
    titleEn: 'Receipt',
    prefix: 'RE',
    icon: 'fa-receipt',
    partyLabel: 'ลูกค้า',
    signerLeftLabel: 'ผู้จ่ายเงิน',
    signerRightLabel: 'ผู้รับเงิน',
    isRevenueSide: true,
    locksForAdmin: true, // ล็อกทันทีเมื่อแอดมินกดออกใบเสร็จรับเงิน
  },
  PO: {
    code: 'PO',
    titleTh: 'ใบสั่งซื้อ',
    titleEn: 'Purchase Order',
    prefix: 'PO',
    icon: 'fa-cart-shopping',
    partyLabel: 'ผู้จำหน่าย',
    signerLeftLabel: 'ผู้ขาย/ผู้รับใบสั่งซื้อ',
    signerRightLabel: 'ผู้สั่งซื้อ',
    isRevenueSide: false,
    locksForAdmin: false,
  },
  RI: {
    code: 'RI',
    titleTh: 'ใบรับสินค้า',
    titleEn: 'Goods Receipt',
    prefix: 'RI',
    icon: 'fa-boxes-packing',
    partyLabel: 'ผู้จำหน่าย',
    signerLeftLabel: 'ผู้ส่งสินค้า',
    signerRightLabel: 'ผู้รับสินค้า',
    isRevenueSide: false,
    locksForAdmin: true, // ล็อกทันทีเมื่อแอดมินกดรับสินค้าเข้าสต็อก
  },
  EXP: {
    code: 'EXP',
    titleTh: 'บันทึกค่าใช้จ่าย (งานนอก/โรงกลึง ค1)',
    titleEn: 'Expense Note (Vehicle Cost)',
    prefix: 'EXP',
    icon: 'fa-screwdriver-wrench',
    partyLabel: 'ผู้จำหน่าย/ร้านค้า/โรงกลึง',
    signerLeftLabel: 'ผู้รับเงิน',
    signerRightLabel: 'ผู้จัดทำ',
    isRevenueSide: false,
    locksForAdmin: false,
  },
  PAY: {
    code: 'PAY',
    titleTh: 'ใบเตรียมจ่าย/ใบสำคัญจ่าย (รายจ่ายอู่ ค2)',
    titleEn: 'Schedule Payment / Payment Slip',
    prefix: 'PAY',
    icon: 'fa-money-check-dollar',
    partyLabel: 'ผู้รับเงิน/ผู้จำหน่าย',
    signerLeftLabel: 'ผู้รับเงิน',
    signerRightLabel: 'ผู้จ่ายเงิน',
    isRevenueSide: false,
    locksForAdmin: false,
  },
};

// Document Status Presets per Document Type (FlowAccount Style — ครบทุกการรับ-ชำระเงินและสต็อกในช่องเดียว)
const DOC_STATUS_OPTIONS = {
  CS: [
    { value: 'ขายสดรับเงินแล้ว (ล็อก)', color: 'green' },
    { value: 'ชำระเงินสดแล้ว', color: 'green' },
    { value: 'โอนเงินชำระแล้ว', color: 'green' },
    { value: 'รับชำระ QR/พร้อมเพย์แล้ว', color: 'green' },
    { value: 'รอตรวจสอบยอด', color: 'amber' },
    { value: 'ตัดสต็อกเรียบร้อยแล้ว', color: 'green' },
    { value: 'ยกเลิก', color: 'red' },
  ],
  QT: [
    { value: 'รออนุมัติ', color: 'amber' },
    { value: 'ออกเอกสารแล้ว', color: 'blue' },
    { value: 'อนุมัติแล้ว', color: 'green' },
    { value: 'รับมัดจำแล้ว (เงินสด)', color: 'green' },
    { value: 'รับมัดจำแล้ว (โอนเงิน)', color: 'green' },
    { value: 'ดำเนินการแล้ว', color: 'green' },
    { value: 'ไม่อนุมัติ / ยกเลิก', color: 'red' },
  ],
  BL: [
    { value: 'รอวางบิล', color: 'amber' },
    { value: 'วางบิลแล้ว', color: 'blue' },
    { value: 'รอรับชำระ', color: 'amber' },
    { value: 'รับชำระบางส่วน', color: 'amber' },
    { value: 'เก็บเงินสดแล้ว', color: 'green' },
    { value: 'โอนเงินชำระแล้ว', color: 'green' },
    { value: 'เก็บเงินครบแล้ว', color: 'green' },
    { value: 'ยกเลิก', color: 'red' },
  ],
  RE: [
    { value: 'รับชำระเงินแล้ว (ล็อก)', color: 'green' },
    { value: 'รับชำระเงินสดแล้ว', color: 'green' },
    { value: 'รับชำระโอนเงินแล้ว', color: 'green' },
    { value: 'รับชำระ QR/บัตรแล้ว', color: 'green' },
    { value: 'รอตรวจสอบยอด', color: 'amber' },
    { value: 'ตัดสต็อกเรียบร้อยแล้ว', color: 'green' },
    { value: 'ยกเลิก', color: 'red' },
  ],
  PO: [
    { value: 'รออนุมัติ', color: 'amber' },
    { value: 'สั่งซื้อแล้ว', color: 'blue' },
    { value: 'รอรับสินค้าเข้าสต็อก', color: 'amber' },
    { value: 'รับสินค้าบางส่วน', color: 'amber' },
    { value: 'รับสินค้าครบแล้ว', color: 'green' },
    { value: 'จ่ายเงินสดแล้ว', color: 'green' },
    { value: 'โอนจ่ายแล้ว', color: 'green' },
    { value: 'ยกเลิก', color: 'red' },
  ],
  RI: [
    { value: 'รอตรวจรับสินค้า', color: 'amber' },
    { value: 'รับเข้าสต็อกแล้ว (ล็อก)', color: 'green' },
    { value: 'รับของแล้ว (รอจ่ายเงิน)', color: 'amber' },
    { value: 'รับของ+จ่ายเงินสดแล้ว', color: 'green' },
    { value: 'รับของ+โอนจ่ายแล้ว', color: 'green' },
    { value: 'ยกเลิก', color: 'red' },
  ],
  EXP: [
    { value: 'รอจ่ายเงิน', color: 'amber' },
    { value: 'บันทึกแล้ว', color: 'blue' },
    { value: 'จ่ายบางส่วน', color: 'amber' },
    { value: 'จ่ายเงินสดแล้ว', color: 'green' },
    { value: 'โอนจ่ายแล้ว', color: 'green' },
    { value: 'จ่ายเงินครบแล้ว', color: 'green' },
    { value: 'ยกเลิก', color: 'red' },
  ],
  PAY: [
    { value: 'รอจ่ายเงิน', color: 'amber' },
    { value: 'บันทึกแล้ว', color: 'blue' },
    { value: 'จ่ายบางส่วน', color: 'amber' },
    { value: 'จ่ายเงินสดแล้ว', color: 'green' },
    { value: 'โอนจ่ายแล้ว', color: 'green' },
    { value: 'จ่ายเงินครบแล้ว', color: 'green' },
    { value: 'ยกเลิก', color: 'red' },
  ],
};

// Product & Stock Counting Status Presets (ปรับสถานะและระบบการนับสต็อกในช่องเดียว)
const PRODUCT_STATUS_OPTIONS = [
  { value: 'พร้อมขาย', color: 'green' },
  { value: 'ตรวจนับแล้ว (สต็อกตรง)', color: 'blue' },
  { value: 'รอตรวจนับสต็อก', color: 'amber' },
  { value: 'รอสั่งซื้อเพิ่ม', color: 'amber' },
  { value: 'พักการขาย / ปิดใช้งาน', color: 'red' },
];

let docStatusFilter = 'ALL';
let inventoryStatusFilter = 'ALL';

function isDocCancelled(doc) {
  return String(doc?.status || '').includes('ยกเลิก');
}

function getDefaultDocStatus(docType) {
  if (docType === 'RE') return 'รับชำระเงินแล้ว (ล็อก)';
  if (docType === 'CS') return 'ขายสดรับเงินแล้ว (ล็อก)';
  if (docType === 'RI') return 'รอตรวจรับสินค้า'; // ต้องกดรับเข้าแล้วเท่านั้นถึงจะนำเข้านับสต็อก
  if (docType === 'QT') return 'รออนุมัติ';
  if (docType === 'BL') return 'วางบิลแล้ว';
  if (docType === 'PO') return 'สั่งซื้อแล้ว';
  if (docType === 'EXP' || docType === 'PAY') return 'บันทึกแล้ว';
  return 'บันทึกแล้ว';
}

function getStatusColor(docType, statusText) {
  const s = String(statusText || '');
  if (s.includes('ยกเลิก') || s.includes('ไม่อนุมัติ') || s.includes('ปิดใช้งาน')) return 'red';
  const opts = DOC_STATUS_OPTIONS[docType] || [];
  const found = opts.find((o) => o.value === s);
  if (found) return found.color;
  if (s.includes('รอ') || s.includes('บางส่วน')) return 'amber';
  if (
    s.includes('แล้ว') &&
    (s.includes('ชำระ') ||
      s.includes('รับ') ||
      s.includes('จ่าย') ||
      s.includes('อนุมัติ') ||
      s.includes('โอน') ||
      s.includes('ครบ') ||
      s.includes('เก็บ') ||
      s.includes('ตัดสต็อก') ||
      s.includes('มัดจำ'))
  ) {
    return 'green';
  }
  return 'blue';
}

function renderDocStatusControl(doc) {
  const currentStatus = doc.status || getDefaultDocStatus(doc.type);
  const color = getStatusColor(doc.type, currentStatus);
  const lockedForCurrentUser = doc.locked && !isBoss();

  if (lockedForCurrentUser) {
    const stockBadge =
      doc.stockApplied && (doc.type === 'BL' || doc.type === 'RE' || doc.type === 'CS')
        ? `<div class="text-[10px] text-emerald-700 mt-0.5">📦 ตัดสต็อกแล้ว${doc.stockInheritedFrom ? ` (ตาม ${esc(doc.stockInheritedFrom)})` : ''}</div>`
        : doc.stockApplied && doc.type === 'RI'
        ? `<div class="text-[10px] text-emerald-700 mt-0.5">📦 รับเข้าสต็อกแล้ว</div>`
        : '';
    return `<div class="inline-flex flex-col items-center">
      <span class="badge badge-${esc(color)}" title="เอกสารถูกล็อกแล้ว เฉพาะ BOSS เท่านั้นที่เปลี่ยนสถานะได้">
        <i class="fa-solid fa-lock"></i> ${esc(currentStatus)}
      </span>
      ${stockBadge}
    </div>`;
  }

  const presetOpts = DOC_STATUS_OPTIONS[doc.type] || [{ value: currentStatus, color }];
  const hasCurrent = presetOpts.some((o) => o.value === currentStatus);
  const allOpts = hasCurrent ? presetOpts : [{ value: currentStatus, color }, ...presetOpts];

  // Quick workflow & stock actions embedded inside the same single dropdown (แสดงตามสิทธิ์)
  const quickActions = [];
  if (doc.type === 'QT') {
    if (canAccessPage('BL')) quickActions.push({ value: 'ACTION:CONVERT_BL', label: '➔ สร้างใบวางบิล (BL)' });
    if (canAccessPage('RE')) quickActions.push({ value: 'ACTION:CONVERT_RE', label: '➔ รับชำระและออกใบเสร็จ (RE)' });
  } else if (doc.type === 'BL') {
    if (canAccessPage('RE')) quickActions.push({ value: 'ACTION:CONVERT_RE', label: '➔ รับชำระเงินและออกใบเสร็จ (RE)' });
  } else if (doc.type === 'PO') {
    if (canAccessPage('RI')) quickActions.push({ value: 'ACTION:CONVERT_RI', label: '➔ รับสินค้าเข้าสต็อก (RI)' });
  }

  if (doc.type === 'BL' || doc.type === 'RE' || doc.type === 'CS') {
    if (doc.stockApplied) {
      quickActions.push({ value: 'ACTION:STOCK_REVERT', label: '↩️ คืนยอดสต็อก (ยังไม่ตัดสต็อก)' });
    } else if (!isDocCancelled(doc)) {
      quickActions.push({ value: 'ACTION:STOCK_APPLY', label: '📦 ตัดสต็อกสินค้าทันที' });
    }
  } else if (doc.type === 'RI') {
    if (doc.stockApplied) {
      quickActions.push({ value: 'ACTION:STOCK_REVERT', label: '↩️ ยกเลิกการรับเข้าสต็อก (ลบยอดออก)' });
    } else if (!isDocCancelled(doc)) {
      quickActions.push({ value: 'ACTION:STOCK_APPLY', label: '📦 บวกรับสินค้าเข้าสต็อกทันที' });
    }
  }

  const stockSubNote =
    doc.type === 'BL' || doc.type === 'RE' || doc.type === 'CS'
      ? doc.stockApplied
        ? `<div class="text-[10px] text-emerald-700 font-medium mt-0.5">📦 ตัดสต็อกแล้ว${doc.stockInheritedFrom ? ` (ตาม ${esc(doc.stockInheritedFrom)})` : ''}</div>`
        : `<div class="text-[10px] text-amber-600 font-medium mt-0.5">⏳ ยังไม่ตัดสต็อก</div>`
      : doc.type === 'RI'
      ? doc.stockApplied
        ? `<div class="text-[10px] text-emerald-700 font-medium mt-0.5">📦 รับเข้าสต็อกแล้ว</div>`
        : `<div class="text-[10px] text-amber-600 font-medium mt-0.5">⏳ ยังไม่รับเข้าสต็อก</div>`
      : '';

  return `
    <div class="inline-flex flex-col items-center" onclick="event.stopPropagation()">
      <div class="inline-flex items-center gap-1">
        ${doc.locked ? `<i class="fa-solid fa-lock text-[11px] text-slate-400" title="เอกสารถูกล็อกสำหรับแอดมิน (BOSS ปรับสถานะได้)"></i>` : ''}
        <select onchange="handleDocStatusDropdownChange(${jsq(doc.id)}, this.value)"
                title="คลิกเพื่อปรับสถานะ รับ/ชำระเงิน หรือจัดการสต็อกในช่องเดียว"
                class="status-select status-select-${esc(color)}">
          <optgroup label="ปรับสถานะเอกสาร / รับ-ชำระเงิน" style="background:#fff;color:#475569;">
            ${allOpts
              .map(
                (o) =>
                  `<option value="${esc(o.value)}" ${esc(o.value === currentStatus ? 'selected' : '')} style="background:#fff;color:#0f172a;">${esc(o.value)}</option>`
              )
              .join('')}
          </optgroup>
          ${
            quickActions.length > 0
              ? `<optgroup label="การทำงานด่วน (ออกบิล / สต็อก)" style="background:#f8fafc;color:#0369a1;">
                  ${quickActions
                    .map((a) => `<option value="${esc(a.value)}" style="background:#f0f9ff;color:#0369a1;font-weight:600;">${esc(a.label)}</option>`)
                    .join('')}
                 </optgroup>`
              : ''
          }
        </select>
      </div>
      ${stockSubNote}
    </div>
  `;
}

function handleDocStatusDropdownChange(docId, selectedValue) {
  const doc = db.documents.find((d) => d.id === docId);
  if (!doc) return;

  if (selectedValue.startsWith('ACTION:')) {
    const action = selectedValue.replace('ACTION:', '');
    // Reset UI dropdown first before running action
    renderCurrentPage();
    if (action === 'CONVERT_BL') {
      convertDocument(docId, 'BL');
      return;
    }
    if (action === 'CONVERT_RE') {
      convertDocument(docId, 'RE');
      return;
    }
    if (action === 'CONVERT_RI') {
      convertDocument(docId, 'RI');
      return;
    }
    if (action === 'STOCK_APPLY' || action === 'STOCK_REVERT') {
      if (doc.locked && !isBoss()) {
        showToast('เอกสารนี้ถูกล็อกแล้ว เฉพาะ BOSS เท่านั้นที่ปรับยอดสต็อกของบิลนี้ได้', 'warning');
        return;
      }
      if (doc.type === 'RI' && action === 'STOCK_APPLY') {
        confirmReceiveStockFromRI(docId);
        return;
      }
      applyStockForDoc(doc, action === 'STOCK_APPLY' ? 'APPLY' : 'REVERT');
      saveDatabase();
      renderCurrentPage();
      const previewModal = document.getElementById('previewModal');
      if (previewModal && !previewModal.classList.contains('hidden') && previewingDocId === doc.id) {
        const statusContainer = document.getElementById('previewStatusContainer');
        if (statusContainer) statusContainer.innerHTML = renderDocStatusControl(doc);
      }
      showToast(
        action === 'STOCK_APPLY'
          ? `อัปเดตยอดสต็อกสำหรับ ${doc.docNo} เรียบร้อยแล้ว`
          : `ปรับคืนยอดสต็อกของ ${doc.docNo} เรียบร้อยแล้ว`,
        action === 'STOCK_APPLY' ? 'success' : 'warning'
      );
      return;
    }
  }

  changeDocumentStatus(docId, selectedValue);
}

// ============================================================================
// Product & Stock Counting Single-Cell Status Control
// ============================================================================
function getProductStatusMeta(p) {
  const statusText = p.stockStatus || 'พร้อมขาย';
  const found = PRODUCT_STATUS_OPTIONS.find((o) => o.value === statusText);
  const color = found ? found.color : statusText.includes('ปิดใช้งาน') ? 'red' : statusText.includes('รอ') ? 'amber' : 'green';
  const typeLabel =
    p.type === 'STOCK' ? 'นับสต็อก' : p.type === 'NON_STOCK' ? 'ไม่นับสต็อก' : 'บริการ/ค่าแรง';
  return { statusText, color, typeLabel };
}

function renderProductStatusControl(p) {
  const { statusText, color, typeLabel } = getProductStatusMeta(p);
  const currentVal = `STATUS:${statusText}`;
  const checkedInfo = p.lastStockCheckedAt
    ? `<div class="text-[10px] text-slate-400 mt-0.5">นับล่าสุด: ${esc(fmtDateThai(p.lastStockCheckedAt))} (${esc(p.lastStockCheckedBy || '-')})</div>`
    : `<div class="text-[10px] text-sky-700 font-medium mt-0.5">ระบบ: ${esc(typeLabel)}</div>`;

  return `
    <div class="inline-flex flex-col items-center" onclick="event.stopPropagation()">
      <select onchange="handleProductStatusChange(${jsq(p.id)}, this.value)"
              title="คลิกเพื่อปรับสถานะสินค้า ระบบการนับสต็อก หรือปรับยอดตรวจนับในช่องเดียว"
              class="status-select status-select-${esc(color)}">
        <optgroup label="สถานะสินค้า / การตรวจนับสต็อก" style="background:#fff;color:#475569;">
          ${PRODUCT_STATUS_OPTIONS.map(
            (o) =>
              `<option value="STATUS:${esc(o.value)}" ${`STATUS:${esc(o.value)}` === currentVal ? 'selected' : ''} style="background:#fff;color:#0f172a;">${esc(o.value)}</option>`
          ).join('')}
        </optgroup>
        <optgroup label="เปลี่ยนระบบการนับสต็อก (${esc(typeLabel)})" style="background:#f8fafc;color:#0369a1;">
          <option value="TYPE:STOCK" style="background:#f0f9ff;color:#0369a1;">${esc(p.type === 'STOCK' ? '✓ ' : '')}📦 สินค้านับสต็อก (ตัด/รับอัตโนมัติ)</option>
          <option value="TYPE:NON_STOCK" style="background:#f0f9ff;color:#0369a1;">${esc(p.type === 'NON_STOCK' ? '✓ ' : '')}📂 สินค้าไม่นับสต็อก</option>
          <option value="TYPE:SERVICE" style="background:#f0f9ff;color:#0369a1;">${esc(p.type === 'SERVICE' ? '✓ ' : '')}🔧 บริการ / ค่าแรง</option>
        </optgroup>
        ${
          p.type === 'STOCK'
            ? `<optgroup label="ตรวจนับ / ปรับยอดสต็อกด่วน" style="background:#ecfdf5;color:#15803d;">
                 <option value="ACTION:STOCK_COUNT" style="background:#ecfdf5;color:#15803d;font-weight:600;">📋 บันทึกยอดตรวจนับจริง...</option>
                 <option value="ACTION:STOCK_IN" style="background:#ecfdf5;color:#15803d;">➕ รับสินค้าเข้าสต็อกด่วน (+)</option>
                 <option value="ACTION:STOCK_OUT" style="background:#fef2f2;color:#b91c1c;">➖ เบิก/ตัดสต็อกด่วน (-)</option>
               </optgroup>`
            : ''
        }
      </select>
      ${checkedInfo}
    </div>
  `;
}

function handleProductStatusChange(prodId, selectedValue) {
  const p = db.products.find((x) => x.id === prodId);
  if (!p) return;
  const acc = getCurrentAccount();
  const todayIso = new Date().toISOString().slice(0, 10);

  if (selectedValue.startsWith('STATUS:')) {
    const newStatus = selectedValue.replace('STATUS:', '');
    p.stockStatus = newStatus;
    if (newStatus.includes('ตรวจนับแล้ว')) {
      p.lastStockCheckedAt = todayIso;
      p.lastStockCheckedBy = acc.name;
    }
    saveDatabase();
    renderCurrentPage();
    showToast(`ปรับสถานะ "${p.code}" เป็น "${newStatus}" แล้ว`, newStatus.includes('ปิดใช้งาน') ? 'warning' : 'success');
    return;
  }

  if (selectedValue.startsWith('TYPE:')) {
    const newType = selectedValue.replace('TYPE:', '');
    p.type = newType;
    const label = newType === 'STOCK' ? 'สินค้านับสต็อก' : newType === 'NON_STOCK' ? 'สินค้าไม่นับสต็อก' : 'บริการ / ค่าแรง';
    saveDatabase();
    renderCurrentPage();
    showToast(`เปลี่ยนระบบการนับสต็อก "${p.code}" เป็น "${label}" แล้ว`, 'success');
    return;
  }

  if (selectedValue === 'ACTION:STOCK_COUNT') {
    const input = prompt(`ตรวจนับสต็อกจริงของ "${p.code} — ${p.name}"\nยอดในระบบปัจจุบัน: ${p.qty} ${p.unit}\nกรอกจำนวนที่นับได้จริง:`, String(p.qty));
    if (input !== null && input.trim() !== '' && !isNaN(Number(input))) {
      const oldQty = Number(p.qty) || 0;
      const newQty = Math.max(0, Number(input));
      p.qty = newQty;
      p.stockStatus = 'ตรวจนับแล้ว (สต็อกตรง)';
      p.lastStockCheckedAt = todayIso;
      p.lastStockCheckedBy = acc.name;
      recordStockLog({
        product: p,
        actionType: 'ADJUST',
        qtyChange: newQty - oldQty,
        qtyBefore: oldQty,
        qtyAfter: newQty,
        note: `ปรับยอดจากการตรวจนับสต็อกจริง (${oldQty} ➔ ${newQty} ${p.unit})`,
      });
      saveDatabase();
      showToast(`บันทึกยอดตรวจนับ "${p.code}" = ${newQty} ${p.unit} เรียบร้อยแล้ว`, 'success');
    }
    renderCurrentPage();
    return;
  }

  if (selectedValue === 'ACTION:STOCK_IN') {
    const input = prompt(`รับสินค้าเข้าสต็อกด่วน "${p.code} — ${p.name}"\nยอดปัจจุบัน: ${p.qty} ${p.unit}\nกรอกจำนวนที่รับเพิ่ม (+):`, '1');
    if (input !== null && Number(input) > 0) {
      const addQty = Number(input);
      const oldQty = Number(p.qty) || 0;
      const newQty = oldQty + addQty;
      p.qty = newQty;
      p.stockStatus = 'พร้อมขาย';
      p.lastStockCheckedAt = todayIso;
      p.lastStockCheckedBy = acc.name;
      recordStockLog({
        product: p,
        actionType: 'IN',
        qtyChange: addQty,
        qtyBefore: oldQty,
        qtyAfter: newQty,
        note: `รับสินค้าเข้าสต็อกด่วน (+${addQty} ${p.unit})`,
      });
      saveDatabase();
      showToast(`รับสต็อก "${p.code}" เพิ่ม +${addQty} ${p.unit} (คงเหลือ ${newQty})`, 'success');
    }
    renderCurrentPage();
    return;
  }

  if (selectedValue === 'ACTION:STOCK_OUT') {
    const input = prompt(`เบิก/ตัดสต็อกด่วน "${p.code} — ${p.name}"\nยอดปัจจุบัน: ${p.qty} ${p.unit}\nกรอกจำนวนที่เบิกออก (-):`, '1');
    if (input !== null && Number(input) > 0) {
      const subQty = Number(input);
      const oldQty = Number(p.qty) || 0;
      const newQty = Math.max(0, oldQty - subQty);
      p.qty = newQty;
      p.lastStockCheckedAt = todayIso;
      p.lastStockCheckedBy = acc.name;
      recordStockLog({
        product: p,
        actionType: 'OUT',
        qtyChange: -subQty,
        qtyBefore: oldQty,
        qtyAfter: newQty,
        note: `เบิก/ตัดสต็อกด่วน (-${subQty} ${p.unit})`,
      });
      saveDatabase();
      showToast(`ตัดสต็อก "${p.code}" ออก -${subQty} ${p.unit} (คงเหลือ ${newQty})`, 'info');
    }
    renderCurrentPage();
    return;
  }
}

// ============================================================================
// Linked Document Discovery, Smart Stock Engine (BL/RE/CS/RI) & Status Sync
// ============================================================================
let editingSourceDocId = null;

function shouldDocApplyStock(doc) {
  if (!doc || isDocCancelled(doc)) return false;
  const s = String(doc.status || '');
  if (doc.type === 'BL') {
    // ตัดสต็อกทันทีเมื่อสถานะเป็น "วางบิลแล้ว" เป็นต้นไป (ยังไม่ตัดถ้ายังเป็น "รอวางบิล")
    return !s.includes('รอวางบิล');
  }
  if (doc.type === 'RE' || doc.type === 'CS') {
    return true;
  }
  if (doc.type === 'RI') {
    // ต้องกดรับเข้าแล้วเท่านั้นถึงจะเริ่มนำเข้านับสต็อก!
    return s.includes('รับเข้าสต็อกแล้ว') || s.includes('รับของแล้ว') || s.includes('รับของ+');
  }
  return false;
}

function findLinkedSourceDoc(doc, expectedTypes = null) {
  if (!doc) return null;
  if (doc.sourceDocId) {
    const byId = db.documents.find((d) => d.id === doc.sourceDocId);
    if (byId && (!expectedTypes || expectedTypes.includes(byId.type))) return byId;
  }
  const ref = String(doc.reference || '').trim();
  if (ref) {
    const byRef = db.documents.find(
      (d) =>
        d.id !== doc.id &&
        d.docNo &&
        ref.includes(d.docNo) &&
        (!expectedTypes || expectedTypes.includes(d.type))
    );
    if (byRef) return byRef;
  }
  return null;
}

function findLinkedChildDocs(parentDoc, expectedTypes = null) {
  if (!parentDoc) return [];
  return db.documents.filter((d) => {
    if (d.id === parentDoc.id) return false;
    if (expectedTypes && !expectedTypes.includes(d.type)) return false;
    const matchById = d.sourceDocId && d.sourceDocId === parentDoc.id;
    const matchByRef = parentDoc.docNo && String(d.reference || '').includes(parentDoc.docNo);
    return matchById || matchByRef;
  });
}

function findMatchingStockProduct(item) {
  if (!item) return null;
  const code = String(item.code || '').trim().toLowerCase();
  const name = String(item.name || '').trim().toLowerCase();
  if (code) {
    const byCode = db.products.find((p) => (p.code || '').trim().toLowerCase() === code && p.type === 'STOCK');
    if (byCode) return byCode;
  }
  if (name) {
    const byName = db.products.find((p) => (p.name || '').trim().toLowerCase() === name && p.type === 'STOCK');
    if (byName) return byName;
  }
  return null;
}

function deductProductStockItems(items, doc = null) {
  const meta = doc ? DOC_META[doc.type] || { titleTh: doc.type } : null;
  (items || []).forEach((it) => {
    const qty = Number(it.qty) || 0;
    if (qty <= 0) return;
    const prod = findMatchingStockProduct(it);
    if (prod) {
      const oldQty = Number(prod.qty) || 0;
      const newQty = Math.max(0, oldQty - qty);
      prod.qty = newQty;
      recordStockLog({
        product: prod,
        actionType: 'OUT',
        qtyChange: -qty,
        qtyBefore: oldQty,
        qtyAfter: newQty,
        doc,
        note: doc
          ? `ตัดสต็อกตาม${meta.titleTh} ${doc.docNo} (${doc.partyName || '-'}${doc.projectVehicle ? ' / ' + doc.projectVehicle : ''})`
          : 'ตัดสต็อกสินค้า',
      });
    }
  });
}

function restoreProductStockItems(items, doc = null) {
  const meta = doc ? DOC_META[doc.type] || { titleTh: doc.type } : null;
  (items || []).forEach((it) => {
    const qty = Number(it.qty) || 0;
    if (qty <= 0) return;
    const prod = findMatchingStockProduct(it);
    if (prod) {
      const oldQty = Number(prod.qty) || 0;
      const newQty = oldQty + qty;
      prod.qty = newQty;
      recordStockLog({
        product: prod,
        actionType: 'REVERT_IN',
        qtyChange: qty,
        qtyBefore: oldQty,
        qtyAfter: newQty,
        doc,
        note: doc
          ? `คืนยอดสต็อกจาก${meta.titleTh} ${doc.docNo} (ยกเลิก/แก้ไขเอกสาร)`
          : 'คืนยอดสต็อกสินค้า',
      });
    }
  });
}

function applyStockForDoc(doc, direction = 'APPLY') {
  if (!doc || !Array.isArray(doc.items)) return 'NONE';

  // 1) ใบวางบิล (BL): ตัดสต็อกเมื่อสถานะเป็น "วางบิลแล้ว" เป็นต้นไป
  if (doc.type === 'BL') {
    if (direction === 'APPLY' && !doc.stockApplied) {
      const activeChildRe = findLinkedChildDocs(doc, ['RE']).find(
        (re) => !isDocCancelled(re) && re.stockApplied && !re.stockInheritedFrom
      );
      if (activeChildRe) {
        doc.stockApplied = true;
        doc.stockInheritedFrom = activeChildRe.docNo;
        return 'INHERITED';
      }
      deductProductStockItems(doc.items, doc);
      doc.stockApplied = true;
      doc.stockInheritedFrom = null;
      // ป้องกันการตัดซ้ำหากมีใบเสร็จลูกที่เชื่อมอยู่
      findLinkedChildDocs(doc, ['RE']).forEach((re) => {
        if (!isDocCancelled(re) && !re.stockApplied) {
          re.stockApplied = true;
          re.stockInheritedFrom = doc.docNo;
        }
      });
      return 'DEDUCTED';
    } else if (direction === 'REVERT' && doc.stockApplied) {
      if (doc.stockInheritedFrom) {
        doc.stockApplied = false;
        doc.stockInheritedFrom = null;
        return 'CLEARED';
      }
      restoreProductStockItems(doc.items, doc);
      doc.stockApplied = false;
      doc.stockInheritedFrom = null;
      findLinkedChildDocs(doc, ['RE']).forEach((re) => {
        if (re.stockInheritedFrom === doc.docNo) {
          re.stockApplied = false;
          re.stockInheritedFrom = null;
        }
      });
      return 'REVERTED';
    }
    return 'NONE';
  }

  // 2) ใบเสร็จรับเงิน (RE) และ ขายสด (CS)
  if (doc.type === 'RE' || doc.type === 'CS') {
    if (direction === 'APPLY' && !doc.stockApplied) {
      if (doc.type === 'RE') {
        const parentBl = findLinkedSourceDoc(doc, ['BL']);
        if (parentBl && parentBl.stockApplied && !isDocCancelled(parentBl)) {
          // ใบวางบิลตัดสต็อกไปแล้ว ➔ ไม่ตัดซ้ำ!
          doc.stockApplied = true;
          doc.stockInheritedFrom = parentBl.docNo;
          return 'INHERITED';
        }
      }
      deductProductStockItems(doc.items, doc);
      doc.stockApplied = true;
      doc.stockInheritedFrom = null;
      if (doc.type === 'RE') {
        const parentBl = findLinkedSourceDoc(doc, ['BL']);
        if (parentBl && !parentBl.stockApplied && !isDocCancelled(parentBl)) {
          parentBl.stockApplied = true;
          parentBl.stockInheritedFrom = doc.docNo;
        }
      }
      return 'DEDUCTED';
    } else if (direction === 'REVERT' && doc.stockApplied) {
      if (doc.stockInheritedFrom) {
        const parentBl = findLinkedSourceDoc(doc, ['BL']);
        if (parentBl && parentBl.stockApplied && shouldDocApplyStock(parentBl)) {
          // สินค้ายังถูกใช้งานอยู่บนใบวางบิล (รอรับชำระใหม่) จึงยังไม่คืนเข้าคลังจนกว่าใบวางบิลจะยกเลิกด้วย
          doc.stockApplied = false;
          doc.stockInheritedFrom = null;
          return 'KEPT_BY_BL';
        }
      }
      restoreProductStockItems(doc.items, doc);
      doc.stockApplied = false;
      doc.stockInheritedFrom = null;
      if (doc.type === 'RE') {
        const parentBl = findLinkedSourceDoc(doc, ['BL']);
        if (parentBl && parentBl.stockInheritedFrom === doc.docNo) {
          parentBl.stockApplied = false;
          parentBl.stockInheritedFrom = null;
        }
      }
      return 'REVERTED';
    }
    return 'NONE';
  }

  // 3) ใบรับสินค้าเข้าสต็อก (RI) — เพิ่มจำนวนเข้าสต็อกทันที (และสร้างสินค้าใหม่ในคลังให้อัตโนมัติถ้ายังไม่มี!)
  if (doc.type === 'RI') {
    if (direction === 'APPLY' && !doc.stockApplied) {
      doc.items.forEach((it, idx) => {
        const qty = Number(it.qty) || 0;
        if (qty <= 0) return;
        const unitCost = Number(it.price) || Number(it.cost) || 0;
        let prod = findMatchingStockProduct(it);

        // ถ้ายังไม่มีสินค้านี้ในคลังสต็อก ➔ เพิ่มสินค้าเข้าคลังอัตโนมัติพร้อมจำนวนที่รับเข้า!
        if (!prod && (it.name || '').trim()) {
          const anyExisting = it.code
            ? db.products.find((p) => (p.code || '').trim().toLowerCase() === String(it.code).trim().toLowerCase())
            : null;
          if (!anyExisting) {
            const autoCode = (it.code || '').trim() || `RI-${Date.now().toString().slice(-4)}-${idx + 1}`;
            it.code = autoCode;
            prod = {
              id: `PROD_${Date.now()}_${idx}`,
              code: autoCode,
              name: it.name.trim(),
              type: 'STOCK',
              category: 'อะไหล่รับเข้าใหม่',
              unit: it.unit || 'Pcs.',
              cost: unitCost,
              price: unitCost > 0 ? Math.round(unitCost * 1.35) : 0,
              qty: 0,
              minQty: 1,
              stockStatus: 'พร้อมขาย',
            };
            db.products.unshift(prod);
          }
        }

        if (prod && prod.type === 'STOCK') {
          const oldQty = Number(prod.qty) || 0;
          const newQty = oldQty + qty;
          prod.qty = newQty;
          if (unitCost > 0) prod.cost = unitCost;
          recordStockLog({
            product: prod,
            actionType: 'IN',
            qtyChange: qty,
            qtyBefore: oldQty,
            qtyAfter: newQty,
            doc,
            note: `รับสินค้าเข้าสต็อกจากใบรับสินค้า ${doc.docNo} (${doc.partyName || '-'})${unitCost > 0 ? ` • ทุน ฿${fmtMoney(unitCost)}` : ''}`,
          });
        }
      });
      doc.stockApplied = true;
      return 'ADDED';
    } else if (direction === 'REVERT' && doc.stockApplied) {
      doc.items.forEach((it) => {
        const qty = Number(it.qty) || 0;
        if (qty <= 0) return;
        const prod = findMatchingStockProduct(it);
        if (prod) {
          const oldQty = Number(prod.qty) || 0;
          const newQty = Math.max(0, oldQty - qty);
          prod.qty = newQty;
          recordStockLog({
            product: prod,
            actionType: 'REVERT_OUT',
            qtyChange: -qty,
            qtyBefore: oldQty,
            qtyAfter: newQty,
            doc,
            note: `หักยอดสต็อกออกจากการยกเลิก/แก้ไขใบรับสินค้า ${doc.docNo}`,
          });
        }
      });
      doc.stockApplied = false;
      return 'REVERTED';
    }
    return 'NONE';
  }

  return 'NONE';
}

// เชื่อมโยงและซิงค์สถานะเอกสารต้นทาง-ปลายทางให้อัตโนมัติสอดคล้องต่อๆ กัน (QT ⇄ BL ⇄ RE และ PO ⇄ RI)
function syncLinkedDocumentStatuses(doc) {
  const syncNotes = [];
  if (!doc) return syncNotes;

  const setDocStatusWithNote = (targetDoc, newStatus) => {
    if (!targetDoc || targetDoc.status === newStatus) return;
    targetDoc.status = newStatus;
    syncNotes.push(`${targetDoc.docNo} ➔ "${newStatus}"`);
  };

  // --- Chain A: ใบวางบิล (BL) ⇄ ใบเสนอราคา (QT) & ใบเสร็จ (RE) ---
  if (doc.type === 'BL') {
    const parentQt = findLinkedSourceDoc(doc, ['QT']);
    const s = String(doc.status || '');
    if (parentQt && !isDocCancelled(parentQt)) {
      if (isDocCancelled(doc) || s.includes('รอวางบิล')) {
        const hasOtherActive = findLinkedChildDocs(parentQt, ['BL', 'RE']).some(
          (c) => c.id !== doc.id && !isDocCancelled(c) && !String(c.status || '').includes('รอวางบิล')
        );
        if (!hasOtherActive && parentQt.status === 'ดำเนินการแล้ว') {
          setDocStatusWithNote(parentQt, 'อนุมัติแล้ว');
        }
      } else {
        setDocStatusWithNote(parentQt, 'ดำเนินการแล้ว');
      }
    }

    // ถ้ามีใบเสร็จลูกที่รอตรวจสอบยอด และใบวางบิลถูกปรับเป็นเก็บเงินสด/โอนแล้ว
    findLinkedChildDocs(doc, ['RE']).forEach((childRe) => {
      if (isDocCancelled(childRe)) return;
      if (s === 'เก็บเงินสดแล้ว' && String(childRe.status || '').includes('รอตรวจสอบ')) {
        setDocStatusWithNote(childRe, 'รับชำระเงินสดแล้ว');
      } else if (s === 'โอนเงินชำระแล้ว' && String(childRe.status || '').includes('รอตรวจสอบ')) {
        setDocStatusWithNote(childRe, 'รับชำระโอนเงินแล้ว');
      }
    });
  }

  // --- Chain B: ใบเสร็จรับเงิน (RE) ⇄ ใบวางบิล (BL) ⇄ ใบเสนอราคา (QT) ---
  if (doc.type === 'RE') {
    const parentBl = findLinkedSourceDoc(doc, ['BL']);
    const directQt = findLinkedSourceDoc(doc, ['QT']);
    const parentQt = directQt || (parentBl ? findLinkedSourceDoc(parentBl, ['QT']) : null);
    const s = String(doc.status || '');
    const ref = String(doc.reference || '');

    if (parentBl && !isDocCancelled(parentBl)) {
      if (isDocCancelled(doc) || s.includes('รอตรวจสอบ')) {
        setDocStatusWithNote(parentBl, 'รอรับชำระ');
      } else if (s.includes('เงินสด') || ref.includes('เงินสด')) {
        setDocStatusWithNote(parentBl, 'เก็บเงินสดแล้ว');
      } else if (s.includes('โอน') || s.includes('QR') || s.includes('บัตร') || ref.includes('โอน')) {
        setDocStatusWithNote(parentBl, 'โอนเงินชำระแล้ว');
      } else {
        setDocStatusWithNote(parentBl, 'เก็บเงินครบแล้ว');
      }
      // ตรวจสอบให้แน่ใจว่า BL มีสถานะสต็อกสอดคล้อง
      if (shouldDocApplyStock(parentBl) && !parentBl.stockApplied && doc.stockApplied) {
        parentBl.stockApplied = true;
        parentBl.stockInheritedFrom = doc.docNo;
      }
    }

    if (parentQt && !isDocCancelled(parentQt)) {
      if (isDocCancelled(doc)) {
        const hasOtherActive = findLinkedChildDocs(parentQt, ['BL', 'RE']).some(
          (c) => c.id !== doc.id && !isDocCancelled(c) && !String(c.status || '').includes('รอวางบิล')
        );
        if (!hasOtherActive && parentQt.status === 'ดำเนินการแล้ว') {
          setDocStatusWithNote(parentQt, 'อนุมัติแล้ว');
        }
      } else {
        setDocStatusWithNote(parentQt, 'ดำเนินการแล้ว');
      }
    }
  }

  // --- Chain C: ใบรับสินค้าเข้าสต็อก (RI) ⇄ ใบสั่งซื้อ (PO) ---
  if (doc.type === 'RI') {
    const parentPo = findLinkedSourceDoc(doc, ['PO']);
    const s = String(doc.status || '');
    if (parentPo && !isDocCancelled(parentPo)) {
      if (isDocCancelled(doc) || s.includes('รอตรวจรับ')) {
        setDocStatusWithNote(parentPo, 'รอรับสินค้าเข้าสต็อก');
      } else if (s.includes('จ่ายเงินสด')) {
        setDocStatusWithNote(parentPo, 'จ่ายเงินสดแล้ว');
      } else if (s.includes('โอนจ่าย')) {
        setDocStatusWithNote(parentPo, 'โอนจ่ายแล้ว');
      } else {
        setDocStatusWithNote(parentPo, 'รับสินค้าครบแล้ว');
      }
    }
  }

  // --- Chain D: ใบสั่งซื้อ (PO) ⇄ ใบรับสินค้าเข้าสต็อก (RI) ---
  if (doc.type === 'PO') {
    const s = String(doc.status || '');
    findLinkedChildDocs(doc, ['RI']).forEach((childRi) => {
      if (isDocCancelled(childRi)) return;
      if (childRi.locked && !isBoss()) return;
      if (s === 'จ่ายเงินสดแล้ว' && !String(childRi.status || '').includes('จ่ายเงินสด')) {
        setDocStatusWithNote(childRi, 'รับของ+จ่ายเงินสดแล้ว');
      } else if (s === 'โอนจ่ายแล้ว' && !String(childRi.status || '').includes('โอนจ่าย')) {
        setDocStatusWithNote(childRi, 'รับของ+โอนจ่ายแล้ว');
      }
    });
  }

  return syncNotes;
}

function confirmReceiveStockFromRI(docId) {
  const doc = db.documents.find((d) => d.id === docId && d.type === 'RI');
  if (!doc) return;
  if (doc.stockApplied) {
    showToast(`ใบรับสินค้า ${doc.docNo} กดรับเข้าสต็อกไปแล้ว`, 'info');
    return;
  }
  changeDocumentStatus(docId, 'รับเข้าสต็อกแล้ว (ล็อก)');
}

function changeDocumentStatus(docId, newStatus) {
  const doc = db.documents.find((d) => d.id === docId);
  if (!doc) return;

  if (doc.locked && !isBoss()) {
    showToast('เอกสารนี้ถูกล็อกแล้ว เฉพาะ BOSS เท่านั้นที่ปรับสถานะได้', 'warning');
    renderCurrentPage();
    return;
  }

  doc.status = newStatus;
  const nowCancelled = isDocCancelled(doc);

  // 1) ปรับสต็อกอัตโนมัติตามสถานะใหม่ (BL วางบิลแล้วตัดสต็อก, RE/CS ตัดสต็อกไม่ซ้ำซ้อน, RI ต้องกดรับเข้าแล้วเท่านั้นจึงนำเข้านับสต็อก)
  let stockNote = '';
  const wantStock = shouldDocApplyStock(doc);
  if (wantStock && !doc.stockApplied) {
    const res = applyStockForDoc(doc, 'APPLY');
    if (res === 'DEDUCTED') stockNote = ' | 📦 ตัดสต็อกสินค้าอัตโนมัติแล้ว';
    else if (res === 'ADDED') stockNote = ' | 📦 รับเข้าและเริ่มนับสต็อกแล้ว';
    else if (res === 'INHERITED') stockNote = ` | 📦 ใช้ยอดตัดสต็อกเดิมจาก ${doc.stockInheritedFrom}`;
  } else if (!wantStock && doc.stockApplied) {
    const res = applyStockForDoc(doc, 'REVERT');
    if (res === 'REVERTED') stockNote = ' | ↩️ คืนยอดสต็อกกลับคลังอัตโนมัติแล้ว';
    else if (res === 'KEPT_BY_BL') stockNote = ' | คงยอดตัดสต็อกไว้ตามใบวางบิล';
  }

  // ล็อกใบรับสินค้า (RI) ทันทีเมื่อกดรับเข้าสต็อกแล้ว (และปลดล็อกได้หาก BOSS ปรับกลับเป็นรอตรวจรับ)
  if (doc.type === 'RI') {
    doc.locked = wantStock ? true : false;
  }

  // 2) ซิงค์สถานะเอกสารต้นทาง-ปลายทางให้สอดคล้องต่อๆ กัน
  const syncNotes = syncLinkedDocumentStatuses(doc);
  const syncMsg = syncNotes.length > 0 ? ` | ซิงค์ต่อเนื่อง: ${syncNotes.join(', ')}` : '';

  saveDatabase();
  renderCurrentPage();

  // Refresh preview modal status dropdown & action buttons if currently previewing this doc
  const previewModal = document.getElementById('previewModal');
  if (previewModal && !previewModal.classList.contains('hidden') && previewingDocId === doc.id) {
    openPreviewModal(doc.id);
  }

  showToast(`ปรับสถานะ ${doc.docNo} เป็น "${newStatus}" แล้ว${stockNote}${syncMsg}`, nowCancelled ? 'warning' : 'success');
}

// Initial Default State with Real LP CAR SERVICE Sample Data
function getInitialDatabase() {
  return {
    company: {
      nameTh: 'แอลพีคาร์เซอร์วิส',
      nameEn: 'LP CAR SERVICE',
      address: '165/10 หมู่1 ตำบลสันป่าเปา อำเภอสันทราย จังหวัดเชียงใหม่ 50210',
      taxId: '1560500007814',
      phone: '0817165223',
      qtNote: 'ใบเสนอราคานี้เป็นเพียงราคาประเมินเบื้องต้นเท่านั้น\nงานซ่อมรับประกันการติดตั้ง 30 วัน\nรับประกันอะไหล่ 60 วัน\nนับตั้งแต่วันที่ชำระเงิน',
      billNote: 'งานซ่อมรับประกันการติดตั้ง 30 วัน\nรับประกันอะไหล่ 60 วัน\nนับตั้งแต่วันที่ชำระเงิน',
      signatureText: 'Chp.',
    },
    // ไม่ฝังบัญชี/รหัสผ่านไว้ในซอร์สโค้ดบน GitHub เพื่อความปลอดภัยสูงสุด (ดึงบัญชีจริงจาก Google Sheets หลังยืนยันสิทธิ์)
    accounts: [],
    products: [],
    documents: [],
    stockLogs: [],
    contacts: [],
  };
}

// Global App Runtime State
let db = getInitialDatabase();
let currentAccountId = 'BOSS';
let currentPage = 'profit';
let editingDocId = null;
let editingDocType = 'QT';
let modalItems = [];
let previewingDocId = null;
let inventoryFilterTab = 'ALL';
let inventorySearchQuery = '';
const _nowForProfit = new Date();
let profitFilterStartDate = `${_nowForProfit.getFullYear()}-${String(_nowForProfit.getMonth() + 1).padStart(2, '0')}-01`;
let profitFilterEndDate = `${_nowForProfit.getFullYear()}-${String(_nowForProfit.getMonth() + 1).padStart(2, '0')}-${String(
  new Date(_nowForProfit.getFullYear(), _nowForProfit.getMonth() + 1, 0).getDate()
).padStart(2, '0')}`;

// ============================================================================
// Persistence (LocalStorage + Optional Local Node.js Server Sync)
// ============================================================================
const DEFAULT_CONTACT_CATEGORIES = [
  'ลูกค้าทั่วไป',
  'ลูกค้าประจำ / VIP',
  'นิติบุคคล / บริษัท / หจก.',
  'สถานประกอบการ / หน่วยงาน / ฟลีทรถ',
  'ร้านอะไหล่ / ผู้จำหน่าย',
  'โรงกลึง / ช่างนอก',
];

let contactCategoryFilter = 'ALL';
let contactSearchQuery = '';
let vehicleSearchQuery = '';

function getContactCategories() {
  if (!Array.isArray(db.contactCategories) || db.contactCategories.length === 0) {
    db.contactCategories = [...DEFAULT_CONTACT_CATEGORIES];
  }
  return db.contactCategories;
}

function getContactCategoryColor(cat) {
  const s = String(cat || '');
  if (s.includes('VIP') || s.includes('ประจำ')) return 'green';
  if (s.includes('นิติบุคคล') || s.includes('บริษัท') || s.includes('สถานประกอบการ') || s.includes('หน่วยงาน')) return 'blue';
  if (s.includes('ร้านอะไหล่') || s.includes('ผู้จำหน่าย')) return 'amber';
  if (s.includes('โรงกลึง') || s.includes('ช่างนอก')) return 'red';
  return 'slate';
}

function guessContactCategoryFromDoc(doc) {
  if (doc.contactCategory) return doc.contactCategory;
  if (doc.type === 'PO' || doc.type === 'RI') return 'ร้านอะไหล่ / ผู้จำหน่าย';
  if (doc.type === 'EXP') return 'โรงกลึง / ช่างนอก';
  if (doc.type === 'PAY') return 'สถานประกอบการ / หน่วยงาน / ฟลีทรถ';
  const name = String(doc.partyName || '');
  if (/บจก|หจก|บริษัท|สำนักงาน|โรงพยาบาล|โรงเรียน|อบต|เทศบาล|ห้างหุ้นส่วน/.test(name)) {
    return 'นิติบุคคล / บริษัท / หจก.';
  }
  return 'ลูกค้าทั่วไป';
}

function isGenericVehicleLabel(v) {
  const s = String(v || '').trim();
  return (
    !s ||
    s === '-' ||
    s === 'รายจ่ายส่วนกลางอู่' ||
    s === 'ขายสดหน้าร้าน / ค่าจ้างค่าแรง' ||
    s === 'สั่งอะไหล่กรองเข้าสต็อก' ||
    s === 'ส่งผ่านรถเหลือง'
  );
}

function ensureContactsDatabase() {
  if (!Array.isArray(db.contactCategories) || db.contactCategories.length === 0) {
    db.contactCategories = [...DEFAULT_CONTACT_CATEGORIES];
  }
  if (!Array.isArray(db.contacts)) {
    db.contacts = [];
    // ดึงรายชื่อลูกค้า/สถานประกอบการและรุ่นรถจากเอกสารเดิมที่มีอยู่มาสร้างทะเบียนประวัติอัตโนมัติ
    (db.documents || []).forEach((doc) => {
      const name = String(doc.partyName || '').trim();
      if (!name || name === 'ลูกค้าทั่วไป (ขายสดหน้าร้าน)') return;
      upsertContactFromDoc(doc, guessContactCategoryFromDoc(doc), true);
    });
  }
  // ตรวจสอบให้แน่ใจว่าหมวดหมู่ของลูกค้าทุกคนอยู่ใน list หมวดหมู่
  db.contacts.forEach((c) => {
    if (!c.category) c.category = 'ลูกค้าทั่วไป';
    if (!Array.isArray(c.vehicles)) c.vehicles = [];
    if (!db.contactCategories.includes(c.category)) {
      db.contactCategories.push(c.category);
    }
  });
}

function upsertContactFromDoc(doc, categoryOverride = null, silent = false) {
  const name = String(doc?.partyName || '').trim();
  if (!name || name === 'ลูกค้าทั่วไป (ขายสดหน้าร้าน)') return null;

  if (!Array.isArray(db.contacts)) db.contacts = [];
  const cat = categoryOverride || doc.contactCategory || guessContactCategoryFromDoc(doc);
  if (cat && !getContactCategories().includes(cat)) {
    db.contactCategories.push(cat);
  }

  let contact = db.contacts.find((c) => (c.name || '').trim().toLowerCase() === name.toLowerCase());
  const veh = String(doc.projectVehicle || '').trim();
  const todayIso = new Date().toISOString().slice(0, 10);

  if (contact) {
    if (categoryOverride) contact.category = categoryOverride;
    if (doc.partyPhone && doc.partyPhone.trim()) contact.phone = doc.partyPhone.trim();
    if (doc.partyAddress && doc.partyAddress.trim()) contact.address = doc.partyAddress.trim();
    if (!Array.isArray(contact.vehicles)) contact.vehicles = [];
    if (!isGenericVehicleLabel(veh) && !contact.vehicles.some((v) => v.trim().toLowerCase() === veh.toLowerCase())) {
      contact.vehicles.unshift(veh);
    }
    contact.updatedAt = todayIso;
  } else {
    contact = {
      id: `CNT_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name,
      category: cat,
      phone: String(doc.partyPhone || '').trim(),
      address: String(doc.partyAddress || '').trim(),
      taxId: '',
      notes: '',
      vehicles: !isGenericVehicleLabel(veh) ? [veh] : [],
      updatedAt: todayIso,
    };
    db.contacts.unshift(contact);
  }
  return contact;
}

// ============================================================================
// Stock Movement History / Stock Card Engine (ประวัติรับเข้า-ตัดออกสต็อก พร้อมวันที่และเวลา)
// ============================================================================
let stockLogTypeFilter = 'ALL';

function fmtDateTimeThai(isoTs) {
  if (!isoTs) return { dateStr: '-', timeStr: '-' };
  const d = new Date(isoTs);
  if (isNaN(d.getTime())) return { dateStr: String(isoTs), timeStr: '' };
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return { dateStr: `${dd}/${mm}/${yyyy}`, timeStr: `${hh}:${mi}:${ss}` };
}

function getStockLogActionMeta(actionType) {
  if (actionType === 'IN') return { label: 'รับเข้าสต็อก', badgeClass: 'badge-green', sign: '+', icon: 'fa-arrow-down' };
  if (actionType === 'OUT') return { label: 'ตัดสต็อกออก', badgeClass: 'badge-red', sign: '-', icon: 'fa-arrow-up' };
  if (actionType === 'REVERT_IN') return { label: 'คืนเข้าสต็อก', badgeClass: 'badge-blue', sign: '+', icon: 'fa-rotate-left' };
  if (actionType === 'REVERT_OUT') return { label: 'หักออก (แก้/ยกเลิกใบรับ)', badgeClass: 'badge-amber', sign: '-', icon: 'fa-rotate-right' };
  return { label: 'ปรับยอดตรวจนับ', badgeClass: 'badge-blue', sign: '', icon: 'fa-clipboard-check' };
}

function recordStockLog({ product, actionType, qtyChange, qtyBefore, qtyAfter, doc = null, note = '', timestampOverride = null, byNameOverride = null }) {
  if (!product) return null;
  if (!Array.isArray(db.stockLogs)) db.stockLogs = [];
  const acc = getCurrentAccount();
  const entry = {
    id: `SL_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: timestampOverride || new Date().toISOString(),
    actionType,
    productId: product.id,
    productCode: product.code || '',
    productName: product.name || '',
    unit: product.unit || 'Pcs.',
    qtyChange: Number(qtyChange) || 0,
    qtyBefore: Number(qtyBefore) || 0,
    qtyAfter: Number(qtyAfter) || 0,
    docId: doc?.id || null,
    docNo: doc?.docNo || '',
    docType: doc?.type || '',
    partyName: doc?.partyName || '',
    note: note || '',
    byName: byNameOverride || (acc ? `${acc.name} (${acc.fullName})` : 'ระบบ'),
  };
  db.stockLogs.unshift(entry);
  return entry;
}

function ensureStockLogsDatabase() {
  if (Array.isArray(db.stockLogs)) return;
  db.stockLogs = [];
  // สร้างประวัติเริ่มต้นจากเอกสารตัวอย่างที่มีการรับเข้า/ตัดสต็อกไว้แล้ว
  (db.documents || []).forEach((doc) => {
    if (!doc.stockApplied || doc.stockInheritedFrom) return;
    if (!['RI', 'BL', 'RE', 'CS'].includes(doc.type)) return;
    const isIn = doc.type === 'RI';
    const ts = `${doc.date || new Date().toISOString().slice(0, 10)}T09:30:00.000Z`;
    (doc.items || []).forEach((it) => {
      if (!it.code) return;
      const prod = (db.products || []).find((p) => p.code === it.code && p.type === 'STOCK');
      if (!prod) return;
      const qty = Number(it.qty) || 0;
      if (qty <= 0) return;
      const qtyAfter = Number(prod.qty) || 0;
      const qtyBefore = isIn ? Math.max(0, qtyAfter - qty) : qtyAfter + qty;
      const meta = DOC_META[doc.type] || { titleTh: doc.type };
      recordStockLog({
        product: prod,
        actionType: isIn ? 'IN' : 'OUT',
        qtyChange: isIn ? qty : -qty,
        qtyBefore,
        qtyAfter,
        doc,
        note: isIn
          ? `รับสินค้าเข้าสต็อกจาก${meta.titleTh} ${doc.docNo} (${doc.partyName})`
          : `ตัดสต็อกตาม${meta.titleTh} ${doc.docNo} (${doc.partyName})`,
        timestampOverride: ts,
        byNameOverride: doc.createdByName || doc.createdBy || 'ระบบ',
      });
    });
  });
}

function ensureAccountCredentials() {
  (db.accounts || []).forEach((acc) => {
    if (!acc.username) acc.username = String(acc.id || 'user').toLowerCase();
    if (!acc.email) acc.email = '';
    if (acc.password === undefined || acc.password === null) acc.password = '';
  });
}

// ============================================================================
// Loading Overlay (เท่าที่จำเป็น), Smooth Focus Helper & Google Sheets Sync
// ============================================================================
const GSHEET_CONFIG_KEY = 'LP_CAR_GSHEET_CONFIG_V1';
let remoteSaveTimer = null;
let remoteSaveInFlight = false;
let pendingRemoteSave = false;

let docSearchQuery = '';
let docDateFromFilter = '';
let docDateToFilter = '';

function showLoadingOverlay(title = 'กำลังประมวลผล...', sub = 'กรุณารอสักครู่') {
  const el = document.getElementById('globalLoadingOverlay');
  if (!el) return;
  const t = document.getElementById('globalLoadingTitle');
  const s = document.getElementById('globalLoadingSub');
  if (t) t.textContent = title;
  if (s) s.textContent = sub;
  el.classList.remove('hidden');
  el.classList.add('flex');
}

function hideLoadingOverlay() {
  const el = document.getElementById('globalLoadingOverlay');
  if (!el) return;
  el.classList.add('hidden');
  el.classList.remove('flex');
}

// รักษาโฟกัสและตำแหน่งเคอร์เซอร์ขณะพิมพ์ค้นหาให้ลื่นไหลไม่กระตุก
function renderWithPreservedFocus(inputId) {
  const el = document.getElementById(inputId);
  const start = el ? el.selectionStart : null;
  const end = el ? el.selectionEnd : null;
  renderCurrentPage();
  const nextEl = document.getElementById(inputId);
  if (nextEl) {
    nextEl.focus();
    if (start !== null && end !== null) {
      try {
        nextEl.setSelectionRange(start, end);
      } catch (_) {}
    }
  }
}

// URL หลักของ Google Apps Script Web App (LP Account) ที่ฝังไว้ในโปรแกรมเพื่อความเสถียรทุกเครื่อง
const DEFAULT_GOOGLE_SHEET_URL =
  'https://script.google.com/macros/s/AKfycbzWEeesZPMKQaAhZwvzoFkDywnISx9mrvfuOpy9DSixZYhGCFQgdg9dpk2aQ5UkgcGp4g/exec';

function getGoogleSheetConfig() {
  let localCfg = { url: '', autoSync: true, orgKey: '' };
  try {
    const raw = localStorage.getItem(GSHEET_CONFIG_KEY);
    if (raw) localCfg = { ...localCfg, ...JSON.parse(raw) };
  } catch (_) {}
  if (db && db.googleSheet && db.googleSheet.url && !localCfg.url) {
    localCfg.url = db.googleSheet.url;
    if (typeof db.googleSheet.autoSync === 'boolean') localCfg.autoSync = db.googleSheet.autoSync;
  }
  // หากยังไม่เคยตั้งค่า URL เอง ให้ใช้ URL หลักที่ฝังไว้ในแอปอัตโนมัติ (ใช้งานได้ทันทีทุกเครื่อง)
  if (!localCfg.url && DEFAULT_GOOGLE_SHEET_URL) {
    localCfg.url = DEFAULT_GOOGLE_SHEET_URL;
  }
  return localCfg;
}

function setGoogleSheetConfig(cfg) {
  const prev = getGoogleSheetConfig();
  const rawUrl = String(cfg.url !== undefined ? cfg.url : prev.url || '').trim();
  const rawOrgKey = String(cfg.orgKey !== undefined ? cfg.orgKey : prev.orgKey || '').trim();
  const clean = {
    url: rawUrl || DEFAULT_GOOGLE_SHEET_URL,
    autoSync: cfg.autoSync !== undefined ? Boolean(cfg.autoSync) : Boolean(prev.autoSync),
    orgKey: rawOrgKey,
  };
  try {
    localStorage.setItem(GSHEET_CONFIG_KEY, JSON.stringify(clean));
  } catch (_) {}
  if (db) {
    // ไม่เก็บ orgKey ลง db JSON ที่ซิงก์ออก เพื่อความปลอดภัย
    db.googleSheet = { url: clean.url, autoSync: clean.autoSync, lastSyncedAt: db.googleSheet?.lastSyncedAt || '' };
  }
  return clean;
}

const SESSION_TOKEN_KEY = 'LP_CAR_SERVICE_SESSION_TOKEN_V1';

function getSessionToken() {
  try {
    return String(localStorage.getItem(SESSION_TOKEN_KEY) || '').trim();
  } catch (_) {
    return '';
  }
}

function setSessionToken(token) {
  try {
    if (token) localStorage.setItem(SESSION_TOKEN_KEY, String(token).trim());
    else localStorage.removeItem(SESSION_TOKEN_KEY);
  } catch (_) {}
}

function buildGasGetUrl(baseUrl, action, orgKey = '') {
  const sep = baseUrl.includes('?') ? '&' : '?';
  const keyParam = orgKey ? `&key=${encodeURIComponent(orgKey)}` : '';
  const token = getSessionToken();
  const tokParam = token && action !== 'ping' ? `&token=${encodeURIComponent(token)}` : '';
  return `${baseUrl}${sep}action=${encodeURIComponent(action)}${keyParam}${tokParam}&t=${Date.now()}`;
}

function captureOrgKeyFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const keyFromUrl = (params.get('orgkey') || params.get('key') || '').trim();
    if (!keyFromUrl) return false;
    setGoogleSheetConfig({ orgKey: keyFromUrl });
    params.delete('orgkey');
    params.delete('key');
    const qs = params.toString();
    const cleanUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash || ''}`;
    if (window.history && window.history.replaceState) {
      window.history.replaceState({}, '', cleanUrl);
    }
    return true;
  } catch (_) {
    return false;
  }
}

function copyOrgInviteLink() {
  const keyInput = document.getElementById('gsheetOrgKeyInput');
  const urlInput = document.getElementById('gsheetUrlInput');
  const autoInput = document.getElementById('gsheetAutoSyncInput');
  const orgKey = (keyInput ? keyInput.value : getGoogleSheetConfig().orgKey || '').trim();
  if (keyInput) {
    setGoogleSheetConfig({
      url: urlInput?.value || getGoogleSheetConfig().url,
      autoSync: autoInput ? autoInput.checked : true,
      orgKey,
    });
  }
  const baseAppUrl = `${window.location.origin}${window.location.pathname}`;
  const inviteUrl = orgKey ? `${baseAppUrl}?orgkey=${encodeURIComponent(orgKey)}` : baseAppUrl;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(inviteUrl).then(
      () =>
        showToast(
          orgKey
            ? 'คัดลอกลิงก์เชิญพนักงาน (พร้อมรหัสองค์กร) แล้ว! ส่งเข้ากลุ่มไลน์อู่ให้พนักงานกดครั้งเดียวได้เลย'
            : 'คัดลอกลิงก์เข้าใช้งานโปรแกรมแล้ว!',
          'success'
        ),
      () => prompt('คัดลอกลิงก์เชิญพนักงาน:', inviteUrl)
    );
  } else {
    prompt('คัดลอกลิงก์เชิญพนักงาน:', inviteUrl);
  }
}

function setTopBarSyncSpinning(spinning) {
  const icon = document.getElementById('topBarSyncIcon');
  if (!icon) return;
  if (spinning) icon.classList.add('fa-spin');
  else icon.classList.remove('fa-spin');
}

// ในเครื่องยังไม่มีข้อมูลธุรกิจเลย (เช่น เพิ่งเปิดเครื่องใหม่ หรือดึงข้อมูลไม่สำเร็จ) — ห้ามถือว่าเป็นข้อมูลล่าสุด
function isLocalDbEmpty() {
  return (
    !db ||
    ((db.documents || []).length === 0 && (db.products || []).length === 0 && (db.contacts || []).length === 0)
  );
}

// เซสชันใช้ไม่ได้ (หมดอายุ / ระบบอัปเดตความปลอดภัย / ถูกยกเลิกสิทธิ์) -> พากลับหน้าเข้าสู่ระบบเสมอ
function forceRelogin(message) {
  clearActiveTabSession();
  setSessionToken('');
  if (remoteSaveTimer) clearTimeout(remoteSaveTimer);
  updateSyncIndicator(false, 'กรุณาเข้าสู่ระบบใหม่');
  const shell = document.getElementById('appShell');
  const wasInApp = shell && !shell.classList.contains('hidden');
  shell?.classList.add('hidden');
  document.getElementById('loginScreen')?.classList.remove('hidden');
  if (typeof applyRememberedUsernameToLoginForm === 'function') applyRememberedUsernameToLoginForm();
  if (wasInApp) {
    showToast(message || 'เซสชันหมดอายุหรือระบบอัปเดตความปลอดภัย กรุณาเข้าสู่ระบบใหม่อีกครั้ง', 'warning');
  }
}

async function syncPullFromGoogleSheets(showModal = false) {
  const cfg = getGoogleSheetConfig();
  if (!cfg.url) return { ok: false, reason: 'NO_URL' };

  setTopBarSyncSpinning(true);
  if (showModal) showLoadingOverlay('กำลังดึงข้อมูลล่าสุดจาก Google Sheets...', 'กำลังอัปเดตเอกสาร สต็อก และประวัติลูกค้า');
  try {
    const res = await fetch(buildGasGetUrl(cfg.url, 'get', cfg.orgKey), { cache: 'no-store' });
    const json = await res.json();
    if (json && json.ok) {
      if (!json.empty && json.data && Array.isArray(json.data.documents)) {
        const remoteUpdated = json.updatedAt || json.data.meta?.updatedAt || '';
        const localUpdated = db?.meta?.updatedAt || '';
        // ถ้าเปิดกดดึงเอง, ในเครื่องยังว่างเปล่า หรือข้อมูลบน Google Sheets ใหม่กว่าในเครื่อง -> ใช้ข้อมูลจาก Google Sheets
        if (showModal || isLocalDbEmpty() || !localUpdated || remoteUpdated >= localUpdated) {
          db = json.data;
          db.googleSheet = { url: cfg.url, autoSync: cfg.autoSync, lastSyncedAt: new Date().toISOString() };
          ensureAccountCredentials();
          ensureContactsDatabase();
          ensureStockLogsDatabase();
          localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
          // อัปเดตไฟล์ local server ด้วยถ้าเปิดอยู่
          fetch('/api/db', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(db),
          }).catch(() => {});
        }
        updateSyncIndicator(true, 'ซิงก์ Google Sheets แล้ว ✓');
        if (showModal) {
          updateAccountUI();
          renderCurrentPage();
          showToast(`ดึงข้อมูลล่าสุดจาก Google Sheets (${json.spreadsheetName || 'สำเร็จ'}) แล้ว!`, 'success');
        }
        return { ok: true, empty: false, spreadsheetName: json.spreadsheetName };
      }
      updateSyncIndicator(true, 'Google Sheets พร้อมรับข้อมูล');
      if (showModal) showToast('Google Sheets ยังว่างอยู่ — กดปุ่ม "อัปโหลดข้อมูลขึ้น Google Sheets" ได้เลย', 'info');
      return { ok: true, empty: true, spreadsheetName: json.spreadsheetName };
    }
    if (json && json.needOrgKey) {
      revealLoginOrgKeyField();
      updateSyncIndicator(false, 'ต้องใช้รหัสเชื่อมต่อองค์กร');
      if (showModal) showToast(json.error || 'กรุณาใส่รหัสเชื่อมต่อองค์กร (Org Key)', 'warning');
      return { ok: false, needOrgKey: true, error: json.error };
    }
    if (json && json.needLogin) {
      forceRelogin(json.error);
      return { ok: false, needLogin: true, error: json.error };
    }
    throw new Error(json?.error || 'ไม่สามารถอ่านข้อมูลจาก Google Sheets ได้');
  } catch (err) {
    console.warn('Google Sheets pull error:', err);
    updateSyncIndicator(false, 'ซิงก์ Google Sheets ไม่สำเร็จ');
    if (showModal) showToast(`ดึงข้อมูล Google Sheets ไม่สำเร็จ: ${err.message}`, 'error');
    return { ok: false, error: err.message };
  } finally {
    setTopBarSyncSpinning(false);
    if (showModal) hideLoadingOverlay();
  }
}

function applyUploadedDriveImages(uploadedImages) {
  if (!uploadedImages || typeof uploadedImages !== 'object') return false;
  let changed = false;
  Object.keys(uploadedImages).forEach((prodId) => {
    const info = uploadedImages[prodId];
    if (!info || !info.imageUrl) return;
    const prod = (db.products || []).find((p) => p.id === prodId);
    if (prod) {
      prod.image = info.imageUrl;
      prod.driveUrl = info.driveViewUrl || info.imageUrl;
      changed = true;
    }
  });
  if (changed) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    fetch('/api/db', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(db),
    }).catch(() => {});
  }
  return changed;
}

async function syncPushToGoogleSheets(showModal = false, options = {}) {
  const cfg = getGoogleSheetConfig();
  if (!cfg.url) return { ok: false, reason: 'NO_URL' };

  const forceRebuild = Boolean(options && options.forceRebuild);
  setTopBarSyncSpinning(true);
  updateSyncIndicator(true, 'กำลังอัปโหลดขึ้น Google Sheets...');
  if (showModal) {
    showLoadingOverlay(
      forceRebuild ? 'กำลังจัดระเบียบและอัปโหลดฐานข้อมูลทั้ง 16 หมวด...' : 'กำลังอัปโหลดข้อมูลขึ้น Google Sheets...',
      forceRebuild
        ? 'กำลังสร้างตาราง สีแท็บ Dropdown อัปโหลดรูปขึ้น Google Drive และบันทึกข้อมูลทุกหมวด'
        : 'กำลังซิงก์แบบเร็ว (อัปเดตเฉพาะแท็บหมวดที่ข้อมูลเปลี่ยนแปลง)'
    );
  }
  try {
    // จำรหัสผ่านที่ส่งออกไปรอบนี้ไว้ เพื่อลบออกจากเครื่องหลังบันทึกสำเร็จ
    const sentPasswordMap = {};
    (db.accounts || []).forEach((a) => {
      sentPasswordMap[a.id] = a.password == null ? '' : String(a.password);
    });
    // ใช้ text/plain เพื่อเลี่ยง CORS Preflight บน Google Apps Script Web App
    const res = await fetch(cfg.url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'save', forceRebuild, orgKey: cfg.orgKey || '', sessionToken: getSessionToken(), data: db }),
    });
    const json = await res.json();
    if (json && json.ok) {
      scrubSentPasswords(sentPasswordMap);
      const upgradedImgs = applyUploadedDriveImages(json.uploadedImages);
      db.googleSheet = { ...cfg, lastSyncedAt: new Date().toISOString() };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
      const updatedCount = Array.isArray(json.updatedSections) ? json.updatedSections.length : null;
      const skippedCount = Array.isArray(json.skippedSections) ? json.skippedSections.length : null;
      const speedNote =
        updatedCount !== null
          ? ` (อัปเดต ${updatedCount} แท็บ${skippedCount ? `, ข้าม ${skippedCount} แท็บเดิม` : ''})`
          : '';
      updateSyncIndicator(true, 'ซิงก์ Google Sheets แล้ว ✓');
      if (showModal || upgradedImgs) {
        renderCurrentPage();
      }
      if (showModal) {
        showToast(`อัปโหลดข้อมูลขึ้น Google Sheets (${json.spreadsheetName || 'สำเร็จ'})${speedNote}`, 'success');
      } else if (upgradedImgs) {
        showToast('อัปโหลดรูปสินค้าขึ้น Google Drive และฝังลิงก์ลง Google Sheets เรียบร้อยแล้ว ✓', 'success');
      }
      return { ok: true, json };
    }
    if (json && json.needLogin) {
      forceRelogin(json.error);
      return { ok: false, needLogin: true, error: json.error };
    }
    if (json && json.emptyOverwriteBlocked) {
      // Apps Script ปฏิเสธการเขียนข้อมูลว่างทับ Sheet -> ดึงข้อมูลจริงจาก Sheet กลับมาแทน
      updateSyncIndicator(false, 'ข้อมูลในเครื่องไม่ครบ — กำลังดึงจาก Sheet');
      showToast('ข้อมูลในเครื่องยังไม่ครบ ระบบไม่บันทึกทับ Google Sheets และกำลังดึงข้อมูลล่าสุดกลับมาให้', 'warning');
      setTimeout(() => syncPullFromGoogleSheets(true), 0);
      return { ok: false, blocked: true, error: json.error };
    }
    throw new Error(json?.error || 'Google Apps Script ตอบกลับผิดพลาด');
  } catch (err) {
    console.warn('Google Sheets push error:', err);
    updateSyncIndicator(false, 'บันทึกในเครื่องแล้ว (รอซิงก์ Sheet)');
    if (showModal) showToast(`อัปโหลด Google Sheets ไม่สำเร็จ: ${err.message}`, 'error');
    return { ok: false, error: err.message };
  } finally {
    setTopBarSyncSpinning(false);
    if (showModal) hideLoadingOverlay();
  }
}

async function setupGoogleSheetDatabase() {
  const cfg = getGoogleSheetConfig();
  if (!cfg.url) {
    showToast('กรุณาวาง URL ของ Google Apps Script และกดบันทึกการเชื่อมต่อก่อน', 'warning');
    return;
  }
  if (
    !confirm(
      'สร้างและจัดระเบียบโครงสร้างฐานข้อมูลทั้ง 15 แท็บใน Google Sheets\n(พร้อมหัวตาราง สีแท็บแยกหมวด Dropdown และอัปโหลดข้อมูลปัจจุบันทั้งหมด)\n\nต้องการดำเนินการต่อหรือไม่?'
    )
  ) {
    return;
  }
  setTopBarSyncSpinning(true);
  showLoadingOverlay(
    'กำลังสร้างฐานข้อมูลแยกหมวดหมู่ 15 แท็บใน Google Sheets...',
    'กำลังจัดรูปแบบหัวตาราง สีแท็บ Dropdown ตรวจสอบข้อมูล และอัปโหลดข้อมูลทั้งหมด'
  );
  try {
    const res = await fetch(cfg.url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'setup', orgKey: cfg.orgKey || '', sessionToken: getSessionToken(), data: db }),
    });
    const json = await res.json();
    if (json && json.ok) {
      applyUploadedDriveImages(json.uploadedImages);
      db.googleSheet = { ...cfg, lastSyncedAt: new Date().toISOString() };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
      updateSyncIndicator(true, 'สร้างฐานข้อมูล 16 แท็บแล้ว ✓');
      renderCurrentPage();
      showToast(
        `สร้างและอัปโหลดฐานข้อมูลแยกหมวดหมู่ครบ ${json.totalSheets || 16} แท็บใน "${json.spreadsheetName || 'Google Sheets'}" เรียบร้อยแล้ว!`,
        'success'
      );
      return { ok: true, json };
    }
    throw new Error(json?.error || 'ไม่สามารถสร้างโครงสร้างแท็บได้');
  } catch (err) {
    showToast(`สร้างโครงสร้างไม่สำเร็จ: ${err.message}`, 'error');
    return { ok: false, error: err.message };
  } finally {
    setTopBarSyncSpinning(false);
    hideLoadingOverlay();
  }
}

async function validateGoogleSheetDatabase() {
  const cfg = getGoogleSheetConfig();
  if (!cfg.url) {
    showToast('กรุณาเชื่อมต่อ Google Sheets URL ก่อนตรวจสอบ', 'warning');
    return;
  }
  showLoadingOverlay('กำลังตรวจสอบความถูกต้องของฐานข้อมูลใน Google Sheets...', 'กำลังตรวจรหัสซ้ำ ราคาติดลบ และความครบถ้วนทุกหมวด');
  try {
    const res = await fetch(buildGasGetUrl(cfg.url, 'validate', cfg.orgKey), { cache: 'no-store' });
    const json = await res.json();
    if (json && json.ok) {
      if (json.valid) {
        const c = json.counts || {};
        showToast(
          `✅ ข้อมูลใน Google Sheets สมบูรณ์ 100%! (เอกสาร ${c.documents || 0} ใบ | สต็อก ${c.products || 0} | ลูกค้า ${c.contacts || 0} | ผู้ใช้ ${c.accounts || 0})`,
          'success'
        );
      } else {
        alert(
          `⚠️ พบจุดที่ควรตรวจสอบใน Google Sheets (${(json.issues || []).length} รายการ):\n\n- ${(json.issues || []).slice(0, 15).join('\n- ')}`
        );
      }
      return json;
    }
    throw new Error(json?.error || 'ตรวจสอบไม่สำเร็จ');
  } catch (err) {
    showToast(`ตรวจสอบไม่สำเร็จ: ${err.message}`, 'error');
    return { ok: false, error: err.message };
  } finally {
    hideLoadingOverlay();
  }
}

async function testGoogleSheetConnection() {
  const urlInput = document.getElementById('gsheetUrlInput');
  const autoInput = document.getElementById('gsheetAutoSyncInput');
  const keyInput = document.getElementById('gsheetOrgKeyInput');
  const url = (urlInput?.value || '').trim();
  const autoSync = autoInput ? autoInput.checked : true;
  const orgKey = (keyInput ? keyInput.value : getGoogleSheetConfig().orgKey || '').trim();

  if (!url || !url.startsWith('https://script.google.com/')) {
    showToast('กรุณาวาง URL ของ Google Apps Script Web App (ขึ้นต้นด้วย https://script.google.com/...)', 'warning');
    return;
  }

  setGoogleSheetConfig({ url, autoSync, orgKey });
  showLoadingOverlay('กำลังทดสอบเชื่อมต่อ Google Sheets...', 'กำลังตรวจสอบสิทธิ์ Apps Script Web App');
  try {
    const res = await fetch(buildGasGetUrl(url, 'ping', orgKey), { cache: 'no-store' });
    const json = await res.json();
    if (json && json.ok) {
      saveDatabase();
      renderCurrentPage();
      const ver = json.schemaVersion ? ` | Schema v${json.schemaVersion} (${json.categorizedTabs || 16} แท็บ)` : '';
      const lockNote = json.orgKeyProtected ? ' 🔐 ล็อก Org Key แล้ว' : '';
      showToast(`เชื่อมต่อสำเร็จ! ไฟล์ Google Sheet: "${json.spreadsheetName}"${ver}${lockNote}`, 'success');
    } else {
      throw new Error(json?.error || 'การตอบกลับไม่ถูกต้อง');
    }
  } catch (err) {
    showToast(`เชื่อมต่อไม่สำเร็จ: ${err.message} (ตรวจสอบว่า Deploy เป็น "ทุกคน / Anyone" และรหัส Org Key ตรงกัน)`, 'error');
  } finally {
    hideLoadingOverlay();
  }
}

async function manualSyncNow() {
  const cfg = getGoogleSheetConfig();
  if (cfg.url) {
    await syncPullFromGoogleSheets(true);
    return;
  }
  showLoadingOverlay('กำลังซิงก์ข้อมูลล่าสุด...', 'กำลังโหลดข้อมูลจากฐานข้อมูลกลาง');
  try {
    const res = await fetch('/api/db', { cache: 'no-store' });
    if (res.ok) {
      const serverData = await res.json();
      if (serverData && serverData.documents) {
        db = serverData;
        ensureAccountCredentials();
        ensureContactsDatabase();
        ensureStockLogsDatabase();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
        updateAccountUI();
        renderCurrentPage();
        showToast('ซิงก์ข้อมูลล่าสุดจากเซิร์ฟเวอร์เรียบร้อยแล้ว!', 'success');
        return;
      }
    }
    showToast('ข้อมูลในเครื่องเป็นเวอร์ชันล่าสุดแล้ว', 'info');
  } catch (_) {
    showToast('ทำงานในโหมดบันทึกในเครื่อง (ยังไม่ได้เชื่อม Google Sheets)', 'info');
  } finally {
    hideLoadingOverlay();
  }
}

async function flushRemoteSave() {
  if (remoteSaveInFlight) {
    pendingRemoteSave = true;
    return;
  }
  remoteSaveInFlight = true;
  pendingRemoteSave = false;
  try {
    // 1) Local Node.js Server (Google Drive folder)
    try {
      const res = await fetch('/api/db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(db),
      });
      if (res.ok) {
        updateSyncIndicator(true, 'บันทึกฐานข้อมูลเรียบร้อย ✓');
      }
    } catch (_) {
      // Standalone mode
    }

    // 2) Google Sheets Auto-Sync (Background, Non-blocking)
    const cfg = getGoogleSheetConfig();
    if (cfg.url && cfg.autoSync) {
      await syncPushToGoogleSheets(false);
    }
  } finally {
    remoteSaveInFlight = false;
    if (pendingRemoteSave) {
      flushRemoteSave();
    }
  }
}

async function loadDatabase() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      db = JSON.parse(saved);
    }
  } catch (e) {
    console.warn('Local storage read fallback:', e);
  }

  // 1) Try syncing from local Node server if running
  try {
    const res = await fetch('/api/db', { cache: 'no-store' });
    if (res.ok) {
      const serverData = await res.json();
      if (serverData && serverData.documents) {
        db = serverData;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
        updateSyncIndicator(true, 'ซิงก์ฐานข้อมูล: Google Drive');
      }
    }
  } catch (_) {
    updateSyncIndicator(true, 'บันทึกในเครื่องอัตโนมัติ');
  }

  ensureAccountCredentials();
  ensureContactsDatabase();
  ensureStockLogsDatabase();

  // 2) ดึงข้อมูลล่าสุดจาก Google Sheets อัตโนมัติตอนเปิดโปรแกรม (รอสูงสุด 4 วินาทีเพื่อเปิดแอปไว ไม่ค้างหากเน็ตช้า)
  const cfg = getGoogleSheetConfig();
  if (cfg.url) {
    const pullPromise = syncPullFromGoogleSheets(false).then((res) => {
      if (res && res.ok && !res.empty && currentAccountId) {
        updateAccountUI();
        renderCurrentPage();
      }
      return res;
    });
    await Promise.race([
      pullPromise,
      new Promise((resolve) => setTimeout(resolve, 4000)),
    ]);
  }
}

function saveDatabase() {
  const acc = getCurrentAccount();
  db.meta = {
    updatedAt: new Date().toISOString(),
    updatedBy: acc ? acc.name : 'SYSTEM',
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (e) {
    console.error('Failed saving to localStorage', e);
  }

  // Debounce background remote sync (300ms) เพื่อให้กดรัวๆ ได้ลื่นไหลไม่สะดุด
  if (remoteSaveTimer) clearTimeout(remoteSaveTimer);
  remoteSaveTimer = setTimeout(() => {
    flushRemoteSave();
  }, 300);
}

function updateSyncIndicator(ok, text) {
  const dot = document.getElementById('syncDot');
  const txt = document.getElementById('syncStatusText');
  if (dot) dot.className = `w-2 h-2 rounded-full inline-block ${ok ? 'bg-emerald-400' : 'bg-amber-400'}`;
  if (txt) txt.textContent = text;
}

// ============================================================================
// Formatting & Thai Baht Text Conversion
// ============================================================================
function fmtMoney(num) {
  const n = Number(num) || 0;
  return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDateThai(isoDate) {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function thaiBahtText(amount) {
  const num = Number(amount) || 0;
  if (num <= 0) return '(ศูนย์บาทถ้วน)';
  const txtNum = ['ศูนย์', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
  const txtDigit = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน', 'ล้าน'];

  function convertInt(str) {
    let res = '';
    const len = str.length;
    for (let i = 0; i < len; i++) {
      const n = parseInt(str.charAt(i), 10);
      const pos = len - i - 1;
      const modPos = pos % 6;
      if (n !== 0) {
        if (modPos === 0 && n === 1 && len > 1 && i > 0 && str.charAt(i - 1) !== '0') {
          res += 'เอ็ด';
        } else if (modPos === 1 && n === 2) {
          res += 'ยี่';
        } else if (modPos === 1 && n === 1) {
          res += '';
        } else {
          res += txtNum[n];
        }
        res += txtDigit[modPos];
      }
      if (pos > 0 && modPos === 0) {
        res += 'ล้าน';
      }
    }
    return res;
  }

  const fixed = num.toFixed(2).split('.');
  const bahtStr = fixed[0];
  const satangStr = fixed[1];

  let result = convertInt(bahtStr) + 'บาท';
  if (satangStr === '00') {
    result += 'ถ้วน';
  } else {
    result += convertInt(satangStr) + 'สตางค์';
  }
  return `(${result})`;
}

// ---------- ป้องกัน XSS: แปลงอักขระพิเศษก่อนแทรกข้อมูลที่ผู้ใช้พิมพ์ลงใน HTML ----------
// esc(): ใช้กับข้อความ/ค่าใน attribute ทั่วไป  |  jsq(): ใช้กับค่าที่อยู่ในสตริง JS ของ onclick="..."
const HTML_ESCAPE_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' };
function esc(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"'`]/g, (ch) => HTML_ESCAPE_MAP[ch]);
}
function jsq(value) {
  const s = value === null || value === undefined ? '' : String(value);
  return esc(JSON.stringify(s).replace(/</g, '\\u003c').replace(/>/g, '\\u003e'));
}

const MIN_PASSWORD_LENGTH = 6;

// ลบรหัสผ่านตัวจริงออกจากหน่วยความจำ/เครื่อง หลังส่งขึ้น Google Sheets สำเร็จแล้ว (Sheet เก็บเป็น Hash)
function scrubSentPasswords(sentPasswordMap) {
  if (!db || !Array.isArray(db.accounts) || !sentPasswordMap) return;
  db.accounts.forEach((acc) => {
    const sent = sentPasswordMap[acc.id];
    if (sent !== undefined && sent !== '***' && sent !== '' && acc.password === sent) {
      acc.password = '***';
    }
  });
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const el = document.createElement('div');
  const bg =
    type === 'success'
      ? 'bg-emerald-600'
      : type === 'warning'
      ? 'bg-amber-600'
      : type === 'error'
      ? 'bg-rose-600'
      : 'bg-sky-700';
  el.className = `${bg} text-white px-4 py-3 rounded-xl shadow-lg text-sm font-medium flex items-center gap-2.5 transition-all`;
  el.innerHTML = `<i class="fa-solid fa-circle-check"></i><span>${esc(message)}</span>`;
  container.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3400);
}

// ============================================================================
// Authentication, Device Remembering (by Username) & Role Management
// ============================================================================
const SESSION_USER_KEY = 'LP_SESSION_ACCOUNT_ID';
const DEVICE_ID_KEY = 'LP_DEVICE_ID';
const REMEMBERED_DEVICE_KEY = 'LP_REMEMBERED_DEVICE_USER';
const LAST_USERNAME_KEY = 'LP_LAST_USERNAME';

const ROLE_DEFINITIONS = {
  OWNER: {
    label: 'เจ้าของกิจการ',
    icon: '👑',
    badgeClass: 'badge-amber',
    description: 'สิทธิ์เต็มสูงสุด — ดูภาพรวม & รายงานได้ (สงวนเฉพาะเจ้าของกิจการ) เพิ่ม-ลบผู้ใช้ และปลดล็อกเอกสารได้ทั้งหมด',
    allowedPages: ['profit', 'daily-cash', 'CS', 'QT', 'BL', 'RE', 'PO', 'RI', 'EXP', 'PAY', 'inventory', 'contacts', 'vehicles', 'settings'],
    defaultPage: 'profit',
  },
  ADMIN: {
    label: 'แอดมิน / บัญชีหน้าร้าน',
    icon: '👤',
    badgeClass: 'badge-blue',
    description: 'ออกเอกสารขาออก-ขาเข้าและจัดการสต็อกได้ครบ (ห้ามดูภาพรวม & รายงาน และแก้บิลที่ล็อกแล้วไม่ได้)',
    allowedPages: ['CS', 'QT', 'BL', 'RE', 'PO', 'RI', 'EXP', 'PAY', 'inventory', 'contacts', 'vehicles', 'settings'],
    defaultPage: 'CS',
  },
  SALES: {
    label: 'ฝ่ายขาย / รับรถหน้าร้าน',
    icon: '🧾',
    badgeClass: 'badge-green',
    description: 'ออกเอกสารขายสด ใบเสนอราคา ใบวางบิล ใบเสร็จ ดูสต็อก ทะเบียนลูกค้า และประวัติรถ (ห้ามดูภาพรวม/รายงาน/จัดซื้อ)',
    allowedPages: ['CS', 'QT', 'BL', 'RE', 'inventory', 'contacts', 'vehicles', 'settings'],
    defaultPage: 'CS',
  },
  STOCK: {
    label: 'คลังอะไหล่ / สต็อก',
    icon: '📦',
    badgeClass: 'badge-slate',
    description: 'จัดการสต็อกสินค้า ใบสั่งซื้อ (PO) ใบรับสินค้าเข้าสต็อก (RI) ทะเบียนคู่ค้า และดูประวัติรถ (ห้ามดูภาพรวม/รายงาน)',
    allowedPages: ['PO', 'RI', 'inventory', 'contacts', 'vehicles', 'settings'],
    defaultPage: 'inventory',
  },
  TECHNICIAN: {
    label: 'ช่างซ่อม / ดูงานซ่อม',
    icon: '🔧',
    badgeClass: 'badge-slate',
    description: 'ดูประวัติรถตามทะเบียน ทะเบียนลูกค้า เช็คสต็อกอะไหล่ และดู/ทำใบเสนอราคา (ห้ามดูภาพรวม/รายงาน/การเงิน)',
    allowedPages: ['QT', 'inventory', 'contacts', 'vehicles', 'settings'],
    defaultPage: 'vehicles',
  },
};

function getRoleMeta(role) {
  return ROLE_DEFINITIONS[role] || ROLE_DEFINITIONS.ADMIN;
}

function getCurrentAccount() {
  return (db.accounts || []).find((a) => a.id === currentAccountId) || (db.accounts || [])[0] || null;
}

function isBoss() {
  return getCurrentAccount()?.role === 'OWNER';
}

function canAccessPage(page, acc = getCurrentAccount()) {
  if (!acc) return false;
  const meta = getRoleMeta(acc.role);
  return meta.allowedPages.includes(page);
}

// ตรวจสอบสิทธิ์การมองเห็นราคาทุน (เจ้าของกิจการ, แอดมิน, และคลังอะไหล่เห็นได้ | ฝ่ายขายและช่างซ่อมซ่อนราคาทุน)
function canSeeCost(acc = getCurrentAccount()) {
  if (!acc) return false;
  return acc.role === 'OWNER' || acc.role === 'ADMIN' || acc.role === 'STOCK';
}

function getDefaultLandingPage(acc = getCurrentAccount()) {
  const meta = getRoleMeta(acc?.role);
  return meta.defaultPage || 'CS';
}

function getOrCreateDeviceId() {
  let id = localStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    id = `DEV_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}

function getDeviceLabel() {
  const ua = navigator.userAgent || '';
  let os = 'Computer';
  if (/iPhone|iPad/i.test(ua)) os = 'iPhone/iPad';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/Windows/i.test(ua)) os = 'Windows PC';
  else if (/Macintosh|Mac OS/i.test(ua)) os = 'Mac';

  let browser = 'Browser';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/Chrome\//i.test(ua)) browser = 'Chrome';
  else if (/Safari\//i.test(ua)) browser = 'Safari';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';

  return `${os} (${browser})`;
}

function rememberDeviceForUser(account) {
  const deviceId = getOrCreateDeviceId();
  const nowIso = new Date().toISOString();
  localStorage.setItem(
    REMEMBERED_DEVICE_KEY,
    JSON.stringify({ username: account.username, deviceId, rememberedAt: nowIso })
  );
  localStorage.setItem(LAST_USERNAME_KEY, account.username);

  if (!Array.isArray(account.trustedDevices)) account.trustedDevices = [];
  const existing = account.trustedDevices.find((d) => d.deviceId === deviceId);
  if (existing) {
    existing.label = getDeviceLabel();
    existing.lastLoginAt = nowIso;
  } else {
    account.trustedDevices.push({
      deviceId,
      label: getDeviceLabel(),
      lastLoginAt: nowIso,
    });
  }
  saveDatabase();
}

function tryAutoLoginRememberedDevice() {
  try {
    const raw = localStorage.getItem(REMEMBERED_DEVICE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (!saved || !saved.username) return null;

    const deviceId = getOrCreateDeviceId();
    const matched = db.accounts.find(
      (a) => (a.username || '').toLowerCase() === String(saved.username).toLowerCase()
    );
    if (!matched) {
      localStorage.removeItem(REMEMBERED_DEVICE_KEY);
      return null;
    }

    // ตรวจสอบว่าเครื่องนี้ยังไม่ถูกเจ้าของกิจการสั่งล้างการจดจำ
    if (Array.isArray(matched.trustedDevices) && matched.trustedDevices.length > 0) {
      const trusted = matched.trustedDevices.find((d) => d.deviceId === deviceId);
      if (!trusted) {
        localStorage.removeItem(REMEMBERED_DEVICE_KEY);
        return null;
      }
      trusted.lastLoginAt = new Date().toISOString();
      saveDatabase();
    } else if (matched.devicesRevokedAt && saved.rememberedAt && saved.rememberedAt < matched.devicesRevokedAt) {
      localStorage.removeItem(REMEMBERED_DEVICE_KEY);
      return null;
    }

    return matched;
  } catch (e) {
    return null;
  }
}

function applyRememberedUsernameToLoginForm() {
  const lastUser = localStorage.getItem(LAST_USERNAME_KEY) || '';
  const userInput = document.getElementById('loginUsername');
  const forgetBtn = document.getElementById('btnForgetDeviceUser');
  if (userInput && lastUser && !userInput.value) {
    userInput.value = lastUser;
  }
  if (forgetBtn) {
    if (lastUser) forgetBtn.classList.remove('hidden');
    else forgetBtn.classList.add('hidden');
  }
}

function forgetRememberedDevice() {
  localStorage.removeItem(REMEMBERED_DEVICE_KEY);
  localStorage.removeItem(LAST_USERNAME_KEY);
  const userInput = document.getElementById('loginUsername');
  const passInput = document.getElementById('loginPassword');
  const forgetBtn = document.getElementById('btnForgetDeviceUser');
  if (userInput) userInput.value = '';
  if (passInput) passInput.value = '';
  if (forgetBtn) forgetBtn.classList.add('hidden');
  showToast('ล้างการจดจำชื่อผู้ใช้งานบนเครื่องนี้แล้ว', 'info');
}

function toggleLoginPasswordVisibility() {
  const input = document.getElementById('loginPassword');
  const icon = document.getElementById('loginEyeIcon');
  if (input.type === 'password') {
    input.type = 'text';
    icon.className = 'fa-solid fa-eye-slash';
  } else {
    input.type = 'password';
    icon.className = 'fa-solid fa-eye';
  }
}

const ACTIVE_TAB_SESSION_KEY = 'LP_CAR_SERVICE_ACTIVE_TAB_USER_V1';

function setActiveTabSession(accountId) {
  try {
    sessionStorage.setItem(SESSION_USER_KEY, accountId);
    // เก็บไว้ใน localStorage ด้วย เพื่อให้คลิกขวา "เปิดในแท็บใหม่ / หน้าต่างใหม่" ล็อกอินค้างให้อัตโนมัติ
    localStorage.setItem(ACTIVE_TAB_SESSION_KEY, accountId);
  } catch (_) {}
}

function clearActiveTabSession() {
  try {
    sessionStorage.removeItem(SESSION_USER_KEY);
    localStorage.removeItem(ACTIVE_TAB_SESSION_KEY);
  } catch (_) {}
}

function showLoginError(msg) {
  const errBox = document.getElementById('loginErrorBox');
  const errTxt = document.getElementById('loginErrorText');
  if (errTxt) errTxt.textContent = msg || 'ชื่อผู้ใช้งาน/อีเมล หรือรหัสผ่านไม่ถูกต้อง';
  if (errBox) errBox.classList.remove('hidden');
}

function revealLoginOrgKeyField() {
  const grp = document.getElementById('loginOrgKeyGroup');
  if (grp) grp.classList.remove('hidden');
}

async function handleLoginSubmit(event) {
  event.preventDefault();
  const userOrEmail = (document.getElementById('loginUsername').value || '').trim().toLowerCase();
  const pass = document.getElementById('loginPassword').value || '';
  const rememberChecked = document.getElementById('loginRememberDevice')?.checked ?? true;
  const orgKeyInputVal = (document.getElementById('loginOrgKey')?.value || '').trim();
  const cfg = getGoogleSheetConfig();
  const effectiveOrgKey = orgKeyInputVal || cfg.orgKey || '';

  const errBox = document.getElementById('loginErrorBox');
  if (errBox) errBox.classList.add('hidden');

  const submitBtn = document.getElementById('loginSubmitBtn');
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> กำลังตรวจสอบสิทธิ์...';
  }

  let matched = null;
  let serverLoginHandled = false;

  try {
    // 1) ตรวจสอบสิทธิ์กับ Google Sheets โดยตรง (ปลอดภัยสูงสุด + ออก Session Token + ซ่อนรหัสผ่านบัญชีอื่น)
    if (cfg.url) {
      try {
        const res = await fetch(cfg.url, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'login',
            orgKey: effectiveOrgKey,
            username: userOrEmail,
            password: pass,
          }),
        });
        const json = await res.json();
        if (json && json.ok && json.data && json.accountId) {
          serverLoginHandled = true;
          if (json.orgKey) {
            // เจ้าของกิจการเข้าได้โดยไม่ต้องกรอก Org Key -> เซิร์ฟเวอร์ส่ง Org Key มาให้เครื่องนี้จำไว้ใช้ซิงก์
            setGoogleSheetConfig({ orgKey: json.orgKey });
          } else if (orgKeyInputVal) {
            setGoogleSheetConfig({ orgKey: orgKeyInputVal });
          }
          if (json.sessionToken) setSessionToken(json.sessionToken);
          db = json.data;
          db.googleSheet = { url: cfg.url, autoSync: cfg.autoSync, lastSyncedAt: new Date().toISOString() };
          ensureAccountCredentials();
          ensureContactsDatabase();
          ensureStockLogsDatabase();
          localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
          matched = db.accounts.find((a) => a.id === json.accountId) || null;
          updateSyncIndicator(true, 'ซิงก์ Google Sheets แล้ว ✓');
        } else if (json && json.needOrgKey) {
          serverLoginHandled = true;
          revealLoginOrgKeyField();
          showLoginError(
            json.invalidCredentials
              ? 'ชื่อผู้ใช้/รหัสผ่านไม่ถูกต้อง หรือบัญชีนี้ต้องใช้ "รหัสเชื่อมต่อองค์กร" (เจ้าของกิจการเข้าได้ด้วยรหัสผ่านอย่างเดียว / พนักงานเปิดจากลิงก์เชิญในกลุ่มไลน์อู่)'
              : 'ระบบเปิดล็อกเฉพาะคนในองค์กร กรุณากรอก "รหัสเชื่อมต่อองค์กร" หรือเปิดจากลิงก์เชิญในกลุ่มไลน์อู่'
          );
          return;
        } else if (json && json.invalidCredentials) {
          serverLoginHandled = true;
          showLoginError('ชื่อผู้ใช้งาน/อีเมล หรือรหัสผ่านไม่ถูกต้อง');
          return;
        } else if (json && json.rateLimited) {
          serverLoginHandled = true;
          showLoginError(json.error || 'ใส่รหัสผิดหลายครั้งเกินไป กรุณารอ 15 นาทีแล้วลองใหม่');
          return;
        }
      } catch (_) {
        // ออฟไลน์หรือ Apps Script รุ่นเก่าที่ยังไม่มี action=login -> ตกไปใช้บัญชีที่ซิงก์ไว้ในเครื่องด้านล่าง
      }
    }

    // 2) Fallback: ตรวจกับบัญชีที่ซิงก์ไว้ในเครื่อง (ห้ามเทียบกับรหัสที่ถูกซ่อน '***')
    if (!serverLoginHandled) {
      matched = (db.accounts || []).find(
        (a) =>
          ((a.username || '').toLowerCase() === userOrEmail ||
            (a.email || '').toLowerCase() === userOrEmail ||
            (a.name || '').toLowerCase() === userOrEmail) &&
          String(a.password) !== '***' &&
          String(a.password) !== '' &&
          String(a.password) === String(pass)
      );
    }

    if (!matched) {
      showLoginError('ชื่อผู้ใช้งาน/อีเมล หรือรหัสผ่านไม่ถูกต้อง');
      return;
    }

    currentAccountId = matched.id;
    setActiveTabSession(matched.id);

    if (rememberChecked) {
      rememberDeviceForUser(matched);
    } else {
      localStorage.removeItem(REMEMBERED_DEVICE_KEY);
      localStorage.removeItem(LAST_USERNAME_KEY);
    }

    document.getElementById('loginScreen').classList.add('hidden');
    document.getElementById('appShell').classList.remove('hidden');

    updateAccountUI();
    applyDeepLinkAfterAuth(matched);
    const roleLabel = getRoleMeta(matched.role).label;
    showToast(
      `ยินดีต้อนรับ ${matched.name} (${roleLabel})${rememberChecked ? ' — จดจำเครื่องนี้แล้ว' : ''}`,
      'success'
    );
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> เข้าสู่ระบบ';
    }
  }
}

function logoutAccount() {
  clearActiveTabSession();
  setSessionToken('');
  localStorage.removeItem(REMEMBERED_DEVICE_KEY);
  document.getElementById('loginPassword').value = '';
  document.getElementById('appShell').classList.add('hidden');
  document.getElementById('loginScreen').classList.remove('hidden');
  applyRememberedUsernameToLoginForm();
  showToast('ออกจากระบบเรียบร้อยแล้ว', 'info');
}

function updateAccountUI() {
  const acc = getCurrentAccount();
  const roleMeta = getRoleMeta(acc.role);

  document.getElementById('sidebarUserAvatar').textContent = roleMeta.icon;
  document.getElementById('sidebarUserName').textContent = `${acc.name} (@${acc.username})`;
  document.getElementById('sidebarUserRoleBadge').textContent = roleMeta.label;

  const topUser = document.getElementById('topBarLoggedInUser');
  if (topUser) {
    topUser.textContent = `${acc.name} (${roleMeta.label})`;
  }

  // 1) หมวด "ภาพรวม & รายงาน" สงวนไว้ให้เฉพาะเจ้าของกิจการ (OWNER) เท่านั้น
  const reportsSection = document.getElementById('nav-section-reports');
  if (reportsSection) {
    reportsSection.style.display = isBoss() ? 'block' : 'none';
  }

  // 2) แสดง/ซ่อนเมนูตามตำแหน่งการเข้าถึงของแต่ละยูเซอร์
  const allNavPages = ['profit', 'daily-cash', 'CS', 'QT', 'BL', 'RE', 'PO', 'RI', 'EXP', 'PAY', 'inventory', 'contacts', 'vehicles', 'settings'];
  allNavPages.forEach((p) => {
    const btn = document.getElementById(`nav-${p}`);
    if (btn) {
      btn.style.display = canAccessPage(p, acc) ? 'flex' : 'none';
    }
  });

  // ซ่อนหัวข้อหมวดหมู่หากไม่มีสิทธิ์เข้าถึงเมนูใดเลยในหมวดนั้น
  const salesSec = document.getElementById('nav-section-sales');
  if (salesSec) {
    const hasSales = ['CS', 'QT', 'BL', 'RE'].some((p) => canAccessPage(p, acc));
    salesSec.style.display = hasSales ? 'block' : 'none';
  }
  const purchaseSec = document.getElementById('nav-section-purchase');
  if (purchaseSec) {
    const hasPurchase = ['PO', 'RI', 'EXP', 'PAY'].some((p) => canAccessPage(p, acc));
    purchaseSec.style.display = hasPurchase ? 'block' : 'none';
  }

  // 3) แสดง/ซ่อนปุ่มลัดด้านบนตามสิทธิ์
  const qCS = document.getElementById('quickBtnCS');
  const qQT = document.getElementById('quickBtnQT');
  const qRE = document.getElementById('quickBtnRE');
  if (qCS) qCS.style.display = canAccessPage('CS', acc) ? 'flex' : 'none';
  if (qQT) qQT.style.display = canAccessPage('QT', acc) ? 'flex' : 'none';
  if (qRE) qRE.style.display = canAccessPage('RE', acc) ? 'flex' : 'none';
}

function toggleMobileSidebar(open) {
  const sb = document.getElementById('sidebar');
  const bd = document.getElementById('sidebarBackdrop');
  if (open) {
    sb.classList.add('open');
    bd.classList.remove('hidden');
  } else {
    sb.classList.remove('open');
    bd.classList.add('hidden');
  }
}

// ============================================================================
// Navigation, Right-Click / Multi-Tab Routing & Page Routing
// ============================================================================
function isModifiedLinkClick(event) {
  if (!event) return false;
  return Boolean(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || (typeof event.button === 'number' && event.button !== 0));
}

function handleNavLinkClick(event, page) {
  if (isModifiedLinkClick(event)) return true; // ปล่อยให้เบราว์เซอร์เปิดแท็บใหม่/หน้าต่างใหม่ตามปกติ
  if (event && event.preventDefault) event.preventDefault();
  navigateTo(page);
  return false;
}

function handleQuickNewDocClick(event, docType) {
  if (isModifiedLinkClick(event)) return true;
  if (event && event.preventDefault) event.preventDefault();
  openDocModal(docType);
  return false;
}

function handleDocPreviewLinkClick(event, docId) {
  if (isModifiedLinkClick(event)) return true;
  if (event && event.preventDefault) event.preventDefault();
  openPreviewModal(docId);
  return false;
}

function syncUrlQueryForPage(page) {
  try {
    if (!window.history || !window.history.replaceState || !window.location) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('view') === 'doc') return;
    params.set('page', page);
    params.delete('new');
    params.delete('preview');
    const nextUrl = `${window.location.pathname}?${params.toString()}${window.location.hash || ''}`;
    window.history.replaceState({ page }, '', nextUrl);
  } catch (_) {}
}

function applyDeepLinkAfterAuth(acc) {
  let targetPage = getDefaultLandingPage(acc);
  let newDocType = '';
  let previewDocId = '';
  try {
    const params = new URLSearchParams(window.location.search);
    const reqPage = (params.get('page') || '').trim();
    newDocType = (params.get('new') || '').trim();
    previewDocId = (params.get('preview') || '').trim();
    if (reqPage && canAccessPage(reqPage, acc)) {
      targetPage = reqPage;
    } else if (newDocType && canAccessPage(newDocType, acc)) {
      targetPage = newDocType;
    }
  } catch (_) {}

  navigateTo(targetPage, { skipUrlSync: Boolean(newDocType || previewDocId) });

  if (newDocType && DOC_META[newDocType] && canAccessPage(newDocType, acc)) {
    setTimeout(() => openDocModal(newDocType), 50);
    syncUrlQueryForPage(targetPage);
  } else if (previewDocId) {
    const foundDoc = (db.documents || []).find((d) => d.id === previewDocId);
    if (foundDoc && canAccessPage(foundDoc.type, acc)) {
      setTimeout(() => openPreviewModal(previewDocId), 50);
    }
    syncUrlQueryForPage(targetPage);
  }
}

function navigateTo(page, opts = {}) {
  if (!canAccessPage(page)) {
    const isReportPage = page === 'profit' || page === 'daily-cash';
    showToast(
      isReportPage
        ? 'หมวด "ภาพรวม & รายงาน" สงวนไว้ให้เฉพาะระดับเจ้าของกิจการเท่านั้น'
        : 'ตำแหน่งผู้ใช้งานของคุณไม่มีสิทธิ์เข้าถึงเมนูนี้',
      'warning'
    );
    page = getDefaultLandingPage();
  }
  currentPage = page;
  docStatusFilter = 'ALL';
  docSearchQuery = '';
  docDateFromFilter = '';
  docDateToFilter = '';
  inventoryStatusFilter = 'ALL';
  toggleMobileSidebar(false);

  // Update active nav item
  document.querySelectorAll('.nav-item').forEach((btn) => btn.classList.remove('active'));
  const activeBtn = document.getElementById(`nav-${page}`);
  if (activeBtn) activeBtn.classList.add('active');

  if (!opts || !opts.skipUrlSync) {
    syncUrlQueryForPage(page);
  }

  renderCurrentPage();
}

function renderCurrentPage() {
  const main = document.getElementById('mainContent');
  const titleEl = document.getElementById('pageHeaderTitle');
  const subEl = document.getElementById('pageHeaderSubtitle');

  if (currentPage === 'profit') {
    titleEl.textContent = 'แดชบอร์ด & รีพอร์ตต้นทุน-กำไรสุทธิรายวัน (เฉพาะ BOSS)';
    subEl.textContent = 'คำนวณครบทั้ง ก.ทุนอะไหล่สต็อก + ข.ทุนซื้อสดหน้าร้าน + ค1.งานนอก/ค่าแรงรายคัน + ค2.รายจ่ายส่วนกลางอู่';
    renderProfitReportPage(main);
  } else if (currentPage === 'daily-cash') {
    titleEl.textContent = 'สรุปยอดรับเงินประจำวัน (สำหรับส่งยอดหน้าอู่)';
    subEl.textContent = 'สรุปรายการใบเสร็จรับเงินและรายการเคลื่อนไหวประจำวัน แยกตามผู้ทำรายการ';
    renderDailyCashPage(main);
  } else if (DOC_META[currentPage]) {
    const meta = DOC_META[currentPage];
    titleEl.textContent = `${meta.titleTh} (${meta.code})`;
    subEl.textContent = `จัดการเอกสาร${meta.titleTh} — คลิกเดียวส่งต่อเอกสาร พิมพ์ หรือส่งบิลออนไลน์ให้ลูกค้า`;
    renderDocumentListPage(main, currentPage);
  } else if (currentPage === 'inventory') {
    titleEl.textContent = 'รายการสินค้า อะไหล่ และบริการทั้งหมด';
    subEl.textContent = 'จัดการสต็อกอะไหล่ ราคาทุน ราคาขาย และนำเข้า/ส่งออกไฟล์ Excel (FlowAccount)';
    renderInventoryPage(main);
  } else if (currentPage === 'contacts') {
    titleEl.textContent = 'ทะเบียนประวัติลูกค้า / สถานประกอบการ & รุ่นรถ';
    subEl.textContent = 'จัดหมวดหมู่ลูกค้า บริษัท ร้านอะไหล่ และรุ่นรถ เพื่อดึงมาออกเอกสารได้ทันทีโดยไม่ต้องพิมพ์ใหม่';
    renderContactsPage(main);
  } else if (currentPage === 'vehicles') {
    titleEl.textContent = 'ประวัติการซ่อมตามทะเบียนรถ / ชื่องาน';
    subEl.textContent = 'ค้นหาประวัติการเสนอราคา วางบิล ใบเสร็จ และงานโรงกลึงแยกตามคันรถ';
    renderVehiclesHistoryPage(main);
  } else if (currentPage === 'settings') {
    titleEl.textContent = 'ตั้งค่าข้อมูลอู่ & จัดการผู้ใช้งานและตำแหน่งการเข้าถึง';
    subEl.textContent = 'ปรับแต่งหัวบิล เพิ่ม-ลบผู้ใช้งาน กำหนดตำแหน่งการเข้าถึง และจัดการการจดจำเครื่อง';
    renderSettingsPage(main);
  }
  renderPageGuide();
}

// ============================================================================
// คำอธิบาย / วิธีใช้งานประจำแต่ละหน้า
// - ทุกตำแหน่งอ่านได้ แต่แก้ไขได้เฉพาะเจ้าของกิจการ (OWNER)
// - เก็บใน db.company['guide_<หน้า>'] และซิงก์ลงแท็บ 13_ตั้งค่าอู่ ใน Google Sheets
//   (Apps Script บังคับซ้ำที่ฝั่งเซิร์ฟเวอร์: พนักงานส่งข้อความคำอธิบายมาแก้ไม่ได้)
// ============================================================================
const PAGE_GUIDE_MAX_LEN = 5000;
const PAGE_GUIDE_EMPTY = '__NONE__'; // เจ้าของตั้งใจลบคำอธิบายหน้านี้ (ไม่ใช้ข้อความตั้งต้น)
const PAGE_GUIDE_COLLAPSE_KEY = 'LP_PAGE_GUIDE_COLLAPSED';
let pageGuideEditing = null;

const DEFAULT_PAGE_GUIDES = {
  profit: [
    '• ดูกำไรสุทธิรายวัน/รายเดือน = รายรับ (ใบเสร็จ RE + ขายสด CS) − ต้นทุน ก + ข + ค1 + ค2',
    '• ก. ทุนอะไหล่สต็อก  ข. ทุนซื้อสดหน้าร้าน  ค1. งานนอก/โรงกลึง/ค่าแรงรายคัน  ค2. รายจ่ายส่วนกลางอู่',
    '• ตัวเลขคำนวณจากเอกสารที่ไม่ถูกยกเลิกเท่านั้น — ถ้ายอดดูแปลก ให้เช็คราคาทุนในรายการบิลก่อน',
    '• หน้านี้เห็นเฉพาะเจ้าของกิจการ',
  ].join('\n'),
  'daily-cash': [
    '• ใช้ตอนปิดยอดสิ้นวัน: สรุปเงินที่รับจากใบเสร็จและขายสด แยกตามผู้ทำรายการ',
    '• นับเงินสดในลิ้นชักให้ตรงกับยอด "เงินสด" และเช็คยอดโอน/QR กับแอปธนาคาร',
    '• ถ้ายอดไม่ตรง ให้เปิดบิลที่สถานะ "รอตรวจสอบยอด" มาตรวจก่อน',
  ].join('\n'),
  CS: [
    '• บิลขายสด = ลูกค้าจ่ายเงินทันทีหน้าร้าน (ไม่ต้องออกใบเสนอราคา/ใบวางบิล)',
    '• เลือกลูกค้าจากทะเบียนเพื่อดึงชื่อ เบอร์ และรถได้ทันที • ใส่อะไหล่จากสต็อกเพื่อให้ระบบตัดสต็อกอัตโนมัติ',
    '• เลือกช่องทางชำระ (เงินสด/โอน/QR) ให้ถูก เพราะใช้สรุปยอดสิ้นวัน',
    '• บันทึกแล้วบิลจะถูกล็อก — แก้ไขภายหลังต้องให้เจ้าของกิจการปลดล็อก',
  ].join('\n'),
  QT: [
    '• ใบเสนอราคา = ราคาประเมินก่อนลงมือซ่อม ยังไม่ตัดสต็อกและยังไม่นับเป็นรายรับ',
    '• ลูกค้าอนุมัติแล้ว ให้ปรับสถานะเป็น "อนุมัติแล้ว" แล้วกดส่งต่อเป็นใบวางบิล (BL) หรือใบเสร็จ (RE)',
    '• ระบุทะเบียนรถ/ชื่องานทุกครั้ง เพื่อค้นประวัติการซ่อมย้อนหลังได้',
  ].join('\n'),
  BL: [
    '• ใบวางบิล = เรียกเก็บเงินลูกค้าเครดิต/บริษัท ใส่จำนวนวันเครดิตเพื่อให้ระบบคำนวณวันครบกำหนด',
    '• ได้รับเงินแล้ว ให้กดออกใบเสร็จ (RE) ต่อจากใบวางบิล ระบบจะซิงก์สถานะให้เอง',
    '• ติดตามบิลค้างชำระจากสถานะ "รอรับชำระ"',
  ].join('\n'),
  RE: [
    '• ใบเสร็จรับเงิน = ยืนยันว่ารับเงินแล้ว นับเป็นรายรับในรายงานกำไร',
    '• ถ้าออกต่อจากใบเสนอราคา/ใบวางบิล ระบบจะดึงรายการมาให้และซิงก์สถานะเอกสารต้นทาง',
    '• เลือกช่องทางรับเงินให้ถูก • บันทึกแล้วเอกสารจะถูกล็อก',
  ].join('\n'),
  PO: [
    '• ใบสั่งซื้อ = สั่งอะไหล่จากร้านอะไหล่/ผู้จำหน่าย ยังไม่เพิ่มสต็อก',
    '• ของมาถึงแล้ว ให้กดส่งต่อเป็นใบรับสินค้า (RI) เพื่อรับเข้าสต็อก',
  ].join('\n'),
  RI: [
    '• ใบรับสินค้า = ตรวจรับของเข้าคลัง ระบบจะบวกสต็อกและอัปเดตราคาทุนให้อัตโนมัติ',
    '• ตรวจจำนวนและราคาทุนให้ตรงใบส่งของจริงก่อนกดรับเข้าสต็อก',
  ].join('\n'),
  EXP: [
    '• บันทึกค่าใช้จ่ายงานนอก/โรงกลึง/ค่าแรงช่างที่ผูกกับรถแต่ละคัน (ต้นทุน ค1)',
    '• ใส่ทะเบียนรถให้ตรงกับบิลขาย เพื่อให้กำไรรายคันถูกต้อง',
  ].join('\n'),
  PAY: [
    '• ใบเตรียมจ่าย/ใบสำคัญจ่าย = รายจ่ายส่วนกลางอู่ เช่น ค่าไฟ ค่าน้ำ เงินเดือน ค่าเช่า (ต้นทุน ค2)',
    '• แนบหลักฐาน/เลขอ้างอิงการโอนในช่องอ้างอิงทุกครั้ง',
  ].join('\n'),
  inventory: [
    '• รายการอะไหล่/สินค้า/บริการทั้งหมด พร้อมราคาทุน ราคาขาย และยอดคงเหลือ',
    '• สต็อกถูกตัด/รับอัตโนมัติจากบิล — ใช้ "ตรวจนับ" เมื่อนับของจริงแล้วยอดไม่ตรง',
    '• ตั้ง "จุดเตือนขั้นต่ำ" เพื่อให้ระบบเตือนเมื่อของใกล้หมด • ดูการเคลื่อนไหวย้อนหลังได้ที่แท็บประวัติ',
  ].join('\n'),
  contacts: [
    '• ทะเบียนลูกค้า บริษัท ร้านอะไหล่ และโรงกลึง พร้อมรถของลูกค้าแต่ละราย',
    '• บันทึกครั้งเดียว แล้วดึงมาใส่บิลได้ทันทีโดยไม่ต้องพิมพ์ใหม่ • ใส่เลขผู้เสียภาษีสำหรับลูกค้านิติบุคคล',
  ].join('\n'),
  vehicles: [
    '• ค้นด้วยทะเบียนรถหรือชื่องาน เพื่อดูประวัติการเสนอราคา วางบิล ใบเสร็จ และงานนอกของคันนั้น',
    '• ใช้เช็คว่ารถเคยเปลี่ยนอะไหล่อะไรไปเมื่อไหร่ ก่อนเสนอราคาใหม่หรือเคลมรับประกัน',
  ].join('\n'),
  settings: [
    '• แก้ข้อมูลหัวบิล ที่อยู่ เลขผู้เสียภาษี และหมายเหตุมาตรฐานท้ายเอกสาร',
    '• เพิ่ม/ลบผู้ใช้งานและกำหนดตำแหน่งได้เฉพาะเจ้าของกิจการ • พนักงานเปลี่ยนรหัสผ่านของตัวเองได้ที่นี่',
  ].join('\n'),
};

function pageGuideKey(page) {
  return `guide_${page}`;
}

function getCustomPageGuide(page) {
  const v = db && db.company ? db.company[pageGuideKey(page)] : undefined;
  return v === undefined || v === null || String(v) === '' ? null : String(v);
}

function getPageGuideText(page) {
  const custom = getCustomPageGuide(page);
  if (custom === PAGE_GUIDE_EMPTY) return '';
  return custom !== null ? custom : DEFAULT_PAGE_GUIDES[page] || '';
}

function readPageGuideCollapsed() {
  try {
    const parsed = JSON.parse(localStorage.getItem(PAGE_GUIDE_COLLAPSE_KEY) || '{}');
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (_) {
    return {};
  }
}

function togglePageGuide(page) {
  const map = readPageGuideCollapsed();
  map[page] = !map[page];
  try {
    localStorage.setItem(PAGE_GUIDE_COLLAPSE_KEY, JSON.stringify(map));
  } catch (_) {}
  renderPageGuide();
}

function renderPageGuide() {
  const host = document.getElementById('pageGuideHost');
  if (!host) return;
  const page = currentPage;
  const boss = isBoss();
  if (!page || !canAccessPage(page)) {
    host.innerHTML = '';
    return;
  }
  if (pageGuideEditing && pageGuideEditing !== page) pageGuideEditing = null; // เปลี่ยนหน้า = ปิดโหมดแก้ไข
  const text = getPageGuideText(page);
  const custom = getCustomPageGuide(page);

  if (pageGuideEditing === page && boss) {
    // ถ้ากำลังพิมพ์อยู่แล้วหน้าจอถูกรีเฟรช (เช่น ซิงก์อัตโนมัติ) ให้คงข้อความที่พิมพ์ค้างไว้
    const prevTa = document.getElementById('pageGuideTextarea');
    const draft = prevTa ? prevTa.value : text;
    const hadFocus = Boolean(prevTa && document.activeElement === prevTa);
    host.innerHTML = `
      <section class="bg-white border-2 border-sky-300 rounded-2xl shadow-sm p-4">
        <div class="flex items-center justify-between gap-2 mb-2">
          <h3 class="font-semibold text-sky-800 text-sm md:text-base"><i class="fa-solid fa-pen-to-square mr-1"></i> แก้ไขรายละเอียด & วิธีใช้งานหน้านี้</h3>
          <span class="text-[11px] text-slate-400"><span id="pageGuideCount">${draft.length}</span>/${PAGE_GUIDE_MAX_LEN}</span>
        </div>
        <textarea id="pageGuideTextarea" rows="8" maxlength="${PAGE_GUIDE_MAX_LEN}"
          oninput="document.getElementById('pageGuideCount').textContent = this.value.length"
          class="w-full border border-slate-300 rounded-xl p-3 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-sky-400"
          placeholder="พิมพ์ขั้นตอน ข้อควรระวัง หรือกฎของอู่สำหรับหน้านี้ (ขึ้นบรรทัดใหม่ได้)">${esc(draft)}</textarea>
        <p class="text-[11px] text-slate-500 mt-1">พนักงานทุกตำแหน่งที่เข้าหน้านี้จะเห็นข้อความนี้ • ปล่อยว่างแล้วบันทึก = ซ่อนกล่องนี้จากพนักงาน</p>
        <div class="flex flex-wrap gap-2 mt-3">
          <button onclick="savePageGuide(${jsq(page)})" class="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold"><i class="fa-solid fa-floppy-disk"></i> บันทึก</button>
          <button onclick="cancelPageGuideEdit()" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold">ยกเลิก</button>
          ${
            custom !== null && DEFAULT_PAGE_GUIDES[page]
              ? `<button onclick="resetPageGuide(${jsq(page)})" class="px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-600 text-sm"><i class="fa-solid fa-rotate-left"></i> ใช้ข้อความตั้งต้นของระบบ</button>`
              : ''
          }
        </div>
      </section>`;
    const ta = document.getElementById('pageGuideTextarea');
    if (ta && (!prevTa || hadFocus)) ta.focus();
    return;
  }

  if (!text && !boss) {
    host.innerHTML = '';
    return;
  }

  const collapsed = Boolean(readPageGuideCollapsed()[page]);
  host.innerHTML = `
    <section class="bg-sky-50 border border-sky-200 rounded-2xl shadow-sm">
      <div class="flex items-center justify-between gap-2 px-4 py-2.5">
        <button onclick="togglePageGuide(${jsq(page)})" class="flex items-center gap-2 text-left text-sky-800 font-semibold text-sm flex-1 min-w-0" aria-expanded="${collapsed ? 'false' : 'true'}">
          <i class="fa-solid fa-book-open"></i>
          <span class="truncate">รายละเอียด & วิธีใช้งานหน้านี้</span>
          <i class="fa-solid fa-chevron-${collapsed ? 'down' : 'up'} text-[11px] text-sky-500"></i>
        </button>
        ${
          boss
            ? `<button onclick="startPageGuideEdit(${jsq(page)})" class="shrink-0 px-3 py-1.5 rounded-lg bg-white border border-sky-200 hover:bg-sky-100 text-sky-700 text-xs font-semibold"><i class="fa-solid fa-pen"></i> แก้ไข</button>`
            : ''
        }
      </div>
      ${
        collapsed
          ? ''
          : `<div class="px-4 pb-3 -mt-1">
              ${
                text
                  ? `<div class="whitespace-pre-wrap break-words text-sm text-slate-700 leading-relaxed">${esc(text)}</div>`
                  : `<div class="text-sm text-slate-400 italic">ยังไม่มีรายละเอียดสำหรับหน้านี้ (พนักงานจะไม่เห็นกล่องนี้) — กด "แก้ไข" เพื่อเพิ่ม</div>`
              }
              ${
                boss
                  ? `<div class="text-[11px] text-slate-400 mt-2">👑 แก้ไขได้เฉพาะเจ้าของกิจการ • ${custom === null ? 'ข้อความตั้งต้นของระบบ' : 'ข้อความที่เจ้าของกิจการเขียนเอง'}</div>`
                  : ''
              }
            </div>`
      }
    </section>`;
}

function startPageGuideEdit(page) {
  if (!isBoss()) {
    showToast('เฉพาะเจ้าของกิจการเท่านั้นที่แก้ไขรายละเอียดหน้านี้ได้', 'warning');
    return;
  }
  pageGuideEditing = page;
  renderPageGuide();
}

function cancelPageGuideEdit() {
  pageGuideEditing = null;
  renderPageGuide();
}

function savePageGuide(page) {
  if (!isBoss()) {
    showToast('เฉพาะเจ้าของกิจการเท่านั้นที่แก้ไขรายละเอียดหน้านี้ได้', 'warning');
    return;
  }
  const ta = document.getElementById('pageGuideTextarea');
  if (!ta) return;
  const val = String(ta.value || '').replace(/\r/g, '').slice(0, PAGE_GUIDE_MAX_LEN);
  if (!db.company) db.company = {};
  if (val.trim() && val === DEFAULT_PAGE_GUIDES[page]) {
    delete db.company[pageGuideKey(page)]; // ไม่ได้แก้จากข้อความตั้งต้น -> ไม่ต้องเก็บซ้ำ
  } else {
    db.company[pageGuideKey(page)] = val.trim() ? val : PAGE_GUIDE_EMPTY;
  }
  pageGuideEditing = null;
  saveDatabase();
  renderPageGuide();
  showToast(val.trim() ? 'บันทึกรายละเอียดหน้านี้แล้ว (พนักงานทุกคนจะเห็นหลังซิงก์)' : 'ซ่อนกล่องรายละเอียดหน้านี้จากพนักงานแล้ว', 'success');
}

function resetPageGuide(page) {
  if (!isBoss()) return;
  if (db.company) delete db.company[pageGuideKey(page)];
  pageGuideEditing = null;
  saveDatabase();
  renderPageGuide();
  showToast('กลับไปใช้ข้อความตั้งต้นของระบบแล้ว', 'info');
}

// ============================================================================
// Cost & Profit Calculation Engine (ก + ข + ค1 + ค2)
// ============================================================================
function calcDocTotals(doc) {
  let subtotal = 0;
  let costA_Stock = 0; // ก. ต้นทุนอะไหล่ตัดสต็อก
  let costB_Fresh = 0; // ข. ต้นทุนอะไหล่ซื้อสดหน้าร้าน
  let costC1_Outsource = 0; // ค1. ต้นทุนงานนอก/โรงกลึง/ค่าแรงช่างที่ผูกในบิล

  (doc.items || []).forEach((it) => {
    const qty = Number(it.qty) || 0;
    const price = Number(it.price) || 0;
    const cost = Number(it.cost) || 0;
    subtotal += qty * price;

    const totalCost = qty * cost;
    if (it.itemType === 'STOCK') {
      costA_Stock += totalCost;
    } else if (it.itemType === 'FRESH_PART') {
      costB_Fresh += totalCost;
    } else if (it.itemType === 'OUTSOURCE' || it.itemType === 'SERVICE') {
      costC1_Outsource += totalCost;
    } else {
      costA_Stock += totalCost;
    }
  });

  const discount = Number(doc.discount) || 0;
  const grandTotal = Math.max(0, subtotal - discount);
  const totalBillCost = costA_Stock + costB_Fresh + costC1_Outsource;
  const grossProfit = grandTotal - totalBillCost;

  return {
    subtotal,
    discount,
    grandTotal,
    costA_Stock,
    costB_Fresh,
    costC1_Outsource,
    totalBillCost,
    grossProfit,
  };
}

// ============================================================================
// PAGE 1: BOSS ONLY — Daily Cost & Profit Report (ก + ข + ค1 + ค2)
// ============================================================================
function renderProfitReportPage(container) {
  // Filter documents by selected date range (แสดงทุกใบในตาราง แต่คำนวณยอดเฉพาะใบที่ไม่ถูกยกเลิก)
  const allReceipts = db.documents.filter(
    (d) => (d.type === 'RE' || d.type === 'CS') && d.date >= profitFilterStartDate && d.date <= profitFilterEndDate
  );
  const receipts = allReceipts.filter((d) => !isDocCancelled(d));
  const reCount = receipts.filter((d) => d.type === 'RE').length;
  const csCount = receipts.filter((d) => d.type === 'CS').length;

  // Standalone EXP (ค1 not already duplicated inside RE, or linked by date) & PAY (ค2 daily shop expenses)
  const allExpDocs = db.documents.filter(
    (d) => d.type === 'EXP' && d.date >= profitFilterStartDate && d.date <= profitFilterEndDate
  );
  const expDocs = allExpDocs.filter((d) => !isDocCancelled(d));
  const allPayDocs = db.documents.filter(
    (d) => d.type === 'PAY' && d.date >= profitFilterStartDate && d.date <= profitFilterEndDate
  );
  const payDocs = allPayDocs.filter((d) => !isDocCancelled(d));

  let totalRevenue = 0;
  let sumCostA = 0;
  let sumCostB = 0;
  let sumCostC1_InBill = 0;

  receipts.forEach((re) => {
    const t = calcDocTotals(re);
    totalRevenue += t.grandTotal;
    sumCostA += t.costA_Stock;
    sumCostB += t.costB_Fresh;
    sumCostC1_InBill += t.costC1_Outsource;
  });

  // Also check standalone EXP documents if user logged separate EXP bills not already inside RE
  let sumStandaloneExp = 0;
  expDocs.forEach((exp) => {
    // Check if there is already an RE with the same projectVehicle that has OUTSOURCE items
    const hasOutsourceInRe = receipts.some(
      (re) =>
        re.projectVehicle &&
        exp.projectVehicle &&
        re.projectVehicle.trim() === exp.projectVehicle.trim() &&
        (re.items || []).some((i) => i.itemType === 'OUTSOURCE')
    );
    if (!hasOutsourceInRe) {
      sumStandaloneExp += calcDocTotals(exp).grandTotal;
    }
  });

  const totalCostC1 = sumCostC1_InBill + sumStandaloneExp;

  // ค2: Daily shop central expenses (PAY)
  let totalCostC2 = 0;
  payDocs.forEach((p) => {
    totalCostC2 += calcDocTotals(p).grandTotal;
  });

  const totalAllCosts = sumCostA + sumCostB + totalCostC1 + totalCostC2;
  const netProfit = totalRevenue - totalAllCosts;
  const profitMarginPct = totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(1) : '0.0';

  container.innerHTML = `
    <div class="space-y-6">
      <!-- Date Filter Bar -->
      <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-2.5">
          <span class="px-3 py-1 rounded-lg bg-sky-100 text-sky-800 text-xs font-bold">👑 เฉพาะ BOSS</span>
          <span class="text-sm font-semibold text-slate-700">เลือกช่วงวันที่ดูรายงานกำไร:</span>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <input type="date" value="${esc(profitFilterStartDate)}" onchange="profitFilterStartDate=this.value; renderCurrentPage();" class="px-3 py-1.5 rounded-xl border border-slate-300 text-sm" />
          <span class="text-slate-400">ถึง</span>
          <input type="date" value="${esc(profitFilterEndDate)}" onchange="profitFilterEndDate=this.value; renderCurrentPage();" class="px-3 py-1.5 rounded-xl border border-slate-300 text-sm" />
          <button onclick="setQuickProfitDate('TODAY')" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700">วันนี้</button>
          <button onclick="setQuickProfitDate('OCT2026')" class="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-xs font-semibold text-sky-700 border border-sky-200">ต.ค. 2026 (ข้อมูลตัวอย่าง)</button>
          <button onclick="setQuickProfitDate('ALL')" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700">ทั้งหมด</button>
        </div>
      </div>

      <!-- KPI Summary Cards (Revenue - [ก + ข + ค1 + ค2] = Net Profit) -->
      <div class="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div class="text-xs font-semibold text-slate-500">รายรับรวม (RE + ขายสด CS)</div>
          <div class="text-xl font-extrabold text-sky-700 mt-1">฿${esc(fmtMoney(totalRevenue))}</div>
          <div class="text-[11px] text-slate-400 mt-1">ใบเสร็จ ${esc(reCount)} ใบ • ขายสด ${esc(csCount)} ใบ</div>
        </div>

        <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div class="text-xs font-semibold text-slate-500">หัก ก. ทุนอะไหล่สต็อก</div>
          <div class="text-lg font-bold text-slate-800 mt-1">-฿${esc(fmtMoney(sumCostA))}</div>
          <div class="text-[11px] text-slate-400 mt-1">ตัดจากคลังสินค้าอัตโนมัติ</div>
        </div>

        <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div class="text-xs font-semibold text-slate-500">หัก ข. ทุนอะไหล่ซื้อสด</div>
          <div class="text-lg font-bold text-indigo-700 mt-1">-฿${esc(fmtMoney(sumCostB))}</div>
          <div class="text-[11px] text-slate-400 mt-1">อะไหล่สั่งเฉพาะกิจนอกสต็อก</div>
        </div>

        <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div class="text-xs font-semibold text-slate-500">หัก ค1. งานนอก/โรงกลึง</div>
          <div class="text-lg font-bold text-amber-700 mt-1">-฿${esc(fmtMoney(totalCostC1))}</div>
          <div class="text-[11px] text-slate-400 mt-1">ต้นทุนผูกตามคันรถ</div>
        </div>

        <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <div class="text-xs font-semibold text-slate-500">หัก ค2. รายจ่ายส่วนกลางอู่</div>
          <div class="text-lg font-bold text-rose-700 mt-1">-฿${esc(fmtMoney(totalCostC2))}</div>
          <div class="text-[11px] text-slate-400 mt-1">จากใบสำคัญจ่าย (${esc(payDocs.length)} ใบ)</div>
        </div>

        <div class="bg-gradient-to-br from-sky-700 to-sky-900 text-white p-4 rounded-2xl shadow-md">
          <div class="text-xs font-semibold text-sky-200">กำไรสุทธิ (Net Profit)</div>
          <div class="text-xl font-extrabold mt-1">฿${esc(fmtMoney(netProfit))}</div>
          <div class="text-[11px] text-sky-200 mt-1">คิดเป็นกำไร ${esc(profitMarginPct)}%</div>
        </div>
      </div>

      <!-- Detailed Profit Breakdown Per Vehicle / Receipt (กำไรแยกตามบิล / ทะเบียนรถ) -->
      <div class="fa-table-container">
        <div class="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="font-bold text-slate-800 text-base">ตารางวิเคราะห์ต้นทุนและกำไรแยกตามบิล / ทะเบียนรถ (ก + ข + ค1)</h3>
            <p class="text-xs text-slate-500">คลิกที่เลขที่บิลเพื่อเปิดดูพรีวิวเอกสาร หรือกดปลดล็อกแก้ไขหากแอดมินพิมพ์ผิด</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button onclick="openDocModal('CS')" class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5">
              <i class="fa-solid fa-money-bill-wave"></i> ขายสดหน้าร้าน (CS)
            </button>
            <button onclick="openDocModal('RE')" class="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold flex items-center gap-1.5">
              <i class="fa-solid fa-plus"></i> ออกใบเสร็จรับเงินใหม่
            </button>
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="fa-table">
            <thead>
              <tr>
                <th>วันที่ / เลขที่บิล</th>
                <th>ลูกค้า & ทะเบียนรถ / งานขาย</th>
                <th>ผู้ออกบิล</th>
                <th class="text-right">ยอดรับเงินสุทธิ</th>
                <th class="text-right">ก. ทุนสต็อก</th>
                <th class="text-right">ข. ทุนซื้อสด</th>
                <th class="text-right">ค1. งานนอก/ช่าง</th>
                <th class="text-right">กำไรต่อบิล</th>
                <th class="text-center">สถานะ (คลิกปรับได้)</th>
                <th class="text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody>
              ${
                allReceipts.length === 0
                  ? `<tr><td colspan="10" class="text-center py-8 text-slate-400">ไม่มีรายการใบเสร็จรับเงินหรือขายสดในช่วงวันที่เลือก</td></tr>`
                  : allReceipts
                      .map((re) => {
                        const t = calcDocTotals(re);
                        const cancelled = isDocCancelled(re);
                        const typeBadge =
                          re.type === 'CS'
                            ? `<span class="inline-block px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold mr-1">ขายสด</span>`
                            : `<span class="inline-block px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 text-[10px] font-bold mr-1">ใบเสร็จ</span>`;
                        return `
                          <tr class="${esc(cancelled ? 'opacity-60 bg-rose-50/30' : '')}">
                            <td>
                              <div class="font-bold text-sky-700 cursor-pointer hover:underline ${esc(cancelled ? 'line-through' : '')}" onclick="openPreviewModal(${jsq(re.id)})">${typeBadge}${esc(re.docNo)}</div>
                              <div class="text-xs text-slate-500">${esc(fmtDateThai(re.date))}</div>
                            </td>
                            <td>
                              <div class="font-semibold text-slate-800">${esc(re.partyName)}</div>
                              <div class="text-xs text-sky-700 font-medium">${esc(re.projectVehicle || '-')}</div>
                            </td>
                            <td>
                              <span class="badge badge-slate">${esc(re.createdByName || re.createdBy)}</span>
                            </td>
                            <td class="text-right font-bold text-slate-800 ${esc(cancelled ? 'line-through text-slate-400' : '')}">${esc(fmtMoney(t.grandTotal))}</td>
                            <td class="text-right text-slate-600">${esc(fmtMoney(t.costA_Stock))}</td>
                            <td class="text-right text-indigo-700">${esc(fmtMoney(t.costB_Fresh))}</td>
                            <td class="text-right text-amber-700">${esc(fmtMoney(t.costC1_Outsource))}</td>
                            <td class="text-right font-extrabold ${esc(cancelled ? 'text-slate-400 line-through' : t.grossProfit >= 0 ? 'text-emerald-600' : 'text-rose-600')}">
                              +${esc(fmtMoney(t.grossProfit))}
                            </td>
                            <td class="text-center">
                              ${renderDocStatusControl(re)}
                            </td>
                            <td class="text-center">
                              <div class="flex items-center justify-center gap-1.5">
                                <button onclick="openPreviewModal(${jsq(re.id)})" class="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-medium">ดูบิล</button>
                                <button onclick="openDocModal(${jsq(re.type)}, ${jsq(re.id)})" class="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-medium" title="BOSS สามารถแก้ไขบิลที่ล็อกแล้วได้">แก้ไข</button>
                              </div>
                            </td>
                          </tr>
                        `;
                      })
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- Daily Expenses Breakdown (ค1 & ค2) -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div class="fa-table-container">
          <div class="p-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h4 class="font-bold text-slate-800 text-sm">รายการค่าใช้จ่ายงานนอก/โรงกลึง (EXP — ข้อ ค1.)</h4>
              <p class="text-xs text-slate-500">ต้นทุนงานนอกที่ผูกกับทะเบียนรถ</p>
            </div>
            <button onclick="openDocModal('EXP')" class="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold">+ บันทึกงานนอก (ค1)</button>
          </div>
          <div class="overflow-x-auto">
            <table class="fa-table">
              <thead>
                <tr>
                  <th>เลขที่ / วันที่</th>
                  <th>ร้านค้า / ชื่องาน (ทะเบียนรถ)</th>
                  <th class="text-center">สถานะ (ปรับได้)</th>
                  <th class="text-right">ยอดเงิน</th>
                </tr>
              </thead>
              <tbody>
                ${
                  allExpDocs.length === 0
                    ? `<tr><td colspan="4" class="text-center py-6 text-slate-400">ไม่มีรายการ</td></tr>`
                    : allExpDocs
                        .map((d) => {
                          const cancelled = isDocCancelled(d);
                          return `
                    <tr onclick="openPreviewModal(${jsq(d.id)})" class="cursor-pointer ${esc(cancelled ? 'opacity-60 bg-rose-50/30' : '')}">
                      <td><div class="font-semibold text-sky-700 ${esc(cancelled ? 'line-through' : '')}">${esc(d.docNo)}</div><div class="text-xs text-slate-500">${esc(fmtDateThai(d.date))}</div></td>
                      <td><div class="font-medium text-slate-800">${esc(d.partyName)}</div><div class="text-xs text-amber-700 font-semibold">${esc(d.projectVehicle || '-')}</div></td>
                      <td class="text-center">${renderDocStatusControl(d)}</td>
                      <td class="text-right font-bold text-slate-800 ${esc(cancelled ? 'line-through text-slate-400' : '')}">${esc(fmtMoney(calcDocTotals(d).grandTotal))}</td>
                    </tr>`;
                        })
                        .join('')
                }
              </tbody>
            </table>
          </div>
        </div>

        <div class="fa-table-container">
          <div class="p-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h4 class="font-bold text-slate-800 text-sm">ใบเตรียมจ่าย / รายจ่ายส่วนกลางอู่ (PAY — ข้อ ค2.)</h4>
              <p class="text-xs text-slate-500">ค่าน้ำมัน ค่าแรงรายวัน ประกันสังคม ค่าของใช้ในอู่</p>
            </div>
            <button onclick="openDocModal('PAY')" class="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold">+ บันทึกรายจ่ายอู่ (ค2)</button>
          </div>
          <div class="overflow-x-auto">
            <table class="fa-table">
              <thead>
                <tr>
                  <th>เลขที่ / วันที่</th>
                  <th>รายการ / ผู้รับเงิน</th>
                  <th class="text-center">สถานะ (ปรับได้)</th>
                  <th class="text-right">ยอดจ่าย</th>
                </tr>
              </thead>
              <tbody>
                ${
                  allPayDocs.length === 0
                    ? `<tr><td colspan="4" class="text-center py-6 text-slate-400">ไม่มีรายการ</td></tr>`
                    : allPayDocs
                        .map((d) => {
                          const cancelled = isDocCancelled(d);
                          return `
                    <tr onclick="openPreviewModal(${jsq(d.id)})" class="cursor-pointer ${esc(cancelled ? 'opacity-60 bg-rose-50/30' : '')}">
                      <td><div class="font-semibold text-sky-700 ${esc(cancelled ? 'line-through' : '')}">${esc(d.docNo)}</div><div class="text-xs text-slate-500">${esc(fmtDateThai(d.date))}</div></td>
                      <td><div class="font-medium text-slate-800">${esc(d.partyName)}</div><div class="text-xs text-slate-500">${esc(d.reference || d.projectVehicle || '-')}</div></td>
                      <td class="text-center">${renderDocStatusControl(d)}</td>
                      <td class="text-right font-bold text-rose-700 ${esc(cancelled ? 'line-through text-slate-400' : '')}">${esc(fmtMoney(calcDocTotals(d).grandTotal))}</td>
                    </tr>`;
                        })
                        .join('')
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;
}

function setQuickProfitDate(mode) {
  if (mode === 'TODAY') {
    const today = new Date().toISOString().slice(0, 10);
    profitFilterStartDate = today;
    profitFilterEndDate = today;
  } else if (mode === 'OCT2026') {
    profitFilterStartDate = '2026-10-01';
    profitFilterEndDate = '2026-10-31';
  } else {
    profitFilterStartDate = '2020-01-01';
    profitFilterEndDate = '2030-12-31';
  }
  renderCurrentPage();
}

// ============================================================================
// PAGE 2: Daily Cash Summary for Admin & Boss (แอดมินดูได้โดยไม่เห็นกำไรสุทธิอู่)
// ============================================================================
function renderDailyCashPage(container) {
  const receipts = db.documents.filter((d) => d.type === 'RE' || d.type === 'CS');
  const activeReceipts = receipts.filter((d) => !isDocCancelled(d));
  const totalSales = activeReceipts.reduce((acc, d) => acc + calcDocTotals(d).grandTotal, 0);
  const reSales = activeReceipts.filter((d) => d.type === 'RE').reduce((acc, d) => acc + calcDocTotals(d).grandTotal, 0);
  const csSales = activeReceipts.filter((d) => d.type === 'CS').reduce((acc, d) => acc + calcDocTotals(d).grandTotal, 0);

  container.innerHTML = `
    <div class="space-y-5">
      <div class="bg-sky-50 border border-sky-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <div class="w-11 h-11 rounded-xl bg-sky-600 text-white flex items-center justify-center text-lg">
            <i class="fa-solid fa-cash-register"></i>
          </div>
          <div>
            <div class="font-bold text-slate-800">สรุปยอดรับชำระเงินจากลูกค้า (ใบเสร็จ RE + ขายสดหน้าร้าน CS)</div>
            <div class="text-xs text-slate-600">ใช้สำหรับตรวจสอบยอดเงินสด/เงินโอนประจำวัน และระบุชื่อแอดมินผู้ออกบิลทุกใบ</div>
            <div class="text-xs text-sky-800 font-semibold mt-1">
              ใบเสร็จรับเงิน (RE): ฿${esc(fmtMoney(reSales))} &nbsp;|&nbsp; ขายสดหน้าร้าน (CS): ฿${esc(fmtMoney(csSales))}
            </div>
          </div>
        </div>
        <div class="text-right">
          <div class="text-xs text-slate-500">ยอดรับชำระรวมทั้งหมด (${esc(activeReceipts.length)} บิลที่ใช้งาน)</div>
          <div class="text-2xl font-extrabold text-sky-700">฿${esc(fmtMoney(totalSales))}</div>
        </div>
      </div>

      <div class="fa-table-container">
        <div class="overflow-x-auto">
          <table class="fa-table">
            <thead>
              <tr>
                <th>ประเภท / เลขที่บิล</th>
                <th>วันที่</th>
                <th>ลูกค้า</th>
                <th>ชื่องาน / ทะเบียนรถ</th>
                <th>ช่องทางชำระ / อ้างอิง</th>
                <th>ออกโดย</th>
                <th class="text-right">ยอดรับเงินสุทธิ</th>
                <th class="text-center">สถานะ (ปรับได้)</th>
                <th class="text-center">ดูบิล / ส่งออนไลน์</th>
              </tr>
            </thead>
            <tbody>
              ${receipts
                .map((d) => {
                  const t = calcDocTotals(d);
                  const cancelled = isDocCancelled(d);
                  const typeBadge =
                    d.type === 'CS'
                      ? `<span class="inline-block px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold mr-1">ขายสด</span>`
                      : `<span class="inline-block px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 text-[10px] font-bold mr-1">ใบเสร็จ</span>`;
                  return `
                    <tr class="${esc(cancelled ? 'opacity-60 bg-rose-50/30' : '')}">
                      <td class="font-bold text-sky-700 ${esc(cancelled ? 'line-through' : '')}">${typeBadge}${esc(d.docNo)}</td>
                      <td>${esc(fmtDateThai(d.date))}</td>
                      <td class="font-medium">${esc(d.partyName)}</td>
                      <td class="text-xs text-sky-800 font-medium">${esc(d.projectVehicle || '-')}</td>
                      <td class="text-xs text-slate-600">${esc(d.reference || 'เงินสด/โอน')}</td>
                      <td><span class="badge badge-blue">${esc(d.createdByName || d.createdBy)}</span></td>
                      <td class="text-right font-bold text-slate-800 ${esc(cancelled ? 'line-through text-slate-400' : '')}">${esc(fmtMoney(t.grandTotal))}</td>
                      <td class="text-center">
                        ${renderDocStatusControl(d)}
                      </td>
                      <td class="text-center">
                        <button onclick="openPreviewModal(${jsq(d.id)})" class="px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-medium">
                          เปิดดู / ส่ง LINE
                        </button>
                      </td>
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

// ============================================================================
// PAGE 3: Document List Pages (QT, BL, RE, PO, RI, EXP, PAY)
// ============================================================================
function setQuickDocDateFilter(mode) {
  const today = new Date();
  const isoToday = today.toISOString().slice(0, 10);
  if (mode === 'TODAY') {
    docDateFromFilter = isoToday;
    docDateToFilter = isoToday;
  } else if (mode === 'MONTH') {
    const ym = isoToday.slice(0, 7);
    docDateFromFilter = `${ym}-01`;
    docDateToFilter = `${ym}-31`;
  } else {
    docDateFromFilter = '';
    docDateToFilter = '';
  }
  renderCurrentPage();
}

function renderDocumentListPage(container, docType) {
  const meta = DOC_META[docType];
  const allTypeDocs = db.documents.filter((d) => d.type === docType);
  const statusOptions = DOC_STATUS_OPTIONS[docType] || [];
  const q = docSearchQuery.trim().toLowerCase();

  const docs = allTypeDocs.filter((d) => {
    if (docStatusFilter !== 'ALL' && (d.status || getDefaultDocStatus(d.type)) !== docStatusFilter) return false;
    if (docDateFromFilter && (d.date || '') < docDateFromFilter) return false;
    if (docDateToFilter && (d.date || '') > docDateToFilter) return false;
    if (q) {
      const hay = `${d.docNo || ''} ${d.partyName || ''} ${d.partyPhone || ''} ${d.projectVehicle || ''} ${d.reference || ''} ${d.createdByName || ''}`.toLowerCase();
      return hay.includes(q);
    }
    return true;
  });

  const hasFilter = docStatusFilter !== 'ALL' || q !== '' || docDateFromFilter !== '' || docDateToFilter !== '';

  container.innerHTML = `
    <div class="space-y-4">
      <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div class="font-bold text-slate-800 text-base">รายการ${esc(meta.titleTh)}ทั้งหมด (${esc(docs.length)}${hasFilter ? ` / ${esc(allTypeDocs.length)}` : ''} ฉบับ)</div>
            <div class="text-xs text-slate-500">
              ${esc(meta.locksForAdmin
                  ? docType === 'RI'
                    ? '📦 เมื่อกด "รับเข้าแล้ว" ระบบจะนำเข้านับสต็อกและล็อกเอกสารทันที (เฉพาะเจ้าของกิจการแก้ไขได้)'
                    : '🔒 เมื่อแอดมินกดบันทึกออกเอกสารนี้แล้ว ระบบจะล็อกห้ามแอดมินแก้ไข/ปรับสถานะ/ลบเองโดยอัตโนมัติ (เฉพาะเจ้าของกิจการแก้ไขได้)'
                  : 'คลิกที่ปุ่มสถานะในตารางเพื่อปรับสถานะเอกสารได้ทันที หรือกดส่งต่อเอกสาร (One-Click Convert)')}
            </div>
          </div>
          <button onclick="openDocModal(${jsq(docType)})" class="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold shadow-sm flex items-center gap-2">
            <i class="fa-solid fa-plus"></i> สร้าง${esc(meta.titleTh)}ใหม่
          </button>
        </div>

        <!-- Search, Status & Date Filter Bar -->
        <div class="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          <div class="relative flex-1 min-w-[200px] max-w-sm">
            <i class="fa-solid fa-magnifying-glass absolute left-3 top-2.5 text-slate-400 text-xs"></i>
            <input id="docSearchInput" type="text" value="${esc(docSearchQuery)}"
                   oninput="docSearchQuery=this.value; renderWithPreservedFocus('docSearchInput');"
                   placeholder="ค้นหาเลขที่บิล, ชื่อลูกค้า, ทะเบียนรถ..."
                   class="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs md:text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none" />
          </div>
          <div class="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
            <i class="fa-solid fa-filter text-slate-400 text-xs"></i>
            <select onchange="docStatusFilter=this.value; renderCurrentPage();" class="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none">
              <option value="ALL" ${esc(docStatusFilter === 'ALL' ? 'selected' : '')}>สถานะ: ทั้งหมด (${esc(allTypeDocs.length)})</option>
              ${statusOptions
                .map((o) => {
                  const cnt = allTypeDocs.filter((d) => (d.status || getDefaultDocStatus(d.type)) === o.value).length;
                  return `<option value="${esc(o.value)}" ${esc(docStatusFilter === o.value ? 'selected' : '')}>${esc(o.value)} (${esc(cnt)})</option>`;
                })
                .join('')}
            </select>
          </div>
          <div class="flex flex-wrap items-center gap-1.5 text-xs">
            <input type="date" value="${esc(docDateFromFilter)}" onchange="docDateFromFilter=this.value; renderCurrentPage();" class="px-2.5 py-1.5 rounded-xl border border-slate-300 text-xs" title="ตั้งแต่วันที่" />
            <span class="text-slate-400">-</span>
            <input type="date" value="${esc(docDateToFilter)}" onchange="docDateToFilter=this.value; renderCurrentPage();" class="px-2.5 py-1.5 rounded-xl border border-slate-300 text-xs" title="ถึงวันที่" />
            <button onclick="setQuickDocDateFilter('TODAY')" class="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium">วันนี้</button>
            <button onclick="setQuickDocDateFilter('MONTH')" class="px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 font-medium">เดือนนี้</button>
            ${
              hasFilter
                ? `<button onclick="docSearchQuery=''; docStatusFilter='ALL'; docDateFromFilter=''; docDateToFilter=''; renderCurrentPage();" class="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 font-semibold">ล้างตัวกรอง</button>`
                : ''
            }
          </div>
        </div>
      </div>

      <div class="fa-table-container">
        <div class="overflow-x-auto">
          <table class="fa-table">
            <thead>
              <tr>
                <th>เลขที่เอกสาร</th>
                <th>วันที่</th>
                <th>${esc(meta.partyLabel)}</th>
                <th>ชื่องาน / ทะเบียนรถ</th>
                <th>ออกโดย (Account)</th>
                <th class="text-right">จำนวนเงินสุทธิ</th>
                <th class="text-center">สถานะ (คลิกปรับได้)</th>
                <th class="text-center">การจัดการ / ส่งต่อเอกสาร</th>
              </tr>
            </thead>
            <tbody>
              ${
                docs.length === 0
                  ? `<tr><td colspan="8" class="text-center py-10 text-slate-400">${docStatusFilter !== 'ALL' ? `ไม่มีเอกสารที่มีสถานะ "${esc(docStatusFilter)}"` : `ยังไม่มีเอกสารในหมวดนี้ กดปุ่ม "+ สร้าง${esc(meta.titleTh)}ใหม่" ด้านบนได้เลยครับ`}</td></tr>`
                  : docs
                      .map((d) => {
                        const t = calcDocTotals(d);
                        const lockedForCurrentUser = d.locked && !isBoss();
                        const cancelled = isDocCancelled(d);
                        return `
                          <tr class="${esc(cancelled ? 'opacity-60 bg-rose-50/30' : '')}">
                            <td>
                              <a href="?page=${esc(d.type)}&preview=${esc(d.id)}" onclick="return handleDocPreviewLinkClick(event, ${jsq(d.id)})" title="คลิกเพื่อดูเอกสาร • คลิกขวาเพื่อเปิดบิลนี้ในแท็บใหม่" class="font-bold text-sky-700 hover:underline text-left inline-block ${esc(cancelled ? 'line-through' : '')}">
                                ${esc(d.docNo)}
                              </a>
                              ${d.reference ? `<div class="text-[11px] text-slate-400">อ้างอิง: ${esc(d.reference)}</div>` : ''}
                            </td>
                            <td>
                              <div>${esc(fmtDateThai(d.date))}</div>
                              ${d.creditDays > 0 ? `<div class="text-[11px] text-amber-700">เครดิต ${esc(d.creditDays)} วัน (ครบ ${esc(fmtDateThai(d.dueDate))})</div>` : ''}
                            </td>
                            <td>
                              <div class="font-semibold text-slate-800">${esc(d.partyName)}</div>
                              ${d.partyPhone ? `<div class="text-xs text-slate-500">${esc(d.partyPhone)}</div>` : ''}
                            </td>
                            <td>
                              <span class="text-xs font-semibold text-sky-800 bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-100 inline-block">
                                ${esc(d.projectVehicle || '-')}
                              </span>
                            </td>
                            <td>
                              <span class="badge badge-slate">${esc(d.createdByName || d.createdBy)}</span>
                            </td>
                            <td class="text-right font-bold text-slate-800 ${esc(cancelled ? 'line-through text-slate-400' : '')}">${esc(fmtMoney(t.grandTotal))}</td>
                            <td class="text-center">
                              ${renderDocStatusControl(d)}
                            </td>
                            <td class="text-center">
                              <div class="flex flex-wrap items-center justify-center gap-1.5">
                                <button onclick="openPreviewModal(${jsq(d.id)})" class="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-medium">
                                  <i class="fa-solid fa-eye mr-1"></i>พรีวิว/ส่งบิล
                                </button>
                                <button onclick="downloadDocAsImage(${jsq(d.id)})" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium" title="ดาวน์โหลดรูปภาพบิลส่ง LINE">
                                  <i class="fa-solid fa-image mr-1"></i>เซฟรูป
                                </button>
                                ${
                                  d.type === 'QT'
                                    ? `${canAccessPage('BL') ? `<button onclick="convertDocument(${jsq(d.id)}, 'BL')" class="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-semibold">➔ ใบวางบิล</button>` : ''}
                                       ${canAccessPage('RE') ? `<button onclick="convertDocument(${jsq(d.id)}, 'RE')" class="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold">➔ ใบเสร็จ</button>` : ''}`
                                    : d.type === 'BL' && canAccessPage('RE')
                                    ? `<button onclick="convertDocument(${jsq(d.id)}, 'RE')" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold">➔ รับเงินออกใบเสร็จ</button>`
                                    : d.type === 'PO' && canAccessPage('RI')
                                    ? `<button onclick="convertDocument(${jsq(d.id)}, 'RI')" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold">➔ รับของเข้าสต็อก (RI)</button>`
                                    : d.type === 'RI' && !d.stockApplied && !isDocCancelled(d)
                                    ? `<button onclick="confirmReceiveStockFromRI(${jsq(d.id)})" class="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm">📦 กดรับเข้าแล้ว</button>`
                                    : ''
                                }
                                ${
                                  lockedForCurrentUser
                                    ? `<span class="text-[11px] text-slate-400 px-1.5" title="ต้องให้ BOSS แก้ไขให้"><i class="fa-solid fa-lock"></i> ห้ามแก้</span>`
                                    : `<button onclick="openDocModal(${jsq(d.type)}, ${jsq(d.id)})" class="px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs" title="แก้ไข"><i class="fa-solid fa-pen"></i></button>
                                       <button onclick="deleteDocument(${jsq(d.id)})" class="px-2 py-1 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs" title="ลบ"><i class="fa-solid fa-trash"></i></button>`
                                }
                              </div>
                            </td>
                          </tr>
                        `;
                      })
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

// ============================================================================
// PAGE 4: Inventory & Services (Matches Screenshot 1 in Blue & White + Excel Import/Export)
// ============================================================================
function renderInventoryPage(container) {
  ensureStockLogsDatabase();
  const isHistoryTab = inventoryFilterTab === 'HISTORY';

  const prods = db.products.filter((p) => {
    if (inventoryFilterTab === 'SERVICE' && p.type !== 'SERVICE') return false;
    if (inventoryFilterTab === 'NON_STOCK' && p.type !== 'NON_STOCK') return false;
    if (inventoryFilterTab === 'STOCK' && p.type !== 'STOCK') return false;
    if (inventoryFilterTab === 'LOW_STOCK' && !(p.type === 'STOCK' && Number(p.qty) <= Number(p.minQty || 1))) return false;
    if (inventoryStatusFilter !== 'ALL' && (p.stockStatus || 'พร้อมขาย') !== inventoryStatusFilter) return false;
    if (inventorySearchQuery.trim() !== '') {
      const q = inventorySearchQuery.toLowerCase();
      return (
        (p.code || '').toLowerCase().includes(q) ||
        (p.name || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filteredLogs = (db.stockLogs || []).filter((log) => {
    if (stockLogTypeFilter === 'IN' && log.actionType !== 'IN' && log.actionType !== 'REVERT_IN') return false;
    if (stockLogTypeFilter === 'OUT' && log.actionType !== 'OUT' && log.actionType !== 'REVERT_OUT') return false;
    if (stockLogTypeFilter === 'ADJUST' && log.actionType !== 'ADJUST') return false;
    if (inventorySearchQuery.trim() !== '') {
      const q = inventorySearchQuery.toLowerCase();
      return `${log.productCode} ${log.productName} ${log.docNo} ${log.note} ${log.byName}`.toLowerCase().includes(q);
    }
    return true;
  });

  container.innerHTML = `
    <div class="space-y-4">
      <!-- Top Filter Tabs & Actions (FlowAccount Style in Blue & White) -->
      <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-1.5">
          ${[
            { id: 'ALL', label: 'แสดงทั้งหมด', icon: 'fa-layer-group' },
            { id: 'SERVICE', label: 'บริการ', icon: 'fa-bell-concierge' },
            { id: 'NON_STOCK', label: 'สินค้าไม่นับสต็อก', icon: 'fa-box-open' },
            { id: 'STOCK', label: 'สินค้านับสต็อก', icon: 'fa-cubes' },
            { id: 'LOW_STOCK', label: 'สินค้าใกล้หมด', icon: 'fa-triangle-exclamation' },
            { id: 'HISTORY', label: `ประวัติรับเข้า-ตัดสต็อก (${esc((db.stockLogs || []).length)})`, icon: 'fa-clock-rotate-left' },
          ]
            .map(
              (tab) => `
            <button onclick="inventoryFilterTab=${jsq(tab.id)}; renderCurrentPage();"
                    class="px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${esc(inventoryFilterTab === tab.id
                        ? tab.id === 'HISTORY'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'bg-sky-600 text-white shadow-sm'
                        : tab.id === 'HISTORY'
                        ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700')}">
              <i class="fa-solid ${esc(tab.icon)}"></i> ${esc(tab.label)}
            </button>
          `
            )
            .join('')}
        </div>

        <div class="flex flex-wrap items-center gap-2">
          ${
            isHistoryTab
              ? `<div class="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
                   <i class="fa-solid fa-filter text-slate-400 text-xs"></i>
                   <select onchange="stockLogTypeFilter=this.value; renderCurrentPage();" class="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none">
                     <option value="ALL" ${esc(stockLogTypeFilter === 'ALL' ? 'selected' : '')}>ทุกความเคลื่อนไหว</option>
                     <option value="IN" ${esc(stockLogTypeFilter === 'IN' ? 'selected' : '')}>รับเข้า / คืนสต็อก (+)</option>
                     <option value="OUT" ${esc(stockLogTypeFilter === 'OUT' ? 'selected' : '')}>ตัดสต็อกออก (-)</option>
                     <option value="ADJUST" ${esc(stockLogTypeFilter === 'ADJUST' ? 'selected' : '')}>ปรับยอดตรวจนับ</option>
                   </select>
                 </div>`
              : `<div class="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5">
                   <i class="fa-solid fa-filter text-slate-400 text-xs"></i>
                   <select onchange="inventoryStatusFilter=this.value; renderCurrentPage();" class="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none">
                     <option value="ALL" ${esc(inventoryStatusFilter === 'ALL' ? 'selected' : '')}>สถานะสต็อก: ทั้งหมด</option>
                     ${PRODUCT_STATUS_OPTIONS.map(
                       (o) => `<option value="${esc(o.value)}" ${esc(inventoryStatusFilter === o.value ? 'selected' : '')}>${esc(o.value)}</option>`
                     ).join('')}
                   </select>
                 </div>`
          }
          <div class="relative">
            <i class="fa-solid fa-magnifying-glass absolute left-3 top-2.5 text-slate-400 text-xs"></i>
            <input id="inventorySearchInput" type="text" value="${esc(inventorySearchQuery)}" oninput="inventorySearchQuery=this.value; renderWithPreservedFocus('inventorySearchInput');"
                   placeholder="${esc(isHistoryTab ? 'ค้นหาสินค้า, เลขที่บิล, ผู้ทำรายการ...' : 'ค้นหาจาก ชื่อ, รหัสสินค้า...')}"
                   class="pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs md:text-sm w-56 focus:ring-2 focus:ring-sky-500 focus:outline-none" />
          </div>
          ${
            canAccessPage('RI')
              ? `<button onclick="openDocModal('RI')" class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm flex items-center gap-1.5">
                   <i class="fa-solid fa-boxes-packing"></i> + รับสินค้าเข้าสต็อก (RI)
                 </button>`
              : ''
          }
          ${
            isHistoryTab
              ? `<button onclick="exportStockLogsToExcel()" class="px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5">
                   <i class="fa-solid fa-file-excel text-emerald-600"></i> ส่งออกประวัติ Excel
                 </button>`
              : `<button onclick="document.getElementById('excelFileInput').click()" class="px-3.5 py-2 rounded-xl border border-sky-600 text-sky-700 hover:bg-sky-50 text-xs font-semibold flex items-center gap-1.5">
                   <i class="fa-solid fa-file-import"></i> นำเข้า Excel
                 </button>
                 <button onclick="exportInventoryToExcel()" class="px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5">
                   <i class="fa-solid fa-file-excel text-emerald-600"></i> ส่งออก Excel
                 </button>
                 <button onclick="openProductModal()" class="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-sm flex items-center gap-1.5">
                   <i class="fa-solid fa-plus"></i> สร้างใหม่
                 </button>`
          }
        </div>
      </div>

      ${
        isHistoryTab
          ? `
        <!-- Stock Movement History Table (ประวัติรับเข้า-ตัดสต็อก พร้อมวันที่และเวลา) -->
        <div class="fa-table-container">
          <div class="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-emerald-50/40">
            <div>
              <div class="font-bold text-slate-800 text-sm flex items-center gap-2">
                <i class="fa-solid fa-clock-rotate-left text-emerald-600"></i> ประวัติการรับเข้าและตัดสต็อกสินค้าทั้งหมด (${esc(filteredLogs.length)} รายการ)
              </div>
              <div class="text-xs text-slate-500">บันทึกอัตโนมัติทุกครั้งที่มีการรับสินค้าเข้า (RI), วางบิล (BL), ออกใบเสร็จ (RE), ขายสด (CS), ยกเลิกบิล หรือตรวจนับสต็อก</div>
            </div>
          </div>
          <div class="overflow-x-auto">
            <table class="fa-table">
              <thead>
                <tr>
                  <th>วันที่ & เวลา</th>
                  <th class="text-center">ประเภท</th>
                  <th>รหัส / ชื่อสินค้า</th>
                  <th class="text-right">ยอดก่อนหน้า</th>
                  <th class="text-right">จำนวน (+/-)</th>
                  <th class="text-right">คงเหลือหลังปรับ</th>
                  <th>เอกสารอ้างอิง / รายละเอียด</th>
                  <th>ผู้ทำรายการ</th>
                </tr>
              </thead>
              <tbody>
                ${
                  filteredLogs.length === 0
                    ? `<tr><td colspan="8" class="text-center py-10 text-slate-400">ยังไม่มีประวัติการเคลื่อนไหวสต็อกที่ตรงกับเงื่อนไข</td></tr>`
                    : filteredLogs
                        .map((log) => {
                          const dt = fmtDateTimeThai(log.timestamp);
                          const m = getStockLogActionMeta(log.actionType);
                          const isPos = Number(log.qtyChange) > 0;
                          const isNeg = Number(log.qtyChange) < 0;
                          const qtyLabel = `${esc(isPos ? '+' : '')}${esc(Number(log.qtyChange))}`;
                          return `
                            <tr>
                              <td class="whitespace-nowrap">
                                <div class="font-bold text-slate-800 text-xs">${esc(dt.dateStr)}</div>
                                <div class="text-[11px] text-sky-700 font-mono"><i class="fa-regular fa-clock mr-0.5"></i>${esc(dt.timeStr)} น.</div>
                              </td>
                              <td class="text-center">
                                <span class="badge ${esc(m.badgeClass)}"><i class="fa-solid ${esc(m.icon)}"></i> ${esc(m.label)}</span>
                              </td>
                              <td>
                                <div class="font-bold text-slate-800 text-xs">${esc(log.productCode)}</div>
                                <div class="text-xs text-slate-600 max-w-xs truncate" title="${esc(log.productName)}">${esc(log.productName)}</div>
                              </td>
                              <td class="text-right text-slate-500 text-xs">${esc(Number(log.qtyBefore))} ${esc(log.unit)}</td>
                              <td class="text-right font-extrabold text-sm ${esc(isPos ? 'text-emerald-600' : isNeg ? 'text-rose-600' : 'text-sky-700')}">
                                ${esc(qtyLabel)} ${esc(log.unit)}
                              </td>
                              <td class="text-right font-bold text-slate-800">${esc(Number(log.qtyAfter))} ${esc(log.unit)}</td>
                              <td>
                                ${
                                  log.docId && db.documents.some((d) => d.id === log.docId)
                                    ? `<button onclick="openPreviewModal(${jsq(log.docId)})" class="font-bold text-sky-700 hover:underline text-xs block text-left">${esc(log.docNo)}</button>`
                                    : log.docNo
                                    ? `<div class="font-semibold text-slate-700 text-xs">${esc(log.docNo)}</div>`
                                    : ''
                                }
                                <div class="text-[11px] text-slate-500">${esc(log.note || '-')}</div>
                              </td>
                              <td>
                                <span class="badge badge-slate">${esc(log.byName || '-')}</span>
                              </td>
                            </tr>
                          `;
                        })
                        .join('')
                }
              </tbody>
            </table>
          </div>
        </div>
      `
          : `
        <!-- Inventory Table -->
        <div class="fa-table-container">
          <div class="overflow-x-auto">
            <table class="fa-table">
              <thead>
                <tr>
                  <th class="w-16 text-center">รูปภาพ</th>
                  <th>รหัสสินค้า</th>
                  <th>ชื่อสินค้า / รายละเอียดอะไหล่</th>
                  ${canSeeCost() ? `<th class="text-right">ราคาทุน/หน่วย</th>` : ''}
                  <th class="text-right">ราคาขายต่อหน่วย</th>
                  <th class="text-right">จำนวนคงคลัง</th>
                  <th>หมวดสินค้า</th>
                  <th class="text-center">สถานะ / การนับสต็อก (คลิกปรับได้)</th>
                  <th class="text-center">จัดการ</th>
                </tr>
              </thead>
              <tbody>
                ${
                  prods.length === 0
                    ? `<tr><td colspan="${esc(canSeeCost() ? 9 : 8)}" class="text-center py-10 text-slate-400">ยังไม่มีรายการสินค้า/บริการ กดปุ่ม "+ สร้างใหม่" หรือ "นำเข้า Excel" เพื่อเริ่มต้น</td></tr>`
                    : prods
                        .map((p) => {
                          const isLow = p.type === 'STOCK' && Number(p.qty) <= Number(p.minQty || 1);
                          const isInactive = (p.stockStatus || '').includes('ปิดใช้งาน');
                          const logCount = (db.stockLogs || []).filter((l) => l.productId === p.id || l.productCode === p.code).length;
                          const thumbHtml = p.image
                            ? `<button type="button" onclick="openImageLightbox(${jsq(p.id)})" title="คลิกเพื่อดูรูปขนาดใหญ่" class="w-11 h-11 rounded-lg overflow-hidden border border-slate-200 bg-white shadow-xs hover:ring-2 hover:ring-sky-400 transition mx-auto block">
                                 <img src="${esc(p.image)}" alt="${esc(p.name || '')}" class="w-full h-full object-cover" loading="lazy" />
                               </button>`
                            : `<button type="button" onclick="openProductModal(${jsq(p.id)})" title="คลิกเพื่อเพิ่มรูปสินค้า" class="w-11 h-11 rounded-lg border border-dashed border-slate-300 bg-slate-50 hover:bg-sky-50 hover:border-sky-300 text-slate-300 hover:text-sky-500 flex items-center justify-center mx-auto transition">
                                 <i class="fa-solid fa-image text-sm"></i>
                               </button>`;
                          return `
                      <tr class="${esc(isInactive ? 'opacity-60 bg-rose-50/30' : '')}">
                        <td class="text-center">${thumbHtml}</td>
                        <td class="font-bold text-slate-800 whitespace-nowrap">
                          <i class="fa-solid ${esc(p.type === 'SERVICE' ? 'fa-screwdriver-wrench text-sky-600' : p.type === 'NON_STOCK' ? 'fa-box-open text-indigo-500' : 'fa-cube text-slate-500')} mr-1.5"></i>
                          ${esc(p.code)}
                        </td>
                        <td>
                          <div class="font-medium text-slate-800 ${esc(isInactive ? 'line-through' : '')}">${esc(p.name)}</div>
                          <div class="text-xs text-slate-400">(${esc(p.code)})</div>
                        </td>
                        ${canSeeCost() ? `<td class="text-right text-slate-500">${esc(fmtMoney(p.cost))}</td>` : ''}
                        <td class="text-right font-bold text-sky-700">${esc(fmtMoney(p.price))}</td>
                        <td class="text-right">
                          ${
                            p.type === 'SERVICE'
                              ? `<span class="text-xs text-slate-400">บริการ (${esc(p.unit)})</span>`
                              : p.type === 'NON_STOCK'
                              ? `<span class="text-xs text-indigo-600 font-medium">ไม่นับสต็อก (${esc(p.unit)})</span>`
                              : `<div class="font-bold ${esc(isLow ? 'text-rose-600' : 'text-slate-800')}">${esc(Number(p.qty).toFixed(2))}</div>
                                 <div class="text-[11px] text-slate-400">${esc(p.unit)}</div>`
                          }
                        </td>
                        <td>
                          <span class="badge badge-blue">${esc(p.category || '-')}</span>
                        </td>
                        <td class="text-center">
                          ${renderProductStatusControl(p)}
                        </td>
                        <td class="text-center">
                          <div class="flex items-center justify-center gap-1.5">
                            ${
                              p.type === 'STOCK'
                                ? `<button onclick="openProductStockHistoryModal(${jsq(p.id)})" class="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold whitespace-nowrap" title="ดูประวัติรับเข้า-ตัดออกของสินค้านี้">
                                     <i class="fa-solid fa-clock-rotate-left mr-0.5"></i>ประวัติ (${esc(logCount)})
                                   </button>`
                                : ''
                            }
                            <button onclick="openProductModal(${jsq(p.id)})" class="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs">แก้ไข</button>
                            ${
                              isBoss()
                                ? `<button onclick="deleteProduct(${jsq(p.id)})" class="px-2 py-1 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs"><i class="fa-solid fa-trash"></i></button>`
                                : ''
                            }
                          </div>
                        </td>
                      </tr>
                    `;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      `
      }
    </div>
  `;
}

function openProductStockHistoryModal(prodId) {
  ensureStockLogsDatabase();
  const p = db.products.find((x) => x.id === prodId);
  if (!p) return;

  const logs = (db.stockLogs || []).filter((l) => l.productId === p.id || (l.productCode && l.productCode === p.code));
  document.getElementById('stockHistoryModalTitle').innerHTML = `<i class="fa-solid fa-clock-rotate-left"></i> ประวัติสต็อก: ${esc(p.code)} — ${esc(p.name)}`;
  document.getElementById('stockHistoryModalSub').textContent = `คงเหลือปัจจุบัน: ${Number(p.qty)} ${p.unit} ${canSeeCost() ? `| ราคาทุน ฿${fmtMoney(p.cost)} ` : ''}| ราคาขาย ฿${fmtMoney(p.price)} | ทั้งหมด ${logs.length} รายการ`;

  const body = document.getElementById('stockHistoryModalBody');
  if (logs.length === 0) {
    body.innerHTML = `<div class="p-10 text-center text-slate-400 text-sm">ยังไม่มีประวัติการรับเข้าหรือตัดสต็อกของสินค้านี้</div>`;
  } else {
    body.innerHTML = `
      <div class="overflow-x-auto border border-slate-200 rounded-xl">
        <table class="fa-table">
          <thead>
            <tr>
              <th>วันที่ & เวลา</th>
              <th class="text-center">ประเภท</th>
              <th class="text-right">ยอดก่อนหน้า</th>
              <th class="text-right">จำนวน (+/-)</th>
              <th class="text-right">คงเหลือ</th>
              <th>เอกสาร / รายละเอียด</th>
              <th>ผู้ทำรายการ</th>
            </tr>
          </thead>
          <tbody>
            ${logs
              .map((log) => {
                const dt = fmtDateTimeThai(log.timestamp);
                const m = getStockLogActionMeta(log.actionType);
                const isPos = Number(log.qtyChange) > 0;
                const isNeg = Number(log.qtyChange) < 0;
                return `
                  <tr>
                    <td class="whitespace-nowrap">
                      <div class="font-bold text-slate-800 text-xs">${esc(dt.dateStr)}</div>
                      <div class="text-[11px] text-sky-700 font-mono">${esc(dt.timeStr)} น.</div>
                    </td>
                    <td class="text-center"><span class="badge ${esc(m.badgeClass)}">${esc(m.label)}</span></td>
                    <td class="text-right text-slate-500 text-xs">${esc(Number(log.qtyBefore))} ${esc(log.unit)}</td>
                    <td class="text-right font-extrabold ${esc(isPos ? 'text-emerald-600' : isNeg ? 'text-rose-600' : 'text-sky-700')}">
                      ${esc(isPos ? '+' : '')}${esc(Number(log.qtyChange))} ${esc(log.unit)}
                    </td>
                    <td class="text-right font-bold text-slate-800">${esc(Number(log.qtyAfter))} ${esc(log.unit)}</td>
                    <td>
                      ${
                        log.docId && db.documents.some((d) => d.id === log.docId)
                          ? `<button onclick="closeStockHistoryModal(); openPreviewModal(${jsq(log.docId)})" class="font-bold text-sky-700 hover:underline text-xs">${esc(log.docNo)}</button>`
                          : log.docNo
                          ? `<span class="font-semibold text-slate-700 text-xs">${esc(log.docNo)}</span>`
                          : ''
                      }
                      <div class="text-[11px] text-slate-500">${esc(log.note || '-')}</div>
                    </td>
                    <td><span class="badge badge-slate">${esc(log.byName || '-')}</span></td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  document.getElementById('stockHistoryModal').classList.remove('hidden');
}

function closeStockHistoryModal() {
  document.getElementById('stockHistoryModal').classList.add('hidden');
}

function exportStockLogsToExcel() {
  if (typeof XLSX === 'undefined') return;
  ensureStockLogsDatabase();
  const rows = (db.stockLogs || []).map((log) => {
    const dt = fmtDateTimeThai(log.timestamp);
    const m = getStockLogActionMeta(log.actionType);
    return {
      วันที่: dt.dateStr,
      เวลา: dt.timeStr,
      ประเภท: m.label,
      รหัสสินค้า: log.productCode,
      ชื่อสินค้า: log.productName,
      ยอดก่อนหน้า: log.qtyBefore,
      จำนวนเปลี่ยนแปลง: log.qtyChange,
      คงเหลือหลังปรับ: log.qtyAfter,
      หน่วย: log.unit,
      เลขที่เอกสาร: log.docNo || '-',
      รายละเอียด: log.note || '-',
      ผู้ทำรายการ: log.byName || '-',
    };
  });
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'StockLogs_LPCarService');
  XLSX.writeFile(wb, `ประวัติรับเข้าตัดสต็อก_LPCarService_${new Date().toISOString().slice(0, 10)}.xlsx`);
  showToast('ส่งออกไฟล์ประวัติรับเข้า-ตัดสต็อกเป็น Excel สำเร็จ!', 'success');
}

// ============================================================================
// PAGE 4.5: Contacts, Establishments & Vehicles Directory (ทะเบียนลูกค้า / สถานประกอบการ & รุ่นรถ)
// ============================================================================
function renderContactsPage(container) {
  ensureContactsDatabase();
  const categories = getContactCategories();
  const q = contactSearchQuery.trim().toLowerCase();

  const list = (db.contacts || []).filter((c) => {
    if (contactCategoryFilter !== 'ALL' && c.category !== contactCategoryFilter) return false;
    if (q) {
      const hay = `${c.name || ''} ${c.category || ''} ${c.phone || ''} ${c.address || ''} ${c.taxId || ''} ${(c.vehicles || []).join(' ')}`.toLowerCase();
      return hay.includes(q);
    }
    return true;
  });

  container.innerHTML = `
    <div class="space-y-4">
      <!-- Top Category Filter Tabs & Actions -->
      <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-1.5">
            <button onclick="contactCategoryFilter='ALL'; renderCurrentPage();"
                    class="px-3 py-1.5 rounded-xl text-xs font-semibold transition ${esc(contactCategoryFilter === 'ALL' ? 'bg-sky-600 text-white shadow-sm' : 'bg-slate-100 hover:bg-slate-200 text-slate-700')}">
              ทั้งหมด (${esc(db.contacts.length)})
            </button>
            ${categories
              .map((cat) => {
                const cnt = db.contacts.filter((c) => c.category === cat).length;
                return `
                  <button onclick="contactCategoryFilter=${jsq(cat)}; renderCurrentPage();"
                          class="px-3 py-1.5 rounded-xl text-xs font-semibold transition ${esc(contactCategoryFilter === cat ? 'bg-sky-600 text-white shadow-sm' : 'bg-slate-100 hover:bg-slate-200 text-slate-700')}">
                    ${esc(cat)} (${esc(cnt)})
                  </button>
                `;
              })
              .join('')}
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <div class="relative">
              <i class="fa-solid fa-magnifying-glass absolute left-3 top-2.5 text-slate-400 text-xs"></i>
              <input id="contactSearchInput" type="text" value="${esc(contactSearchQuery)}" oninput="contactSearchQuery=this.value; renderWithPreservedFocus('contactSearchInput');"
                     placeholder="ค้นหาชื่อ, เบอร์โทร, รุ่นรถ, ทะเบียน..."
                     class="pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs md:text-sm w-60 focus:ring-2 focus:ring-sky-500 focus:outline-none" />
            </div>
            <button onclick="addCustomContactCategory()" class="px-3 py-2 rounded-xl border border-sky-600 text-sky-700 hover:bg-sky-50 text-xs font-semibold flex items-center gap-1.5">
              <i class="fa-solid fa-folder-plus"></i> เพิ่มหมวดหมู่ใหม่
            </button>
            <button onclick="openContactModal()" class="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-sm flex items-center gap-1.5">
              <i class="fa-solid fa-user-plus"></i> เพิ่มลูกค้า / สถานประกอบการ
            </button>
          </div>
        </div>
      </div>

      <!-- Contacts Table -->
      <div class="fa-table-container">
        <div class="overflow-x-auto">
          <table class="fa-table">
            <thead>
              <tr>
                <th>ชื่อลูกค้า / สถานประกอบการ</th>
                <th class="text-center">หมวดหมู่ (คลิกเปลี่ยนได้)</th>
                <th>เบอร์โทร & ที่อยู่</th>
                <th>รายการรถ / รุ่นรถ & ทะเบียนรถ</th>
                <th class="text-center">ออกเอกสารด่วน / จัดการ</th>
              </tr>
            </thead>
            <tbody>
              ${
                list.length === 0
                  ? `<tr><td colspan="5" class="text-center py-10 text-slate-400">ไม่พบรายชื่อลูกค้า / สถานประกอบการในหมวดนี้ กด "+ เพิ่มลูกค้า / สถานประกอบการ" ด้านบนได้เลยครับ</td></tr>`
                  : list
                      .map((c) => {
                        const catColor = getContactCategoryColor(c.category);
                        const docCount = db.documents.filter(
                          (d) => (d.partyName || '').trim().toLowerCase() === (c.name || '').trim().toLowerCase()
                        ).length;
                        const isVendorCat =
                          (c.category || '').includes('ร้านอะไหล่') ||
                          (c.category || '').includes('ผู้จำหน่าย') ||
                          (c.category || '').includes('โรงกลึง');
                        return `
                          <tr>
                            <td>
                              <div class="font-bold text-slate-800">${esc(c.name)}</div>
                              <div class="text-[11px] text-slate-400 mt-0.5">ประวัติเอกสาร ${esc(docCount)} ฉบับ${c.notes ? ` • ${esc(c.notes)}` : ''}</div>
                            </td>
                            <td class="text-center">
                              <select onchange="changeContactCategory(${jsq(c.id)}, this.value)" class="status-select status-select-${esc(catColor)}" title="คลิกเพื่อย้ายหมวดหมู่">
                                ${categories
                                  .map(
                                    (cat) =>
                                      `<option value="${esc(cat)}" ${esc(cat === c.category ? 'selected' : '')} style="background:#fff;color:#0f172a;">${esc(cat)}</option>`
                                  )
                                  .join('')}
                              </select>
                            </td>
                            <td>
                              <div class="text-xs font-medium text-slate-700">${esc(c.phone || '-')}</div>
                              ${c.taxId ? `<div class="text-[11px] text-sky-700">เลขผู้เสียภาษี: ${esc(c.taxId)}</div>` : ''}
                              ${c.address ? `<div class="text-[11px] text-slate-500 max-w-xs truncate" title="${esc(c.address)}">${esc(c.address)}</div>` : ''}
                            </td>
                            <td>
                              <div class="flex flex-wrap gap-1.5 max-w-md">
                                ${
                                  (c.vehicles || []).length === 0
                                    ? `<span class="text-xs text-slate-400">ยังไม่ระบุรุ่นรถ</span>`
                                    : (c.vehicles || [])
                                        .map(
                                          (v, idx) => `
                                            <button type="button" onclick="createDocForContactAndVehicle(${jsq(c.id)}, ${idx}, ${jsq(isVendorCat ? 'PO' : canAccessPage('QT') ? 'QT' : 'CS')})"
                                                    title="คลิกเพื่อดึงข้อมูลลูกค้าและรถคันนี้ไปสร้างเอกสารทันที"
                                                    class="text-xs font-medium text-sky-800 bg-sky-50 hover:bg-sky-100 px-2.5 py-1 rounded-lg border border-sky-200 inline-flex items-center gap-1 transition text-left">
                                              <i class="fa-solid fa-car text-sky-600 text-[10px]"></i> ${esc(v)}
                                            </button>`
                                        )
                                        .join('')
                                }
                                <button type="button" onclick="openContactModal(${jsq(c.id)})" class="text-[11px] text-slate-500 hover:text-sky-700 px-2 py-1 rounded-lg border border-dashed border-slate-300 hover:border-sky-400">
                                  + เพิ่ม/แก้รถ
                                </button>
                              </div>
                            </td>
                            <td class="text-center">
                              <div class="flex flex-wrap items-center justify-center gap-1.5">
                                ${
                                  isVendorCat
                                    ? `${canAccessPage('PO') ? `<button onclick="createDocForContactAndVehicle(${jsq(c.id)}, 0, 'PO')" class="px-2 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-semibold">+ PO</button>` : ''}
                                       ${canAccessPage('RI') ? `<button onclick="createDocForContactAndVehicle(${jsq(c.id)}, 0, 'RI')" class="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold">+ RI</button>` : ''}
                                       ${canAccessPage('EXP') ? `<button onclick="createDocForContactAndVehicle(${jsq(c.id)}, 0, 'EXP')" class="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold">+ EXP</button>` : ''}`
                                    : `${canAccessPage('QT') ? `<button onclick="createDocForContactAndVehicle(${jsq(c.id)}, 0, 'QT')" class="px-2 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-semibold">+ QT</button>` : ''}
                                       ${canAccessPage('BL') ? `<button onclick="createDocForContactAndVehicle(${jsq(c.id)}, 0, 'BL')" class="px-2 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold">+ BL</button>` : ''}
                                       ${canAccessPage('RE') ? `<button onclick="createDocForContactAndVehicle(${jsq(c.id)}, 0, 'RE')" class="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold">+ RE</button>` : ''}
                                       ${canAccessPage('CS') ? `<button onclick="createDocForContactAndVehicle(${jsq(c.id)}, 0, 'CS')" class="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold">+ ขายสด</button>` : ''}`
                                }
                                <button onclick="openContactModal(${jsq(c.id)})" class="px-2 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs" title="แก้ไขข้อมูลลูกค้าและรุ่นรถ">
                                  <i class="fa-solid fa-pen"></i>
                                </button>
                                ${
                                  isBoss()
                                    ? `<button onclick="deleteContact(${jsq(c.id)})" class="px-2 py-1 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs" title="ลบรายชื่อ"><i class="fa-solid fa-trash"></i></button>`
                                    : ''
                                }
                              </div>
                            </td>
                          </tr>
                        `;
                      })
                      .join('')
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function addCustomContactCategory(targetSelectEl = null) {
  const name = prompt('กรอกชื่อหมวดหมู่ใหม่ (เช่น อู่พันธมิตร, บริษัทประกันภัย, หน่วยงานราชการ):');
  if (!name || !name.trim()) return null;
  const clean = name.trim();
  const cats = getContactCategories();
  if (!cats.includes(clean)) {
    cats.push(clean);
    saveDatabase();
  }
  if (targetSelectEl) {
    populateCategorySelectOptions(targetSelectEl, clean, true);
  }
  if (currentPage === 'contacts') renderCurrentPage();
  showToast(`เพิ่มหมวดหมู่ "${clean}" เรียบร้อยแล้ว`, 'success');
  return clean;
}

function populateCategorySelectOptions(selectEl, selectedValue = '', includeAddNew = true) {
  if (!selectEl) return;
  const cats = getContactCategories();
  const sel = selectedValue && cats.includes(selectedValue) ? selectedValue : cats[0];
  selectEl.innerHTML =
    cats.map((cat) => `<option value="${esc(cat)}" ${esc(cat === sel ? 'selected' : '')}>${esc(cat)}</option>`).join('') +
    (includeAddNew ? `<option value="__ADD_NEW__">➕ เพิ่มหมวดหมู่ใหม่...</option>` : '');
}

function changeContactCategory(contactId, newCategory) {
  const c = (db.contacts || []).find((x) => x.id === contactId);
  if (!c) return;
  c.category = newCategory;
  c.updatedAt = new Date().toISOString().slice(0, 10);
  saveDatabase();
  renderCurrentPage();
  showToast(`ย้าย "${c.name}" ไปไว้ในหมวด "${newCategory}" แล้ว`, 'success');
}

// ============================================================================
// Contact CRUD Modal (เพิ่ม / แก้ไขประวัติลูกค้า สถานประกอบการ หมวดหมู่ และรุ่นรถ)
// ============================================================================
let contactModalVehicles = [];

function openContactModal(contactId = null) {
  ensureContactsDatabase();
  const catEl = document.getElementById('contactCategoryInput');

  if (contactId) {
    const c = db.contacts.find((x) => x.id === contactId);
    if (!c) return;
    document.getElementById('contactModalTitle').innerHTML = `<i class="fa-solid fa-user-pen"></i> แก้ไขประวัติ: ${esc(c.name)}`;
    document.getElementById('contactEditId').value = c.id;
    document.getElementById('contactNameInput').value = c.name || '';
    populateCategorySelectOptions(catEl, c.category, true);
    document.getElementById('contactPhoneInput').value = c.phone || '';
    document.getElementById('contactTaxIdInput').value = c.taxId || '';
    document.getElementById('contactAddressInput').value = c.address || '';
    document.getElementById('contactNotesInput').value = c.notes || '';
    contactModalVehicles = [...(c.vehicles || [])];
    if (contactModalVehicles.length === 0) contactModalVehicles.push('');
  } else {
    document.getElementById('contactModalTitle').innerHTML = `<i class="fa-solid fa-user-plus"></i> เพิ่มประวัติลูกค้า / สถานประกอบการใหม่`;
    document.getElementById('contactEditId').value = '';
    document.getElementById('contactNameInput').value = '';
    const defaultCat = contactCategoryFilter !== 'ALL' ? contactCategoryFilter : 'ลูกค้าทั่วไป';
    populateCategorySelectOptions(catEl, defaultCat, true);
    document.getElementById('contactPhoneInput').value = '';
    document.getElementById('contactTaxIdInput').value = '';
    document.getElementById('contactAddressInput').value = '';
    document.getElementById('contactNotesInput').value = '';
    contactModalVehicles = [''];
  }

  renderContactModalVehicleRows();
  document.getElementById('contactModal').classList.remove('hidden');
}

function closeContactModal() {
  document.getElementById('contactModal').classList.add('hidden');
}

function handleContactModalCategoryChange(selectEl) {
  if (selectEl.value === '__ADD_NEW__') {
    const created = addCustomContactCategory(selectEl);
    if (!created) {
      populateCategorySelectOptions(selectEl, getContactCategories()[0], true);
    }
  }
}

function renderContactModalVehicleRows() {
  const container = document.getElementById('contactVehiclesContainer');
  if (!container) return;
  container.innerHTML = contactModalVehicles
    .map(
      (v, idx) => `
      <div class="flex items-center gap-2">
        <span class="text-xs font-bold text-sky-700 w-5 text-center">${esc(idx + 1)}.</span>
        <input type="text" value="${esc(v || '')}"
               oninput="contactModalVehicles[${idx}] = this.value"
               placeholder="เช่น Toyota Revo ขก1234ชม. ปี2020 เลขไมล์ 85,000"
               class="flex-1 px-3 py-1.5 rounded-lg border border-sky-200 bg-white text-xs md:text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none" />
        <button type="button" onclick="removeContactVehicleInputRow(${idx})" class="px-2 py-1.5 rounded-lg text-rose-500 hover:bg-rose-50 text-xs" title="ลบคันนี้">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      </div>
    `
    )
    .join('');
}

function addContactVehicleInputRow() {
  contactModalVehicles.push('');
  renderContactModalVehicleRows();
}

function removeContactVehicleInputRow(idx) {
  contactModalVehicles.splice(idx, 1);
  if (contactModalVehicles.length === 0) contactModalVehicles.push('');
  renderContactModalVehicleRows();
}

function saveContactFromModal() {
  const editId = document.getElementById('contactEditId').value;
  const name = document.getElementById('contactNameInput').value.trim();
  const category = document.getElementById('contactCategoryInput').value;
  const phone = document.getElementById('contactPhoneInput').value.trim();
  const taxId = document.getElementById('contactTaxIdInput').value.trim();
  const address = document.getElementById('contactAddressInput').value.trim();
  const notes = document.getElementById('contactNotesInput').value.trim();
  const vehicles = contactModalVehicles.map((v) => String(v || '').trim()).filter(Boolean);

  if (!name) {
    showToast('กรุณาระบุชื่อลูกค้า หรือ ชื่อสถานประกอบการ', 'warning');
    return;
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  let savedContact = null;

  if (editId) {
    const idx = db.contacts.findIndex((c) => c.id === editId);
    if (idx !== -1) {
      db.contacts[idx] = {
        ...db.contacts[idx],
        name,
        category: category === '__ADD_NEW__' ? 'ลูกค้าทั่วไป' : category,
        phone,
        taxId,
        address,
        notes,
        vehicles,
        updatedAt: todayIso,
      };
      savedContact = db.contacts[idx];
    }
  } else {
    savedContact = {
      id: `CNT_${Date.now()}`,
      name,
      category: category === '__ADD_NEW__' ? 'ลูกค้าทั่วไป' : category,
      phone,
      taxId,
      address,
      notes,
      vehicles,
      updatedAt: todayIso,
    };
    db.contacts.unshift(savedContact);
  }

  saveDatabase();
  closeContactModal();
  renderCurrentPage();

  // ถ้าเปิดหน้าต่างสร้างเอกสารค้างไว้อยู่ ให้ดึงข้อมูลที่เพิ่งบันทึกเข้าเอกสารให้เลย
  const docModal = document.getElementById('docModal');
  if (docModal && !docModal.classList.contains('hidden') && savedContact) {
    selectContactForDoc(savedContact.id, 0);
  } else {
    showToast(`บันทึกประวัติ "${name}" (หมวด: ${savedContact.category}) เรียบร้อยแล้ว`, 'success');
  }
}

function deleteContact(contactId) {
  if (!isBoss()) {
    showToast('เฉพาะเจ้าของกิจการเท่านั้นที่ลบรายชื่อประวัติลูกค้าได้', 'warning');
    return;
  }
  const c = db.contacts.find((x) => x.id === contactId);
  if (!c) return;
  if (!confirm(`ยืนยันการลบประวัติ "${c.name}" ออกจากทะเบียน? (เอกสารเดิมที่เคยออกไปแล้วจะไม่ถูกลบ)`)) return;
  db.contacts = db.contacts.filter((x) => x.id !== contactId);
  saveDatabase();
  renderCurrentPage();
  showToast(`ลบประวัติ "${c.name}" แล้ว`, 'info');
}

// ============================================================================
// Contact & Vehicle Picker Modal (ดึงประวัติลูกค้า/สถานประกอบการและรุ่นรถเข้าบิล)
// ============================================================================
function openContactPickerModal() {
  ensureContactsDatabase();
  document.getElementById('contactPickerSearch').value = '';
  const catSel = document.getElementById('contactPickerCategory');
  const cats = getContactCategories();
  catSel.innerHTML =
    `<option value="ALL">ทุกหมวดหมู่ (${esc(db.contacts.length)})</option>` +
    cats
      .map((cat) => {
        const cnt = db.contacts.filter((c) => c.category === cat).length;
        return `<option value="${esc(cat)}">${esc(cat)} (${esc(cnt)})</option>`;
      })
      .join('');
  renderContactPickerList();
  document.getElementById('contactPickerModal').classList.remove('hidden');
}

function closeContactPickerModal() {
  document.getElementById('contactPickerModal').classList.add('hidden');
}

function renderContactPickerList() {
  const q = (document.getElementById('contactPickerSearch')?.value || '').trim().toLowerCase();
  const cat = document.getElementById('contactPickerCategory')?.value || 'ALL';
  const container = document.getElementById('contactPickerList');
  if (!container) return;

  const filtered = (db.contacts || []).filter((c) => {
    if (cat !== 'ALL' && c.category !== cat) return false;
    if (q) {
      const hay = `${c.name || ''} ${c.category || ''} ${c.phone || ''} ${c.address || ''} ${c.taxId || ''} ${(c.vehicles || []).join(' ')}`.toLowerCase();
      return hay.includes(q);
    }
    return true;
  });

  if (filtered.length === 0) {
    container.innerHTML = `<div class="p-8 text-center text-slate-400 text-sm">ไม่พบประวัติที่ค้นหา — กดปุ่ม "+ เพิ่มรายชื่อใหม่" ด้านบนเพื่อสร้างได้เลย</div>`;
    return;
  }

  container.innerHTML = filtered
    .map((c) => {
      const catColor = getContactCategoryColor(c.category);
      return `
        <div class="p-3.5 hover:bg-sky-50/60 transition flex flex-wrap items-start justify-between gap-3">
          <div class="space-y-1.5 flex-1 min-w-[240px]">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-bold text-slate-800 text-sm">${esc(c.name)}</span>
              <span class="badge badge-${esc(catColor)}">${esc(c.category)}</span>
            </div>
            <div class="text-xs text-slate-500">
              ${c.phone ? `<i class="fa-solid fa-phone text-sky-600 mr-1"></i>${esc(c.phone)}` : 'ไม่ระบุเบอร์โทร'}
              ${c.address ? ` &nbsp;|&nbsp; ${esc(c.address)}` : ''}
              ${c.taxId ? ` &nbsp;|&nbsp; เลขผู้เสียภาษี: ${esc(c.taxId)}` : ''}
            </div>
            ${
              (c.vehicles || []).length > 0
                ? `<div class="flex flex-wrap gap-1.5 pt-1">
                    ${c.vehicles
                      .map(
                        (v, idx) => `
                        <button type="button" onclick="selectContactForDoc(${jsq(c.id)}, ${idx})"
                                class="px-2.5 py-1 rounded-lg bg-sky-100 hover:bg-sky-600 hover:text-white text-sky-900 text-xs font-semibold transition flex items-center gap-1">
                          <i class="fa-solid fa-car text-[10px]"></i> เลือกรถ: ${esc(v)}
                        </button>`
                      )
                      .join('')}
                   </div>`
                : ''
            }
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" onclick="selectContactForDoc(${jsq(c.id)}, 0)" class="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm">
              + ใช้ข้อมูลนี้
            </button>
            <button type="button" onclick="closeContactPickerModal(); openContactModal(${jsq(c.id)});" class="px-2.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs" title="แก้ไขข้อมูลลูกค้า/รุ่นรถ">
              <i class="fa-solid fa-pen"></i>
            </button>
          </div>
        </div>
      `;
    })
    .join('');
}

function selectContactForDoc(contactId, vehicleIdx = 0) {
  const c = (db.contacts || []).find((x) => x.id === contactId);
  if (!c) return;

  const fullAddress = c.taxId && !(c.address || '').includes(c.taxId)
    ? `${c.address ? c.address + ' | ' : ''}เลขผู้เสียภาษี ${c.taxId}`
    : c.address || '';

  document.getElementById('docPartyName').value = c.name || '';
  document.getElementById('docPartyPhone').value = c.phone || '';
  document.getElementById('docPartyAddress').value = fullAddress;

  const catEl = document.getElementById('docContactCategory');
  if (catEl) populateCategorySelectOptions(catEl, c.category, true);

  const chosenVeh = (c.vehicles || [])[vehicleIdx] || (c.vehicles || [])[0] || '';
  if (chosenVeh) {
    document.getElementById('docProjectVehicle').value = chosenVeh;
  }

  renderDocQuickVehicleChips(c);

  const badge = document.getElementById('docSelectedContactBadge');
  if (badge) {
    badge.textContent = `✓ ดึงประวัติ: ${c.name} (${c.category})`;
    badge.classList.remove('hidden');
  }

  closeContactPickerModal();
  showToast(`ดึงประวัติ "${c.name}"${chosenVeh ? ` + รถ "${chosenVeh}"` : ''} แล้ว (แก้ไขเพิ่มเติมได้ทันที)`, 'success');
}

function renderDocQuickVehicleChips(contact) {
  const chipsEl = document.getElementById('docQuickVehicleChips');
  if (!chipsEl) return;
  if (!contact || !Array.isArray(contact.vehicles) || contact.vehicles.length === 0) {
    chipsEl.innerHTML = '';
    return;
  }
  chipsEl.innerHTML =
    `<span class="text-[10px] text-slate-500 self-center mr-0.5">รถของลูกค้า:</span>` +
    contact.vehicles
      .map(
        (v) => `
        <button type="button" onclick="document.getElementById('docProjectVehicle').value=${jsq(v)};"
                class="text-[11px] px-2 py-0.5 rounded-md bg-sky-100 hover:bg-sky-600 hover:text-white text-sky-800 font-medium transition">
          🚗 ${esc(v)}
        </button>`
      )
      .join('');
}

function onDocPartyNameInput() {
  const name = (document.getElementById('docPartyName')?.value || '').trim().toLowerCase();
  const badge = document.getElementById('docSelectedContactBadge');
  if (!name) {
    renderDocQuickVehicleChips(null);
    if (badge) badge.classList.add('hidden');
    return;
  }
  const matched = (db.contacts || []).find((c) => (c.name || '').trim().toLowerCase() === name);
  if (matched) {
    const phoneEl = document.getElementById('docPartyPhone');
    const addrEl = document.getElementById('docPartyAddress');
    const vehEl = document.getElementById('docProjectVehicle');
    const catEl = document.getElementById('docContactCategory');

    if (phoneEl && !phoneEl.value.trim() && matched.phone) phoneEl.value = matched.phone;
    if (addrEl && !addrEl.value.trim() && (matched.address || matched.taxId)) {
      addrEl.value = matched.taxId && !(matched.address || '').includes(matched.taxId)
        ? `${matched.address ? matched.address + ' | ' : ''}เลขผู้เสียภาษี ${matched.taxId}`
        : matched.address || '';
    }
    if (catEl) populateCategorySelectOptions(catEl, matched.category, true);
    if (vehEl && (!vehEl.value.trim() || isGenericVehicleLabel(vehEl.value)) && (matched.vehicles || []).length > 0) {
      vehEl.value = matched.vehicles[0];
    }
    renderDocQuickVehicleChips(matched);
    if (badge) {
      badge.textContent = `✓ พบประวัติ: ${matched.category}`;
      badge.classList.remove('hidden');
    }
  } else {
    renderDocQuickVehicleChips(null);
    if (badge) badge.classList.add('hidden');
  }
}

function handleDocCategorySelectChange(selectEl) {
  if (selectEl.value === '__ADD_NEW__') {
    const created = addCustomContactCategory(selectEl);
    if (!created) {
      populateCategorySelectOptions(selectEl, getContactCategories()[0], true);
    }
  }
}

function createDocForContactAndVehicle(contactId, vehicleIdx = 0, docType = 'QT') {
  if (!canAccessPage(docType)) {
    showToast('ตำแหน่งของคุณไม่มีสิทธิ์สร้างเอกสารประเภทนี้', 'warning');
    return;
  }
  openDocModal(docType);
  selectContactForDoc(contactId, vehicleIdx);
}

// ============================================================================
// PAGE 5: Vehicle / License Plate History Page
// ============================================================================
function renderVehiclesHistoryPage(container) {
  const groups = {};
  db.documents.forEach((d) => {
    const key = (d.projectVehicle || 'ไม่ระบุทะเบียนรถ').trim();
    if (!groups[key]) groups[key] = [];
    groups[key].push(d);
  });

  const q = vehicleSearchQuery.trim().toLowerCase();
  const keys = Object.keys(groups).filter((veh) => {
    if (!q) return true;
    const docs = groups[veh];
    return (
      veh.toLowerCase().includes(q) ||
      docs.some((d) => `${d.partyName || ''} ${d.docNo || ''} ${d.partyPhone || ''}`.toLowerCase().includes(q))
    );
  });

  container.innerHTML = `
    <div class="space-y-4">
      <!-- Search Bar -->
      <div class="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div class="text-sm font-bold text-slate-800">
          ประวัติรถทั้งหมด (${esc(keys.length)} คัน/งาน)
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <div class="relative">
            <i class="fa-solid fa-magnifying-glass absolute left-3 top-2.5 text-slate-400 text-xs"></i>
            <input id="vehicleSearchInput" type="text" value="${esc(vehicleSearchQuery)}" oninput="vehicleSearchQuery=this.value; renderWithPreservedFocus('vehicleSearchInput');"
                   placeholder="ค้นหาทะเบียนรถ, รุ่นรถ, ชื่อลูกค้า..."
                   class="pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs md:text-sm w-64 focus:ring-2 focus:ring-sky-500 focus:outline-none" />
          </div>
          <button onclick="navigateTo('contacts')" class="px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-semibold flex items-center gap-1.5">
            <i class="fa-solid fa-address-book"></i> จัดการทะเบียนลูกค้า & หมวดหมู่
          </button>
        </div>
      </div>

      ${keys.length === 0 ? `<div class="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-400">ไม่พบประวัติรถที่ค้นหา</div>` : ''}

      ${keys
        .map((veh) => {
          const docs = groups[veh];
          const primaryDoc = docs[0];
          const matchedContact = (db.contacts || []).find(
            (c) => (c.name || '').trim().toLowerCase() === (primaryDoc?.partyName || '').trim().toLowerCase()
          );
          const vehIdx = matchedContact ? Math.max(0, (matchedContact.vehicles || []).indexOf(veh)) : 0;
          return `
            <div class="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 mb-3">
                <div class="flex items-center gap-2.5">
                  <div class="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
                    <i class="fa-solid fa-car"></i>
                  </div>
                  <div>
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="font-bold text-slate-800 text-base">${esc(veh)}</span>
                      ${
                        matchedContact
                          ? `<span class="badge badge-${esc(getContactCategoryColor(matchedContact.category))}">${esc(matchedContact.category)}</span>`
                          : ''
                      }
                    </div>
                    <div class="text-xs text-slate-500">ลูกค้า: ${esc(primaryDoc?.partyName || '-')} • เอกสารที่เกี่ยวข้อง ${esc(docs.length)} ฉบับ</div>
                  </div>
                </div>
                <div class="flex flex-wrap items-center gap-1.5">
                  ${
                    matchedContact && canAccessPage('QT')
                      ? `<button onclick="createDocForContactAndVehicle(${jsq(matchedContact.id)}, ${vehIdx}, 'QT')" class="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold">
                           + ออกใบเสนอราคาให้รถคันนี้
                         </button>`
                      : ''
                  }
                  ${
                    matchedContact && canAccessPage('BL')
                      ? `<button onclick="createDocForContactAndVehicle(${jsq(matchedContact.id)}, ${vehIdx}, 'BL')" class="px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-semibold">
                           + ออกใบวางบิล
                         </button>`
                      : ''
                  }
                </div>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                ${docs
                  .map((d) => {
                    const meta = DOC_META[d.type];
                    const t = calcDocTotals(d);
                    return `
                      <div onclick="openPreviewModal(${jsq(d.id)})" class="p-3 rounded-xl border border-slate-200 hover:border-sky-400 cursor-pointer transition bg-slate-50/50 ${esc(isDocCancelled(d) ? 'opacity-60' : '')}">
                        <div class="flex items-center justify-between gap-2">
                          <span class="badge badge-blue">${esc(meta.titleTh)}</span>
                          <span class="text-xs text-slate-500">${esc(fmtDateThai(d.date))}</span>
                        </div>
                        <div class="font-bold text-sky-700 text-sm mt-1.5 ${esc(isDocCancelled(d) ? 'line-through' : '')}">${esc(d.docNo)}</div>
                        <div class="text-xs text-slate-600 mt-0.5">${esc(d.partyName)}</div>
                        <div class="mt-2 pt-2 border-t border-slate-200/70 flex items-center justify-between gap-2">
                          <div>${renderDocStatusControl(d)}</div>
                          <span class="font-bold text-slate-800 text-sm">฿${esc(fmtMoney(t.grandTotal))}</span>
                        </div>
                        <div class="text-[11px] text-slate-500 mt-1.5">ออกโดย: ${esc(d.createdByName || d.createdBy)}</div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}

// ============================================================================
// PAGE 6: Settings, 3 Accounts Login Credentials & Database Management
// ============================================================================
function renderSettingsPage(container) {
  const c = db.company;
  const bossMode = isBoss();
  const visibleAccounts = bossMode
    ? db.accounts
    : db.accounts.filter((a) => a.id === currentAccountId);

  container.innerHTML = `
    <div class="space-y-6">
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Shop Info -->
        <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h3 class="font-bold text-slate-800 text-base flex items-center gap-2">
            <i class="fa-solid fa-building text-sky-600"></i> ข้อมูลหัวเอกสารของอู่ (LP CAR SERVICE)
          </h3>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">ชื่อกิจการ (ภาษาไทย)</label>
            <input id="setCompanyTh" value="${esc(c.nameTh)}" ${esc(!bossMode ? 'disabled' : '')} class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">ที่อยู่หัวบิล</label>
            <input id="setCompanyAddr" value="${esc(c.address)}" ${esc(!bossMode ? 'disabled' : '')} class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">เลขประจำตัวผู้เสียภาษี</label>
              <input id="setCompanyTax" value="${esc(c.taxId)}" ${esc(!bossMode ? 'disabled' : '')} class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-600 mb-1">เบอร์โทรศัพท์</label>
              <input id="setCompanyPhone" value="${esc(c.phone)}" ${esc(!bossMode ? 'disabled' : '')} class="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">หมายเหตุมาตรฐาน (ใบเสนอราคา)</label>
            <textarea id="setQtNote" rows="3" ${esc(!bossMode ? 'disabled' : '')} class="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs">${esc(c.qtNote)}</textarea>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">หมายเหตุมาตรฐาน (ใบวางบิล / ใบเสร็จรับเงิน)</label>
            <textarea id="setBillNote" rows="3" ${esc(!bossMode ? 'disabled' : '')} class="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs">${esc(c.billNote)}</textarea>
          </div>
          ${
            bossMode
              ? `<button onclick="saveCompanySettings()" class="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold">
                   บันทึกการตั้งค่าหัวบิล
                 </button>`
              : `<div class="text-xs text-slate-400">เฉพาะ BOSS เท่านั้นที่แก้ไขข้อมูลหัวบิลของอู่ได้</div>`
          }
        </div>

        <!-- User & Role Management (เพิ่มผู้ใช้งาน + เลือกตำแหน่งการเข้าถึง + จัดการเครื่องที่จดจำ) -->
        <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="font-bold text-slate-800 text-base flex items-center gap-2">
              <i class="fa-solid fa-user-shield text-sky-600"></i> จัดการผู้ใช้งาน & ตำแหน่งการเข้าถึง
            </h3>
            <span class="badge badge-blue">${bossMode ? `ทั้งหมด ${esc(db.accounts.length)} บัญชี` : getRoleMeta(getCurrentAccount().role).label}</span>
          </div>

          ${
            bossMode
              ? `
            <!-- Add New User Box (OWNER ONLY) -->
            <div class="p-4 rounded-xl bg-sky-50/70 border border-sky-200 space-y-3">
              <div class="font-bold text-sky-900 text-sm flex items-center gap-2">
                <i class="fa-solid fa-user-plus text-sky-600"></i> เพิ่มผู้ใช้งานใหม่
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <div>
                  <label class="block text-[11px] font-semibold text-slate-600">ชื่อที่แสดง (เช่น แอดมิน 3 / ช่างเอ) *</label>
                  <input id="newAccName" type="text" placeholder="เช่น แอดมิน 3" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white" />
                </div>
                <div>
                  <label class="block text-[11px] font-semibold text-slate-600">ชื่อ-นามสกุล (พิมพ์ลงในเอกสาร)</label>
                  <input id="newAccFullName" type="text" placeholder="เช่น นายสมชาย ใจดี" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white" />
                </div>
                <div>
                  <label class="block text-[11px] font-semibold text-slate-600">Username (สำหรับล็อกอิน & จดจำเครื่อง) *</label>
                  <input id="newAccUsername" type="text" placeholder="เช่น admin3" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white font-semibold text-sky-800" />
                </div>
                <div>
                  <label class="block text-[11px] font-semibold text-slate-600">รหัสผ่าน (Password) *</label>
                  <input id="newAccPassword" type="text" placeholder="กำหนดรหัสผ่าน" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white font-mono" />
                </div>
                <div>
                  <label class="block text-[11px] font-semibold text-slate-600">อีเมล (ไม่บังคับ)</label>
                  <input id="newAccEmail" type="email" placeholder="example@lpcarservice.com" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white" />
                </div>
                <div>
                  <label class="block text-[11px] font-semibold text-slate-600">ตำแหน่ง / ระดับการเข้าถึง *</label>
                  <select id="newAccRole" class="w-full px-2.5 py-1.5 rounded-lg border border-sky-300 text-xs bg-white font-semibold text-slate-800">
                    ${Object.entries(ROLE_DEFINITIONS)
                      .map(
                        ([roleKey, r]) =>
                          `<option value="${esc(roleKey)}" ${esc(roleKey === 'ADMIN' ? 'selected' : '')}>${esc(r.icon)} ${esc(r.label)}</option>`
                      )
                      .join('')}
                  </select>
                </div>
              </div>
              <div class="text-[11px] text-sky-800 bg-white/80 rounded-lg px-3 py-2 border border-sky-100">
                🔒 <b>สิทธิ์หมวด "ภาพรวม & รายงาน":</b> สงวนไว้ให้เฉพาะตำแหน่ง <b>👑 เจ้าของกิจการ</b> เท่านั้น (ตำแหน่งอื่นจะมองไม่เห็นและเข้าดูไม่ได้)
              </div>
              <button type="button" onclick="addNewUserAccount()" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm flex items-center gap-1.5">
                <i class="fa-solid fa-plus"></i> เพิ่มผู้ใช้งานเข้าสู่ระบบ
              </button>
            </div>
          `
              : ''
          }

          <!-- Existing Accounts List -->
          <div class="space-y-3">
            ${visibleAccounts
              .map((acc) => {
                const roleMeta = getRoleMeta(acc.role);
                const deviceCount = Array.isArray(acc.trustedDevices) ? acc.trustedDevices.length : 0;
                const isSelf = acc.id === currentAccountId;
                return `
              <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <span class="font-bold text-sky-900 text-sm">
                      ${esc(roleMeta.icon)} ${esc(acc.name)}
                    </span>
                    <span class="badge ${esc(roleMeta.badgeClass)}">${esc(roleMeta.label)}</span>
                    ${isSelf ? `<span class="badge badge-green">กำลังใช้งาน</span>` : ''}
                  </div>
                  <div class="flex items-center gap-1.5">
                    ${
                      deviceCount > 0
                        ? `<span class="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full" title="จำนวนเครื่องที่จดจำชื่อผู้ใช้นี้">
                             <i class="fa-solid fa-laptop mr-0.5"></i>จำไว้ ${esc(deviceCount)} เครื่อง
                           </span>`
                        : `<span class="text-[11px] text-slate-400">ยังไม่จำเครื่อง</span>`
                    }
                    ${
                      bossMode && deviceCount > 0
                        ? `<button type="button" onclick="revokeUserDevices(${jsq(acc.id)})" class="px-2 py-0.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-semibold" title="ยกเลิกการจำเครื่องทั้งหมดของยูเซอร์นี้">ล้างจำเครื่อง</button>`
                        : ''
                    }
                    ${
                      bossMode && !isSelf
                        ? `<button type="button" onclick="deleteUserAccount(${jsq(acc.id)})" class="px-2 py-0.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-[11px] font-semibold" title="ลบผู้ใช้งานนี้"><i class="fa-solid fa-trash"></i></button>`
                        : ''
                    }
                  </div>
                </div>
                <div class="text-[11px] text-slate-500">${esc(roleMeta.description)}</div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-600">ชื่อที่แสดง</label>
                    <input id="accName_${esc(acc.id)}" value="${esc(acc.name || '')}" ${esc(!bossMode ? 'disabled' : '')} class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white font-semibold" />
                  </div>
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-600">ตำแหน่ง / ระดับการเข้าถึง</label>
                    <select id="accRole_${esc(acc.id)}" ${esc(!bossMode ? 'disabled' : '')} class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white font-semibold text-sky-900">
                      ${Object.entries(ROLE_DEFINITIONS)
                        .map(
                          ([roleKey, r]) =>
                            `<option value="${esc(roleKey)}" ${esc(acc.role === roleKey ? 'selected' : '')}>${esc(r.icon)} ${esc(r.label)}</option>`
                        )
                        .join('')}
                    </select>
                  </div>
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-600">Username (สำหรับล็อกอิน & จดจำเครื่อง)</label>
                    <input id="accUser_${esc(acc.id)}" value="${esc(acc.username || '')}" ${esc(!bossMode ? 'disabled' : '')} class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white font-semibold text-sky-800" />
                  </div>
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-600">อีเมล (ใช้ล็อกอินแทน Username ได้)</label>
                    <input id="accEmail_${esc(acc.id)}" type="email" value="${esc(acc.email || '')}" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white" />
                  </div>
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-600">ชื่อที่พิมพ์ลงในบิล (ผู้จัดทำ/ผู้ออกเอกสาร)</label>
                    <input id="accFullName_${esc(acc.id)}" value="${esc(acc.fullName || '')}" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white" />
                  </div>
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-600">ตั้งรหัสผ่านใหม่ (เว้นว่าง = ใช้รหัสเดิม)</label>
                    <input id="accPass_${esc(acc.id)}" type="password" value="" autocomplete="new-password" placeholder="อย่างน้อย ${esc(MIN_PASSWORD_LENGTH)} ตัวอักษร" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white font-mono" />
                  </div>
                </div>
              </div>
            `;
              })
              .join('')}
          </div>
          <button onclick="saveAccountsSettings()" class="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold">
            <i class="fa-solid fa-floppy-disk mr-1"></i> บันทึกข้อมูลผู้ใช้งานและตำแหน่ง
          </button>
        </div>
      </div>

      <!-- Google Sheets Apps Script Sync Panel (OWNER ONLY) -->
      ${
        bossMode
          ? (() => {
              const gcfg = getGoogleSheetConfig();
              const lastSyncedText = db.googleSheet?.lastSyncedAt
                ? `${esc(fmtDateTimeThai(db.googleSheet.lastSyncedAt).dateStr)} ${esc(fmtDateTimeThai(db.googleSheet.lastSyncedAt).timeStr)} น.`
                : 'ยังไม่เคยซิงก์';
              return `
      <div class="bg-white rounded-2xl border border-emerald-200 p-5 shadow-sm space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="font-bold text-slate-800 text-base flex items-center gap-2">
              <i class="fa-solid fa-table text-emerald-600"></i> ฐานข้อมูล Google Sheets แยกหมวดหมู่ 16 แท็บ (Apps Script v2.1)
            </h3>
            <p class="text-xs text-slate-600 mt-0.5">
              แยกตารางชัดเจนทุกหมวด (รวมแท็บ <code>15_รูปภาพสินค้า</code>) • <b>แก้ไขข้อมูลตรงใน Google Sheets แล้วซิงค์กลับได้จริง</b> • ซิงก์เร็วแบบ Dirty-Check
            </p>
          </div>
          <span class="badge ${esc(gcfg.url ? 'badge-green' : 'badge-amber')}">
            ${gcfg.url ? `✓ ตั้งค่าแล้ว (ล่าสุด: ${esc(lastSyncedText)})` : 'ยังไม่เชื่อม Google Sheets'}
          </span>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-3 items-end">
          <div class="lg:col-span-2">
            <label class="block text-xs font-semibold text-slate-600 mb-1">Google Apps Script Web App URL (ลงท้ายด้วย /exec)</label>
            <input id="gsheetUrlInput" type="url" value="${esc(gcfg.url || '')}"
                   placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                   class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs md:text-sm font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-600 mb-1">🔐 รหัสเชื่อมต่อองค์กร (Org Key — ไม่บังคับ)</label>
            <input id="gsheetOrgKeyInput" type="password" value="${esc(gcfg.orgKey || '')}"
                   placeholder="ใส่ให้ตรงกับที่ตั้งใน Sheet (ถ้าเปิดล็อก)"
                   class="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs md:text-sm font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none" />
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2 bg-emerald-50/70 border border-emerald-200 rounded-xl px-3.5 py-2.5">
          <label class="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
            <input id="gsheetAutoSyncInput" type="checkbox" ${esc(gcfg.autoSync ? 'checked' : '')} class="w-4 h-4 rounded border-slate-300 text-emerald-600" />
            <span>ซิงก์ขึ้น Google Sheets อัตโนมัติทุกครั้งที่บันทึก</span>
          </label>
          <button type="button" onclick="copyOrgInviteLink()" class="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm">
            <i class="fa-solid fa-share-nodes text-emerald-400"></i> คัดลอกลิงก์เชิญพนักงานเข้าใช้งาน (ส่งในกลุ่มไลน์อู่)
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button type="button" onclick="testGoogleSheetConnection()" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm flex items-center gap-1.5">
            <i class="fa-solid fa-plug-circle-check"></i> บันทึก URL & ทดสอบการเชื่อมต่อ
          </button>
          <button type="button" onclick="setupGoogleSheetDatabase()" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm flex items-center gap-1.5">
            <i class="fa-solid fa-layer-group"></i> สร้าง/จัดระเบียบ 16 แท็บ & อัปโหลดทั้งหมด
          </button>
          <button type="button" onclick="syncPushToGoogleSheets(true)" class="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold flex items-center gap-1.5">
            <i class="fa-solid fa-bolt"></i> ซิงก์ขึ้น Sheet (เร็ว เฉพาะที่เปลี่ยน)
          </button>
          <button type="button" onclick="syncPullFromGoogleSheets(true)" class="px-4 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-semibold flex items-center gap-1.5">
            <i class="fa-solid fa-cloud-arrow-down"></i> ดึงข้อมูลจาก Sheet (รับค่าที่แก้ใน Sheet)
          </button>
          <button type="button" onclick="validateGoogleSheetDatabase()" class="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5">
            <i class="fa-solid fa-stethoscope text-emerald-600"></i> ตรวจสุขภาพข้อมูล
          </button>
        </div>

        <!-- Categorized Sheet Map -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 text-[11px]">
          <div class="p-2.5 rounded-xl bg-slate-900 text-white space-y-0.5">
            <div class="font-bold text-sky-300">📊 โซนสรุปผู้บริหาร</div>
            <div>• <code>00_สรุปกำไรรายวัน</code> (รายรับ, ทุน ก/ข/ค1/ค2, กำไรสุทธิ)</div>
          </div>
          <div class="p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 space-y-0.5">
            <div class="font-bold">🧾 โซนงานซ่อม/ขาย (ขาออก)</div>
            <div>• <code>01_ขายสด_CS</code> • <code>02_ใบเสนอราคา_QT</code></div>
            <div>• <code>03_ใบวางบิล_BL</code> • <code>04_ใบเสร็จรับเงิน_RE</code></div>
          </div>
          <div class="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 space-y-0.5">
            <div class="font-bold">📦 โซนจัดซื้อ/รายจ่าย (ขาเข้า)</div>
            <div>• <code>05_ใบสั่งซื้อ_PO</code> • <code>06_ใบรับสินค้า_RI</code></div>
            <div>• <code>07_ค่าใช้จ่ายงานนอก_EXP</code> • <code>08_ใบสำคัญจ่ายอู่_PAY</code></div>
          </div>
          <div class="p-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-900 space-y-0.5">
            <div class="font-bold">📋 โซนรายละเอียดรายการ</div>
            <div>• <code>09_รายการในเอกสาร</code> (แยกบรรทัดอะไหล่/ค่าแรงทุกบิล)</div>
          </div>
          <div class="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-0.5">
            <div class="font-bold">🏪 โซนสต็อก รูปสินค้า & ลูกค้า</div>
            <div>• <code>10_สต็อกสินค้าและบริการ</code> • <code>15_รูปภาพสินค้า</code></div>
            <div>• <code>11_ประวัติเคลื่อนไหวสต็อก</code> • <code>12_ทะเบียนลูกค้าและรถ</code></div>
          </div>
          <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 space-y-0.5">
            <div class="font-bold">⚙️ โซนตั้งค่าอู่ & ผู้ใช้งาน</div>
            <div>• <code>13_ตั้งค่าอู่</code> • <code>14_ผู้ใช้งานระบบ</code></div>
            <div class="text-[10px] text-slate-500">+ เมนู <b>🔧 LP Account</b> ใน Sheet</div>
          </div>
        </div>

        <div class="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-600 space-y-1">
          <div class="font-bold text-slate-700">📌 วิธีติดตั้ง Apps Script แบบแยกไฟล์เป็นระเบียบ (โฟลเดอร์ <code class="text-sky-700">apps-script/</code> จำนวน 6 ไฟล์):</div>
          <div>1. สร้างไฟล์ Google Sheets ใหม่ ➔ เมนู <b>ส่วนขยาย (Extensions)</b> ➔ <b>Apps Script</b></div>
          <div>2. กดปุ่ม <b>+ (เพิ่มไฟล์ Script)</b> ใน Apps Script สร้าง 6 ไฟล์ตามโฟลเดอร์ <code>apps-script/</code>: <code>01_Config</code>, <code>02_Utils</code>, <code>03_SetupAndMenu</code>, <code>04_WriteDatabase</code>, <code>05_ReadAndValidate</code>, <code>06_WebAppAPI</code> แล้ววางโค้ดแต่ละไฟล์ ➔ กดบันทึก (Ctrl+S)</div>
          <div>3. กด <b>Deploy ➔ New deployment ➔ Web app</b> (Execute as: <b>Me</b>, Who has access: <b>Anyone</b>) แล้วนำลิงก์ <code>/exec</code> มาวางด้านบน</div>
          <div>4. กดปุ่ม <b>บันทึก URL & ทดสอบการเชื่อมต่อ</b> ➔ กด <b>สร้าง/จัดระเบียบ 15 แท็บ & อัปโหลดทั้งหมด</b> (จบในคลิกเดียว!)</div>
        </div>
      </div>
      `;
            })()
          : ''
      }

      <!-- Database Location, Backup/Restore & Production Reset Section -->
      <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 class="font-bold text-slate-800 text-base flex items-center gap-2">
              <i class="fa-solid fa-database text-sky-600"></i> ตำแหน่งเก็บฐานข้อมูล (Database) & การสำรอง/กู้คืนข้อมูล
            </h3>
            <p class="text-xs text-slate-600 mt-1">
              บันทึกอัตโนมัติในเครื่องและไฟล์ <code class="px-2 py-0.5 rounded bg-sky-50 text-sky-800 font-semibold">data/database.json</code> (และซิงก์ขึ้น Google Sheets เมื่อเชื่อมต่อ URL ด้านบน)
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button onclick="downloadDatabaseBackup()" class="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold flex items-center gap-1.5">
              <i class="fa-solid fa-download"></i> สำรองฐานข้อมูล (.json)
            </button>
            ${
              bossMode
                ? `<button onclick="document.getElementById('jsonRestoreInput').click()" class="px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-xs font-semibold flex items-center gap-1.5">
                     <i class="fa-solid fa-upload"></i> กู้คืนไฟล์สำรอง (.json)
                   </button>
                   <button onclick="resetAllHistoryKeepAccounts()" class="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center gap-1.5">
                     <i class="fa-solid fa-broom"></i> ล้างประวัติทั้งหมด (คงเหลือเฉพาะบัญชีผู้ใช้)
                   </button>`
                : ''
            }
          </div>
        </div>
      </div>
    </div>
  `;
}

function saveCompanySettings() {
  if (!isBoss()) return;
  db.company.nameTh = document.getElementById('setCompanyTh').value.trim();
  db.company.address = document.getElementById('setCompanyAddr').value.trim();
  db.company.taxId = document.getElementById('setCompanyTax').value.trim();
  db.company.phone = document.getElementById('setCompanyPhone').value.trim();
  db.company.qtNote = document.getElementById('setQtNote').value;
  db.company.billNote = document.getElementById('setBillNote').value;
  saveDatabase();
  showToast('บันทึกข้อมูลหัวเอกสารเรียบร้อยแล้ว', 'success');
}

function addNewUserAccount() {
  if (!isBoss()) {
    showToast('เฉพาะเจ้าของกิจการเท่านั้นที่เพิ่มผู้ใช้งานใหม่ได้', 'warning');
    return;
  }
  const name = (document.getElementById('newAccName')?.value || '').trim();
  const fullName = (document.getElementById('newAccFullName')?.value || '').trim() || name;
  const username = (document.getElementById('newAccUsername')?.value || '').trim();
  const password = (document.getElementById('newAccPassword')?.value || '').trim();
  const email = (document.getElementById('newAccEmail')?.value || '').trim();
  const role = document.getElementById('newAccRole')?.value || 'ADMIN';

  if (!name || !username || !password) {
    showToast('กรุณากรอก ชื่อที่แสดง, Username และ รหัสผ่าน ให้ครบถ้วน', 'warning');
    return;
  }
  if (password.length < MIN_PASSWORD_LENGTH || password === '***') {
    showToast(`รหัสผ่านต้องยาวอย่างน้อย ${MIN_PASSWORD_LENGTH} ตัวอักษร`, 'warning');
    return;
  }

  const duplicate = db.accounts.some(
    (a) => (a.username || '').toLowerCase() === username.toLowerCase()
  );
  if (duplicate) {
    showToast(`Username "${username}" ถูกใช้งานแล้ว กรุณาใช้ชื่ออื่น`, 'error');
    return;
  }

  const roleMeta = getRoleMeta(role);
  const newAcc = {
    id: `USR_${Date.now()}`,
    username,
    email: email || `${username.toLowerCase()}@lpcarservice.com`,
    password,
    name,
    fullName,
    role,
    description: roleMeta.description,
    trustedDevices: [],
  };

  db.accounts.push(newAcc);
  saveDatabase();
  renderCurrentPage();
  showToast(`เพิ่มผู้ใช้งาน "${name}" (@${username}) ตำแหน่ง ${roleMeta.label} เรียบร้อยแล้ว`, 'success');
}

function deleteUserAccount(accId) {
  if (!isBoss()) return;
  if (accId === currentAccountId) {
    showToast('ไม่สามารถลบบัญชีที่กำลังใช้งานอยู่ได้', 'warning');
    return;
  }
  const target = db.accounts.find((a) => a.id === accId);
  if (!target) return;

  const ownerCount = db.accounts.filter((a) => a.role === 'OWNER').length;
  if (target.role === 'OWNER' && ownerCount <= 1) {
    showToast('ต้องมีบัญชีระดับเจ้าของกิจการอย่างน้อย 1 บัญชีในระบบ', 'warning');
    return;
  }

  if (!confirm(`ยืนยันการลบผู้ใช้งาน "${target.name}" (@${target.username}) ?`)) return;

  db.accounts = db.accounts.filter((a) => a.id !== accId);
  saveDatabase();
  renderCurrentPage();
  showToast(`ลบผู้ใช้งาน "${target.name}" เรียบร้อยแล้ว`, 'info');
}

function revokeUserDevices(accId) {
  if (!isBoss()) return;
  const target = db.accounts.find((a) => a.id === accId);
  if (!target) return;

  target.trustedDevices = [];
  target.devicesRevokedAt = new Date().toISOString();
  saveDatabase();
  renderCurrentPage();
  showToast(`ล้างการจดจำเครื่องทั้งหมดของ "${target.name}" แล้ว (จะต้องกรอกรหัสผ่านใหม่เมื่อเข้าใช้งานครั้งถัดไป)`, 'info');
}

function saveAccountsSettings() {
  const bossMode = isBoss();
  const targetList = bossMode ? db.accounts : db.accounts.filter((a) => a.id === currentAccountId);

  // ตรวจสอบว่าไม่ลดสิทธิ์เจ้าของกิจการคนสุดท้าย และ Username ไม่ซ้ำกัน
  if (bossMode) {
    const projectedOwnerCount = db.accounts.filter((acc) => {
      const rEl = document.getElementById(`accRole_${acc.id}`);
      const nextRole = rEl ? rEl.value : acc.role;
      return nextRole === 'OWNER';
    }).length;

    if (projectedOwnerCount < 1) {
      showToast('ต้องมีผู้ใช้งานระดับ "เจ้าของกิจการ" อย่างน้อย 1 บัญชี', 'warning');
      return;
    }

    const seenUsernames = new Set();
    for (const acc of db.accounts) {
      const uEl = document.getElementById(`accUser_${acc.id}`);
      const nextUser = (uEl ? uEl.value : acc.username || '').trim().toLowerCase();
      if (!nextUser) {
        showToast('Username ห้ามว่าง', 'warning');
        return;
      }
      if (seenUsernames.has(nextUser)) {
        showToast(`Username "${nextUser}" ซ้ำกัน กรุณาตรวจสอบ`, 'error');
        return;
      }
      seenUsernames.add(nextUser);
    }
  }

  for (const acc of targetList) {
    const pEl = document.getElementById(`accPass_${acc.id}`);
    const nextPass = pEl ? pEl.value.trim() : '';
    if (nextPass && (nextPass.length < MIN_PASSWORD_LENGTH || nextPass === '***')) {
      showToast(`รหัสผ่านใหม่ของ "${acc.name}" ต้องยาวอย่างน้อย ${MIN_PASSWORD_LENGTH} ตัวอักษร`, 'warning');
      return;
    }
  }

  targetList.forEach((acc) => {
    const nEl = document.getElementById(`accName_${acc.id}`);
    const rEl = document.getElementById(`accRole_${acc.id}`);
    const uEl = document.getElementById(`accUser_${acc.id}`);
    const eEl = document.getElementById(`accEmail_${acc.id}`);
    const fEl = document.getElementById(`accFullName_${acc.id}`);
    const pEl = document.getElementById(`accPass_${acc.id}`);

    const oldUsername = acc.username;
    if (bossMode && nEl && nEl.value.trim()) acc.name = nEl.value.trim();
    if (bossMode && rEl && ROLE_DEFINITIONS[rEl.value]) {
      acc.role = rEl.value;
      acc.description = ROLE_DEFINITIONS[rEl.value].description;
    }
    if (bossMode && uEl && uEl.value.trim()) acc.username = uEl.value.trim();
    if (eEl) acc.email = eEl.value.trim();
    if (fEl && fEl.value.trim()) acc.fullName = fEl.value.trim();
    if (pEl && pEl.value.trim()) acc.password = pEl.value.trim();

    // อัปเดต Username ที่จดจำไว้บนเครื่องนี้หากเจ้าของบัญชีเปลี่ยน Username ตัวเอง
    if (acc.id === currentAccountId && oldUsername !== acc.username) {
      try {
        const raw = localStorage.getItem(REMEMBERED_DEVICE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && (parsed.username || '').toLowerCase() === (oldUsername || '').toLowerCase()) {
            parsed.username = acc.username;
            localStorage.setItem(REMEMBERED_DEVICE_KEY, JSON.stringify(parsed));
            localStorage.setItem(LAST_USERNAME_KEY, acc.username);
          }
        }
      } catch (_) {}
    }
  });

  saveDatabase();
  updateAccountUI();
  renderCurrentPage();
  showToast('บันทึกข้อมูลผู้ใช้งาน ตำแหน่ง และรหัสผ่านเรียบร้อยแล้ว', 'success');
}

function downloadDatabaseBackup() {
  const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `LP_Car_Service_DB_Backup_${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  showToast('ดาวน์โหลดไฟล์สำรองฐานข้อมูลสำเร็จ', 'success');
}

function handleJsonBackupRestore(event) {
  if (!isBoss()) {
    showToast('เฉพาะเจ้าของกิจการเท่านั้นที่กู้คืนไฟล์สำรองได้', 'warning');
    return;
  }
  const file = event.target.files[0];
  if (!file) return;
  showLoadingOverlay('กำลังนำเข้าไฟล์สำรองฐานข้อมูล...', 'กรุณารอสักครู่');
  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const parsed = JSON.parse(e.target.result);
      if (!parsed || !Array.isArray(parsed.documents) || !Array.isArray(parsed.products)) {
        throw new Error('ไฟล์นี้ไม่ใช่ไฟล์สำรองฐานข้อมูลของ LP CAR SERVICE');
      }
      if (!confirm(`ยืนยันการกู้คืนฐานข้อมูลจาก "${file.name}" ?\n(เอกสาร ${parsed.documents.length} ฉบับ, สินค้า ${parsed.products.length} รายการ)`)) {
        hideLoadingOverlay();
        event.target.value = '';
        return;
      }
      db = parsed;
      ensureAccountCredentials();
      ensureContactsDatabase();
      ensureStockLogsDatabase();
      saveDatabase();
      updateAccountUI();
      renderCurrentPage();
      showToast('กู้คืนฐานข้อมูลจากไฟล์สำรองเรียบร้อยแล้ว!', 'success');
    } catch (err) {
      showToast(`นำเข้าไฟล์ไม่สำเร็จ: ${err.message}`, 'error');
    } finally {
      hideLoadingOverlay();
      event.target.value = '';
    }
  };
  reader.readAsText(file, 'utf8');
}

function clearSampleDocumentsForProduction() {
  if (!isBoss()) {
    showToast('เฉพาะเจ้าของกิจการเท่านั้นที่ล้างข้อมูลตัวอย่างได้', 'warning');
    return;
  }
  const sampleIds = new Set(['DOC_QT_1', 'DOC_BL_1', 'DOC_RE_1', 'DOC_RE_2', 'DOC_PO_1', 'DOC_RI_1', 'DOC_EXP_1', 'DOC_PAY_1']);
  const sampleCount = (db.documents || []).filter((d) => sampleIds.has(d.id)).length;
  if (sampleCount === 0) {
    showToast('ไม่มีบิลตัวอย่างหลงเหลืออยู่ในระบบแล้ว', 'info');
    return;
  }
  if (!confirm(`ยืนยันการลบบิลตัวอย่าง ${sampleCount} ฉบับ (ข้อมูลหัวอู่, บัญชีผู้ใช้, รายการสินค้า และบิลจริงที่สร้างเองจะยังอยู่ครบ)?`)) {
    return;
  }
  db.documents = (db.documents || []).filter((d) => !sampleIds.has(d.id));
  db.stockLogs = (db.stockLogs || []).filter((l) => !sampleIds.has(l.docId));
  saveDatabase();
  renderCurrentPage();
  showToast(`ล้างบิลตัวอย่าง ${sampleCount} ฉบับเรียบร้อยแล้ว พร้อมเริ่มใช้งานจริง!`, 'success');
}

async function resetAllHistoryKeepAccounts() {
  if (!isBoss()) {
    showToast('เฉพาะเจ้าของกิจการเท่านั้นที่ล้างประวัติทั้งหมดได้', 'warning');
    return;
  }
  if (
    !confirm(
      '⚠️ ยืนยันการล้างประวัติและข้อมูลทั้งหมดให้พร้อมเริ่มใช้งานใหม่?\n\n' +
        'ที่จะถูกลบออก: เอกสารทั้งหมด, สต็อกสินค้าทั้งหมด, ประวัติรับเข้า-ตัดสต็อก, และทะเบียนลูกค้า/รถ\n' +
        'ที่จะยังคงเก็บรักษาไว้: บัญชีผู้ใช้งานและรหัสผ่านทั้งหมด + ข้อมูลหัวบิลอู่ + การเชื่อมต่อ Google Sheets'
    )
  ) {
    return;
  }
  db.documents = [];
  db.products = [];
  db.stockLogs = [];
  db.contacts = [];
  saveDatabase();
  renderCurrentPage();
  const cfg = getGoogleSheetConfig();
  if (cfg.url) {
    await syncPushToGoogleSheets(true, { forceRebuild: true });
  }
  showToast('ล้างประวัติทั้งหมดเรียบร้อยแล้ว! คงเหลือเฉพาะบัญชีผู้ใช้งานและตั้งค่าอู่ พร้อมใช้งานจริง', 'success');
}

// ============================================================================
// Create / Edit Document Modal Logic
// ============================================================================
function generateNextDocNo(docType) {
  const today = new Date();
  const ymd =
    today.getFullYear().toString() +
    String(today.getMonth() + 1).padStart(2, '0') +
    String(today.getDate()).padStart(2, '0');
  const prefix = `${DOC_META[docType].prefix}${ymd}`;

  // หาเลขรันสูงสุดของวันและประเภทนั้น เพื่อป้องกันเลขที่เอกสารซ้ำกัน 100% แม้จะมีการลบบิลเก่า
  let maxSeq = 0;
  (db.documents || []).forEach((d) => {
    const no = String(d.docNo || '');
    if (no.startsWith(prefix)) {
      const suffix = parseInt(no.slice(prefix.length), 10);
      if (!isNaN(suffix) && suffix > maxSeq) maxSeq = suffix;
    }
  });

  let candidate = `${prefix}${String(maxSeq + 1).padStart(4, '0')}`;
  while ((db.documents || []).some((d) => d.docNo === candidate)) {
    maxSeq += 1;
    candidate = `${prefix}${String(maxSeq + 1).padStart(4, '0')}`;
  }
  return candidate;
}

function openDocModal(docType, docId = null) {
  if (!canAccessPage(docType)) {
    showToast('ตำแหน่งผู้ใช้งานของคุณไม่มีสิทธิ์สร้างหรือแก้ไขเอกสารประเภทนี้', 'warning');
    return;
  }
  ensureContactsDatabase();
  editingDocType = docType;
  editingDocId = docId;
  editingSourceDocId = null;
  const meta = DOC_META[docType];
  const acc = getCurrentAccount();

  // Populate contact name suggestions datalist
  const contactNames = [...new Set((db.contacts || []).map((c) => c.name).filter(Boolean))];
  const cdl = document.getElementById('contactNameSuggestions');
  if (cdl) {
    cdl.innerHTML = contactNames.map((n) => `<option value="${esc(n)}"></option>`).join('');
  }

  // Populate vehicle suggestions datalist (รวมทั้งจากทะเบียนประวัติและเอกสารเดิม)
  const contactVehicles = (db.contacts || []).flatMap((c) => c.vehicles || []);
  const docVehicles = db.documents.map((d) => d.projectVehicle).filter((v) => !isGenericVehicleLabel(v));
  const vehicles = [...new Set([...contactVehicles, ...docVehicles].filter(Boolean))];
  const dl = document.getElementById('vehicleSuggestions');
  if (dl) {
    dl.innerHTML = vehicles.map((v) => `<option value="${esc(v)}"></option>`).join('');
  }

  // Reset quick vehicle chips & selected contact badge
  renderDocQuickVehicleChips(null);
  const badgeEl = document.getElementById('docSelectedContactBadge');
  if (badgeEl) badgeEl.classList.add('hidden');
  const saveToContactEl = document.getElementById('docSaveToContact');
  if (saveToContactEl) saveToContactEl.checked = true;

  // Populate Contact Category selector
  const docCatEl = document.getElementById('docContactCategory');
  const defaultDocCategory =
    docType === 'PO' || docType === 'RI'
      ? 'ร้านอะไหล่ / ผู้จำหน่าย'
      : docType === 'EXP'
      ? 'โรงกลึง / ช่างนอก'
      : docType === 'PAY'
      ? 'สถานประกอบการ / หน่วยงาน / ฟลีทรถ'
      : 'ลูกค้าทั่วไป';
  populateCategorySelectOptions(docCatEl, defaultDocCategory, true);

  document.getElementById('partyNameLabel').textContent = `${meta.partyLabel} *`;
  const iconEl = document.getElementById('docModalIcon');
  if (iconEl) iconEl.className = `fa-solid ${meta.icon}`;

  // Populate Status dropdown options for this document type
  const statusSelectEl = document.getElementById('docStatusInput');
  const statusPresets = DOC_STATUS_OPTIONS[docType] || [{ value: getDefaultDocStatus(docType), color: 'blue' }];

  if (docId) {
    const existing = db.documents.find((d) => d.id === docId);
    if (!existing) return;

    if (existing.locked && !isBoss()) {
      showToast('เอกสารนี้ถูกล็อกแล้ว เฉพาะ BOSS เท่านั้นที่แก้ไขได้', 'warning');
      return;
    }

    const existingStatus = existing.status || getDefaultDocStatus(docType);
    if (statusSelectEl) {
      const hasExisting = statusPresets.some((o) => o.value === existingStatus);
      const opts = hasExisting ? statusPresets : [{ value: existingStatus }, ...statusPresets];
      statusSelectEl.innerHTML = opts
        .map((o) => `<option value="${esc(o.value)}" ${esc(o.value === existingStatus ? 'selected' : '')}>${esc(o.value)}</option>`)
        .join('');
    }

    document.getElementById('docModalTitle').textContent = `แก้ไข${meta.titleTh} (${existing.docNo})`;
    document.getElementById('docModalSubtitle').textContent = `ผู้จัดทำเดิม: ${existing.createdByName || existing.createdBy}`;
    document.getElementById('docPartyName').value = existing.partyName || '';
    document.getElementById('docPartyPhone').value = existing.partyPhone || '';
    document.getElementById('docPartyAddress').value = existing.partyAddress || '';
    document.getElementById('docProjectVehicle').value = existing.projectVehicle || '';
    document.getElementById('docNumberInput').value = existing.docNo;
    document.getElementById('docDateInput').value = existing.date;
    document.getElementById('docCreditDays').value = existing.creditDays || 0;
    document.getElementById('docDueDateInput').value = existing.dueDate || existing.date;
    document.getElementById('docRefInput').value = existing.reference || '';
    document.getElementById('docDiscountInput').value = existing.discount || 0;
    document.getElementById('docNotesInput').value = existing.notes || '';
    document.getElementById('modalFooterCreator').textContent = existing.createdByName || acc.fullName;
    modalItems = JSON.parse(JSON.stringify(existing.items || []));

    // แสดงหมวดหมู่และรถของลูกค้ารายนี้ถ้ามีอยู่ในทะเบียน
    const matchedContact = (db.contacts || []).find(
      (c) => (c.name || '').trim().toLowerCase() === (existing.partyName || '').trim().toLowerCase()
    );
    const chosenCat = existing.contactCategory || matchedContact?.category || defaultDocCategory;
    populateCategorySelectOptions(docCatEl, chosenCat, true);
    if (matchedContact) {
      renderDocQuickVehicleChips(matchedContact);
      if (badgeEl) {
        badgeEl.textContent = `✓ ประวัติ: ${matchedContact.category}`;
        badgeEl.classList.remove('hidden');
      }
    }
  } else {
    const todayIso = new Date().toISOString().slice(0, 10);
    const defaultStatus = getDefaultDocStatus(docType);
    if (statusSelectEl) {
      statusSelectEl.innerHTML = statusPresets
        .map((o) => `<option value="${esc(o.value)}" ${esc(o.value === defaultStatus ? 'selected' : '')}>${esc(o.value)}</option>`)
        .join('');
    }
    document.getElementById('docModalTitle').textContent = `สร้าง${meta.titleTh}ใหม่`;
    document.getElementById('docModalSubtitle').textContent =
      docType === 'CS'
        ? `ออกโดย: ${acc.name} (${acc.fullName}) | ขายสดสินค้าในร้าน & ค่าจ้าง/ค่าแรง (ตัดสต็อกอัตโนมัติ ไม่มี VAT)`
        : `ออกโดย: ${acc.name} (${acc.fullName}) | บิลทั่วไป ไม่มี VAT`;
    document.getElementById('docPartyName').value = docType === 'CS' ? 'ลูกค้าทั่วไป (ขายสดหน้าร้าน)' : '';
    document.getElementById('docPartyPhone').value = '';
    document.getElementById('docPartyAddress').value = '';
    document.getElementById('docProjectVehicle').value =
      docType === 'PAY' ? 'รายจ่ายส่วนกลางอู่' : docType === 'CS' ? 'ขายสดหน้าร้าน / ค่าจ้างค่าแรง' : '';
    document.getElementById('docNumberInput').value = generateNextDocNo(docType);
    document.getElementById('docDateInput').value = todayIso;
    document.getElementById('docCreditDays').value = 0;
    document.getElementById('docDueDateInput').value = todayIso;
    document.getElementById('docRefInput').value = docType === 'CS' ? 'เงินสด' : '';
    document.getElementById('docDiscountInput').value = 0;
    document.getElementById('docNotesInput').value =
      docType === 'QT'
        ? db.company.qtNote
        : docType === 'CS'
        ? 'ขายสดหน้าร้าน / ค่าจ้างค่าแรง ชำระเงินเรียบร้อยแล้ว'
        : meta.isRevenueSide
        ? db.company.billNote
        : '';
    document.getElementById('modalFooterCreator').textContent = `${acc.name} (${acc.fullName})`;

    modalItems = [
      {
        itemType: docType === 'EXP' ? 'OUTSOURCE' : 'GENERAL',
        code: '',
        name: '',
        qty: 1,
        unit: docType === 'EXP' ? 'งาน' : 'Pcs.',
        cost: 0,
        price: 0,
      },
    ];
  }

  renderDocModalItems();
  document.getElementById('docModal').classList.remove('hidden');
}

function closeDocModal() {
  editingSourceDocId = null;
  document.getElementById('docModal').classList.add('hidden');
}

function updateDueDateFromCredit() {
  const dateStr = document.getElementById('docDateInput').value;
  const credit = parseInt(document.getElementById('docCreditDays').value || '0', 10);
  if (!dateStr) return;
  const d = new Date(dateStr);
  d.setDate(d.getDate() + credit);
  document.getElementById('docDueDateInput').value = d.toISOString().slice(0, 10);
}

function addDocItemRow(itemType = 'GENERAL') {
  const defaultCode =
    itemType === 'FRESH_PART'
      ? 'ซื้อสด (ข.)'
      : itemType === 'OUTSOURCE'
      ? 'งานนอก (ค1)'
      : itemType === 'SERVICE'
      ? 'ค่าแรง'
      : '';
  const defaultName = itemType === 'SERVICE' ? 'ค่าจ้าง / ค่าแรงบริการ' : '';
  const defaultUnit = itemType === 'OUTSOURCE' || itemType === 'SERVICE' ? 'งาน' : 'Pcs.';

  // Remove empty starter line if blank
  if (modalItems.length === 1 && !modalItems[0].name && !modalItems[0].code && itemType !== 'GENERAL') {
    modalItems = [];
  }

  modalItems.push({
    itemType,
    code: defaultCode,
    name: defaultName,
    qty: 1,
    unit: defaultUnit,
    cost: 0,
    price: 0,
  });
  renderDocModalItems();
}

function removeDocItemRow(idx) {
  modalItems.splice(idx, 1);
  renderDocModalItems();
}

function renderDocModalItems() {
  const tbody = document.getElementById('docItemsTbody');
  const meta = DOC_META[editingDocType];
  const showCostCol = canSeeCost();

  const thCost = document.getElementById('thCostColumn');
  const costHint = document.getElementById('costColumnHint');
  if (thCost) thCost.style.display = showCostCol ? '' : 'none';
  if (costHint) costHint.style.display = showCostCol ? '' : 'none';

  tbody.innerHTML = modalItems
    .map((it, idx) => {
      const badgeColor =
        it.itemType === 'STOCK'
          ? 'bg-sky-50 text-sky-700 border-sky-200'
          : it.itemType === 'FRESH_PART'
          ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
          : it.itemType === 'OUTSOURCE'
          ? 'bg-amber-50 text-amber-800 border-amber-200'
          : it.itemType === 'SERVICE'
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : 'bg-slate-50 text-slate-700 border-slate-200';

      const lineTotal = (Number(it.qty) || 0) * (Number(it.price) || 0);

      return `
        <tr>
          <td class="py-2 px-2 text-center font-semibold text-slate-500">${esc(idx + 1)}</td>
          <td class="py-2 px-2">
            <input type="text" value="${esc(it.code || '')}" placeholder="รหัส/หมวด"
                   oninput="modalItems[${idx}].code=this.value"
                   class="w-full px-2 py-1.5 rounded-lg border text-xs font-medium ${esc(badgeColor)}" />
          </td>
          <td class="py-2 px-2">
            <input type="text" value="${esc(it.name || '')}" placeholder="ระบุชื่ออะไหล่ / บริการ / รายละเอียดงาน..."
                   oninput="modalItems[${idx}].name=this.value"
                   class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs md:text-sm" />
          </td>
          <td class="py-2 px-2">
            <input type="number" step="any" value="${esc(it.qty)}"
                   oninput="modalItems[${idx}].qty= parseFloat(this.value||0); recalcDocModalTotals();"
                   class="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-right text-xs md:text-sm" />
          </td>
          <td class="py-2 px-2">
            <input type="text" value="${esc(it.unit || 'Pcs.')}"
                   oninput="modalItems[${idx}].unit=this.value"
                   class="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-center text-xs" />
          </td>
          ${
            showCostCol
              ? `<td class="py-2 px-2 bg-sky-50/50">
                   <input type="number" step="0.01" value="${esc(it.cost || 0)}"
                          oninput="modalItems[${idx}].cost=parseFloat(this.value||0); recalcDocModalTotals();"
                          title="ราคาทุนต่อหน่วย (สำหรับคิดกำไรหลังบ้าน)"
                          class="w-full px-2 py-1.5 rounded-lg border border-sky-200 bg-white text-right text-xs text-slate-700" />
                 </td>`
              : ''
          }
          <td class="py-2 px-2">
            <input type="number" step="0.01" value="${esc(it.price || 0)}"
                   oninput="modalItems[${idx}].price=parseFloat(this.value||0); ${
                     !meta.isRevenueSide ? `modalItems[${esc(idx)}].cost=parseFloat(this.value||0);` : ''
                   } recalcDocModalTotals();"
                   class="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-right text-xs md:text-sm font-semibold text-sky-700" />
          </td>
          <td class="py-2 px-2.5 text-right font-bold text-slate-800 whitespace-nowrap" id="lineTotal_${esc(idx)}">
            ${esc(fmtMoney(lineTotal))}
          </td>
          <td class="py-2 px-2 text-center">
            <button type="button" onclick="removeDocItemRow(${idx})" class="text-rose-500 hover:text-rose-700">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </td>
        </tr>
      `;
    })
    .join('');

  recalcDocModalTotals();
}

function recalcDocModalTotals() {
  let subtotal = 0;
  modalItems.forEach((it, idx) => {
    const line = (Number(it.qty) || 0) * (Number(it.price) || 0);
    subtotal += line;
    const cell = document.getElementById(`lineTotal_${idx}`);
    if (cell) cell.textContent = fmtMoney(line);
  });

  const discount = parseFloat(document.getElementById('docDiscountInput')?.value || '0') || 0;
  const grand = Math.max(0, subtotal - discount);

  document.getElementById('docSubtotalDisplay').textContent = `${fmtMoney(subtotal)} บาท`;
  document.getElementById('docGrandTotalDisplay').textContent = `${fmtMoney(grand)} บาท`;
  document.getElementById('docThaiBahtText').textContent = thaiBahtText(grand);
}

// ============================================================================
// Stock Picker Modal (เลือกอะไหล่/บริการจากคลังเข้าบิล)
// ============================================================================
function openStockPickerModal() {
  document.getElementById('stockPickerSearch').value = '';
  document.getElementById('stockPickerTypeFilter').value = 'ALL';
  renderStockPickerList();
  document.getElementById('stockPickerModal').classList.remove('hidden');
}

function closeStockPickerModal() {
  document.getElementById('stockPickerModal').classList.add('hidden');
}

function renderStockPickerList() {
  const q = (document.getElementById('stockPickerSearch').value || '').toLowerCase();
  const tf = document.getElementById('stockPickerTypeFilter').value;
  const isPurchaseDoc = editingDocType === 'PO' || editingDocType === 'RI';

  const list = db.products.filter((p) => {
    if (tf !== 'ALL' && p.type !== tf) return false;
    if (q && !`${p.code} ${p.name} ${p.category}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const tbody = document.getElementById('stockPickerTbody');
  const showCost = canSeeCost();
  tbody.innerHTML = list
    .map(
      (p) => `
      <tr class="hover:bg-sky-50">
        <td class="py-2 px-3 font-bold text-slate-800">${esc(p.code)}</td>
        <td class="py-2 px-3">
          <div class="flex items-center gap-2.5">
            ${
              p.image
                ? `<img src="${esc(p.image)}" alt="" onclick="event.stopPropagation(); openImageLightbox(${jsq(p.id)})" title="คลิกเพื่อขยายรูป" class="w-9 h-9 rounded-lg object-cover border border-slate-200 cursor-pointer shrink-0 hover:ring-2 hover:ring-sky-400" />`
                : `<div class="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-300 shrink-0"><i class="fa-solid fa-cube text-xs"></i></div>`
            }
            <div>
              <div class="font-medium text-slate-800">${esc(p.name)}</div>
              <div class="text-[11px] text-slate-400">${showCost ? `ทุน: ${esc(fmtMoney(p.cost))} | ` : ''}ขาย: ${esc(fmtMoney(p.price))}</div>
            </div>
          </div>
        </td>
        <td class="py-2 px-3 text-right font-semibold ${esc(p.type === 'SERVICE' ? 'text-slate-400' : 'text-slate-700')}">
          ${p.type === 'SERVICE' ? 'บริการ' : `${esc(p.qty)} ${esc(p.unit)}`}
        </td>
        <td class="py-2 px-3 text-right font-bold text-sky-700">${esc(fmtMoney(isPurchaseDoc ? p.cost : p.price))}</td>
        <td class="py-2 px-3 text-center">
          <button type="button" onclick="pickProductIntoDoc(${jsq(p.id)})" class="px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold">
            + เลือก
          </button>
        </td>
      </tr>
    `
    )
    .join('');
}

function pickProductIntoDoc(prodId) {
  const p = db.products.find((x) => x.id === prodId);
  if (!p) return;
  const isPurchaseDoc = editingDocType === 'PO' || editingDocType === 'RI';

  // Remove empty starter line if blank
  if (modalItems.length === 1 && !modalItems[0].name && !modalItems[0].code) {
    modalItems = [];
  }

  modalItems.push({
    itemType: p.type === 'SERVICE' ? 'SERVICE' : 'STOCK',
    code: p.code,
    name: p.name,
    qty: 1,
    unit: p.unit || 'Pcs.',
    cost: Number(p.cost) || 0,
    price: isPurchaseDoc ? Number(p.cost) || 0 : Number(p.price) || 0,
  });

  renderDocModalItems();
  showToast(`เพิ่ม "${p.code} - ${p.name}" ลงในบิลแล้ว`, 'success');
}

// ============================================================================
// Save Document & Automatic Stock Update + Admin Lock Enforcement
// ============================================================================
function saveDocumentFromModal() {
  const partyName = document.getElementById('docPartyName').value.trim();
  if (!partyName) {
    showToast('กรุณาระบุชื่อลูกค้า หรือ ผู้จำหน่าย', 'warning');
    return;
  }

  const validItems = modalItems.filter((it) => (it.name || '').trim() !== '' || (Number(it.price) || 0) > 0);
  if (validItems.length === 0) {
    showToast('กรุณาเพิ่มรายการในเอกสารอย่างน้อย 1 รายการ', 'warning');
    return;
  }

  const meta = DOC_META[editingDocType];
  const acc = getCurrentAccount();

  let existingDoc = null;
  if (editingDocId) {
    existingDoc = db.documents.find((d) => d.id === editingDocId) || null;
  }

  const selectedCategory = document.getElementById('docContactCategory')?.value || 'ลูกค้าทั่วไป';
  const saveToContactChecked = document.getElementById('docSaveToContact')?.checked ?? true;

  const chosenStatus = document.getElementById('docStatusInput')?.value || getDefaultDocStatus(editingDocType);
  const willLockOnSave =
    editingDocType === 'RI'
      ? shouldDocApplyStock({ type: 'RI', status: chosenStatus })
      : meta.locksForAdmin
      ? true
      : false;

  const docObj = {
    id: editingDocId || `DOC_${editingDocType}_${Date.now()}`,
    type: editingDocType,
    docNo: document.getElementById('docNumberInput').value.trim() || generateNextDocNo(editingDocType),
    date: document.getElementById('docDateInput').value,
    creditDays: parseInt(document.getElementById('docCreditDays').value || '0', 10),
    dueDate: document.getElementById('docDueDateInput').value,
    partyName,
    partyPhone: document.getElementById('docPartyPhone').value.trim(),
    partyAddress: document.getElementById('docPartyAddress').value.trim(),
    contactCategory: selectedCategory === '__ADD_NEW__' ? 'ลูกค้าทั่วไป' : selectedCategory,
    projectVehicle: document.getElementById('docProjectVehicle').value.trim(),
    reference: document.getElementById('docRefInput').value.trim(),
    sourceDocId: existingDoc?.sourceDocId || editingSourceDocId || null,
    discount: parseFloat(document.getElementById('docDiscountInput').value || '0') || 0,
    notes: document.getElementById('docNotesInput').value,
    items: validItems,
    createdBy: existingDoc?.createdBy || acc.id,
    createdByName: existingDoc?.createdByName || `${acc.name} (${acc.fullName})`,
    locked: willLockOnSave,
    status: chosenStatus,
    stockApplied: false,
    stockInheritedFrom: null,
  };

  if (editingDocId && existingDoc) {
    const idx = db.documents.findIndex((d) => d.id === editingDocId);
    if (idx !== -1) {
      // คืนสต็อกของรายการเก่าก่อน (ถ้าเคยตัด/รับสต็อกไว้เอง) เพื่อคำนวณยอดสต็อกใหม่ให้ตรง 100%
      if (existingDoc.stockApplied && !existingDoc.stockInheritedFrom) {
        applyStockForDoc(existingDoc, 'REVERT');
      } else if (existingDoc.stockApplied && existingDoc.stockInheritedFrom) {
        docObj.stockApplied = true;
        docObj.stockInheritedFrom = existingDoc.stockInheritedFrom;
      }
      db.documents[idx] = docObj;
    }
  } else {
    db.documents.unshift(docObj);
  }

  // 1) ตัด/รับ/คืนสต็อกอัตโนมัติตามประเภทและสถานะเอกสาร (BL วางบิลแล้วตัดสต็อกทันที, RE ไม่ตัดซ้ำกับ BL)
  let stockMsg = '';
  const wantStock = shouldDocApplyStock(docObj);
  if (wantStock && !docObj.stockApplied) {
    const res = applyStockForDoc(docObj, 'APPLY');
    if (res === 'DEDUCTED') stockMsg = ' | 📦 ตัดสต็อกสินค้าแล้ว';
    else if (res === 'ADDED') stockMsg = ' | 📦 บวกรับสต็อกเข้าคลังแล้ว';
    else if (res === 'INHERITED') stockMsg = ` | 📦 ใช้ยอดตัดสต็อกเดิมจาก ${docObj.stockInheritedFrom} (ไม่ตัดซ้ำ)`;
  } else if (!wantStock && docObj.stockApplied) {
    applyStockForDoc(docObj, 'REVERT');
    stockMsg = ' | ↩️ คืนยอดสต็อกแล้ว';
  }

  // 2) ซิงค์สถานะเอกสารต้นทาง-ปลายทางให้สอดคล้องต่อๆ กันอัตโนมัติ
  const syncNotes = syncLinkedDocumentStatuses(docObj);
  const syncMsg = syncNotes.length > 0 ? ` | ซิงค์ต่อเนื่อง: ${syncNotes.join(', ')}` : '';

  // 3) บันทึก/อัปเดตประวัติลูกค้า สถานประกอบการ และรุ่นรถลงหมวดหมู่ที่เลือกอัตโนมัติ
  if (saveToContactChecked) {
    upsertContactFromDoc(docObj, docObj.contactCategory);
  }

  editingSourceDocId = null;
  saveDatabase();
  closeDocModal();
  renderCurrentPage();
  showToast(`บันทึก${meta.titleTh} ${docObj.docNo} เรียบร้อยแล้ว${stockMsg}${syncMsg}`, 'success');
}

function deleteDocument(docId) {
  const doc = db.documents.find((d) => d.id === docId);
  if (!doc) return;
  if (doc.locked && !isBoss()) {
    showToast('เอกสารนี้ถูกล็อกแล้ว แอดมินไม่สามารถลบได้ (ต้องให้ BOSS ลบให้)', 'warning');
    return;
  }
  if (!confirm(`ยืนยันการลบเอกสาร ${doc.docNo} ?`)) return;

  // คืนยอดสต็อกถ้าเอกสารถูกตัด/บวกสต็อกไว้ และซิงค์สถานะเอกสารต้นทางกลับให้สอดคล้อง
  let stockMsg = '';
  if (doc.stockApplied) {
    const res = applyStockForDoc(doc, 'REVERT');
    if (res === 'REVERTED') stockMsg = ' (คืนยอดสต็อกกลับคลังแล้ว)';
  }
  doc.status = 'ยกเลิก';
  syncLinkedDocumentStatuses(doc);

  db.documents = db.documents.filter((d) => d.id !== docId);
  saveDatabase();
  renderCurrentPage();
  showToast(`ลบเอกสาร ${doc.docNo} แล้ว${stockMsg}`, 'info');
}

// ============================================================================
// One-Click Document Flow Conversion (QT ➔ BL ➔ RE and PO ➔ RI)
// ============================================================================
function convertDocument(sourceDocId, targetType) {
  if (!canAccessPage(targetType)) {
    showToast('ตำแหน่งผู้ใช้งานของคุณไม่มีสิทธิ์ออกเอกสารประเภทนี้', 'warning');
    return;
  }
  const src = db.documents.find((d) => d.id === sourceDocId);
  if (!src) return;
  const targetMeta = DOC_META[targetType];

  closePreviewModal();
  openDocModal(targetType);
  editingSourceDocId = src.id;

  document.getElementById('docPartyName').value = src.partyName || '';
  document.getElementById('docPartyPhone').value = src.partyPhone || '';
  document.getElementById('docPartyAddress').value = src.partyAddress || '';
  document.getElementById('docProjectVehicle').value = src.projectVehicle || '';
  document.getElementById('docRefInput').value = src.docNo;
  document.getElementById('docDiscountInput').value = src.discount || 0;
  document.getElementById('docNotesInput').value =
    targetType === 'QT' ? db.company.qtNote : targetMeta.isRevenueSide ? db.company.billNote : src.notes || '';

  modalItems = JSON.parse(JSON.stringify(src.items || []));
  renderDocModalItems();
  showToast(`ดึงข้อมูลจาก ${src.docNo} มาสร้าง${targetMeta.titleTh}แล้ว กดบันทึกได้เลย!`, 'info');
}

// ============================================================================
// A4 Document Preview, Print & Online Bill Sharing (Matches LP CAR SERVICE Layout in Blue & White)
// ============================================================================
function buildA4DocumentHTML(doc) {
  const c = db.company;
  const meta = DOC_META[doc.type];
  const t = calcDocTotals(doc);
  const signerName = (doc.createdByName || '').replace(/^แอดมิน \d+\s*\(|\)$/g, '') || doc.createdByName || c.nameTh;
  const logoSrc = window.LP_LOGO_DATA_URI || 'logo-cropped.png';

  return `
    <div class="a4-corner-ribbon"></div>
    <div class="a4-corner-page">1</div>

    <!-- Top Content -->
    <div>
      <!-- Header Row -->
      <div class="flex justify-between items-start gap-6 pb-4">
        <!-- Left: LP CAR SERVICE Official Logo & Company Info -->
        <div class="w-[52%]">
          <div class="mb-2.5">
            <img src="${esc(logoSrc)}" alt="LP CAR SERVICE" class="h-16 w-auto object-contain" />
          </div>
          <div class="text-[12.5px] leading-relaxed text-slate-800 mt-1">
            <div class="font-bold text-slate-900">${esc(c.nameTh)}</div>
            <div>${esc(c.address)}</div>
            <div>เลขประจำตัวผู้เสียภาษี ${esc(c.taxId)}</div>
            <div>เบอร์มือถือ ${esc(c.phone)}</div>
          </div>

          <div class="mt-4 text-[12.5px] leading-relaxed">
            <div class="font-bold text-sky-600">${esc(meta.partyLabel)}</div>
            <div class="font-semibold text-slate-900">${esc(doc.partyName || '-')}</div>
            ${doc.partyAddress ? `<div class="text-slate-700">${esc(doc.partyAddress)}</div>` : ''}
          </div>
        </div>

        <!-- Right: Document Title & Metadata Table -->
        <div class="w-[46%]">
          <div class="text-center pb-2.5 border-b border-slate-300">
            <div class="text-2xl font-bold text-sky-600">${esc(meta.titleTh)}</div>
            <div class="text-xs text-sky-700 font-medium">ต้นฉบับ / ${esc(meta.titleEn)}</div>
          </div>

          <div class="py-2.5 border-b border-slate-300 text-[12.5px] space-y-1">
            <div class="grid grid-cols-3">
              <span class="text-sky-600 font-medium">เลขที่</span>
              <span class="col-span-2 font-semibold text-slate-900">${esc(doc.docNo)}</span>
            </div>
            <div class="grid grid-cols-3">
              <span class="text-sky-600 font-medium">วันที่</span>
              <span class="col-span-2 text-slate-800">${esc(fmtDateThai(doc.date))}</span>
            </div>
            ${
              doc.creditDays > 0
                ? `<div class="grid grid-cols-3">
                     <span class="text-sky-600 font-medium">เครดิต</span>
                     <span class="col-span-2 text-slate-800">${esc(doc.creditDays)} วัน</span>
                   </div>`
                : ''
            }
            <div class="grid grid-cols-3">
              <span class="text-sky-600 font-medium">ครบกำหนด</span>
              <span class="col-span-2 text-slate-800">${esc(fmtDateThai(doc.dueDate || doc.date))}</span>
            </div>
            <div class="grid grid-cols-3">
              <span class="text-sky-600 font-medium">${esc(meta.isRevenueSide ? 'ผู้ขาย/ผู้ออก' : 'ผู้จัดทำ')}</span>
              <span class="col-span-2 text-slate-800">${esc(doc.createdByName || doc.createdBy)}</span>
            </div>
            ${
              doc.reference
                ? `<div class="grid grid-cols-3">
                     <span class="text-sky-600 font-medium">อ้างอิง</span>
                     <span class="col-span-2 text-slate-800">${esc(doc.reference)}</span>
                   </div>`
                : ''
            }
          </div>

          <div class="py-2 text-[12.5px] space-y-1">
            <div class="grid grid-cols-3">
              <span class="text-sky-600 font-medium">ชื่องาน</span>
              <span class="col-span-2 font-medium text-slate-900">${esc(doc.projectVehicle || '-')}</span>
            </div>
            ${
              doc.partyPhone
                ? `<div class="grid grid-cols-3">
                     <span class="text-sky-600 font-medium">ผู้ติดต่อ</span>
                     <span class="col-span-2 text-slate-800">${esc(doc.partyPhone)}</span>
                   </div>`
                : ''
            }
          </div>
        </div>
      </div>

      <!-- Line Items Table -->
      <table class="a4-doc-table">
        <thead>
          <tr>
            <th class="w-10 text-center">#</th>
            <th class="text-left">รายละเอียด</th>
            <th class="w-24 text-right">จำนวน</th>
            <th class="w-16 text-left">หน่วย</th>
            <th class="w-28 text-right">ราคาต่อหน่วย</th>
            <th class="w-28 text-right">ยอดรวม</th>
          </tr>
        </thead>
        <tbody>
          ${(doc.items || [])
            .map((it, i) => {
              const lineTotal = (Number(it.qty) || 0) * (Number(it.price) || 0);
              return `
                <tr>
                  <td class="text-center">${esc(i + 1)}</td>
                  <td>
                    <div class="font-medium text-slate-900">${esc(it.name)}</div>
                    ${it.code && !it.code.startsWith('ซื้อสด') && !it.code.startsWith('งานนอก') && !it.code.startsWith('ค่าแรง') ? `<div class="text-xs text-slate-600">(${esc(it.code)})</div>` : ''}
                  </td>
                  <td class="text-right">${esc(Number(it.qty))}</td>
                  <td class="text-left">${esc(it.unit || '')}</td>
                  <td class="text-right">${esc(fmtMoney(it.price))}</td>
                  <td class="text-right font-medium">${esc(fmtMoney(lineTotal))}</td>
                </tr>
              `;
            })
            .join('')}
        </tbody>
      </table>

      <!-- Totals & Thai Baht Text -->
      <div class="grid grid-cols-12 gap-4 mt-5 items-start">
        <div class="col-span-7 text-[12.5px]">
          <div class="mt-2 font-medium text-slate-800">${esc(thaiBahtText(t.grandTotal))}</div>
          ${
            doc.notes
              ? `<div class="mt-5">
                   <div class="text-sky-600 font-semibold mb-1">หมายเหตุ</div>
                   <div class="whitespace-pre-line text-slate-700 leading-relaxed text-[12px]">${esc(doc.notes)}</div>
                 </div>`
              : ''
          }
        </div>
        <div class="col-span-5 text-[13px] space-y-2">
          <div class="flex justify-between">
            <span class="text-sky-600 font-medium">รวมเป็นเงิน</span>
            <span class="font-semibold text-slate-900">${esc(fmtMoney(t.subtotal))} บาท</span>
          </div>
          ${
            t.discount > 0
              ? `<div class="flex justify-between">
                   <span class="text-sky-600 font-medium">ส่วนลด</span>
                   <span class="font-semibold text-slate-900">${esc(fmtMoney(t.discount))} บาท</span>
                 </div>
                 <div class="flex justify-between">
                   <span class="text-sky-600 font-medium">จำนวนเงินหลังหักส่วนลด</span>
                   <span class="font-semibold text-slate-900">${esc(fmtMoney(t.grandTotal))} บาท</span>
                 </div>`
              : ''
          }
          <div class="flex justify-between pt-2 border-t border-slate-300">
            <span class="text-sky-700 font-bold">จำนวนเงินรวมทั้งสิ้น</span>
            <span class="font-bold text-slate-900 text-base">${esc(fmtMoney(t.grandTotal))} บาท</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Bottom Signature Block (Matches LP CAR SERVICE Layout) -->
    <div class="pt-10 mt-8">
      <div class="flex justify-between text-xs text-slate-800 mb-6">
        <div>ในนาม ${esc(doc.partyName || 'ลูกค้า')}</div>
        <div>ในนาม ${esc(c.nameTh)}</div>
      </div>

      <div class="grid grid-cols-12 items-end gap-4 text-center text-xs">
        <div class="col-span-3">
          <div class="border-b border-slate-300 h-10"></div>
          <div class="mt-1.5 text-slate-700">${esc(meta.signerLeftLabel)}</div>
        </div>
        <div class="col-span-2">
          <div class="border-b border-slate-300 h-10"></div>
          <div class="mt-1.5 text-slate-700">วันที่</div>
        </div>
        <div class="col-span-2 flex flex-col items-center justify-center pb-1">
          <img src="${esc(logoSrc)}" alt="LP CAR SERVICE" class="h-8 w-auto object-contain" />
        </div>
        <div class="col-span-3">
          <div class="border-b border-slate-300 h-10 flex items-center justify-center font-serif italic text-xl text-slate-800">
            ${esc(c.signatureText || signerName)}
          </div>
          <div class="mt-1.5 text-slate-700">${esc(meta.signerRightLabel)}</div>
        </div>
        <div class="col-span-2">
          <div class="border-b border-slate-300 h-10 flex items-end justify-center pb-1 text-slate-800">
            ${esc(fmtDateThai(doc.date))}
          </div>
          <div class="mt-1.5 text-slate-700">วันที่</div>
        </div>
      </div>
    </div>
  `;
}

function openPreviewModal(docId) {
  const doc = db.documents.find((d) => d.id === docId);
  if (!doc) return;
  previewingDocId = docId;
  const meta = DOC_META[doc.type];

  document.getElementById('previewModalBadge').textContent = meta.code;
  document.getElementById('previewModalDocTitle').textContent = `${meta.titleTh} #${doc.docNo} (${doc.partyName})`;
  const previewStatusEl = document.getElementById('previewStatusContainer');
  if (previewStatusEl) {
    previewStatusEl.innerHTML = renderDocStatusControl(doc);
  }
  document.getElementById('printArea').innerHTML = buildA4DocumentHTML(doc);

  // One-click conversion buttons inside preview modal (แสดงเฉพาะปุ่มที่ตำแหน่งนี้มีสิทธิ์)
  const convEl = document.getElementById('previewConvertButtons');
  if (doc.type === 'QT') {
    convEl.innerHTML = `
      ${canAccessPage('BL') ? `<button onclick="convertDocument(${jsq(doc.id)}, 'BL')" class="px-3 py-2 rounded-xl bg-sky-100 hover:bg-sky-200 text-sky-800 text-xs font-bold">➔ สร้างใบวางบิล (BL)</button>` : ''}
      ${canAccessPage('RE') ? `<button onclick="convertDocument(${jsq(doc.id)}, 'RE')" class="px-3 py-2 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-xs font-bold">➔ สร้างใบเสร็จรับเงิน (RE)</button>` : ''}
    `;
  } else if (doc.type === 'BL' && canAccessPage('RE')) {
    convEl.innerHTML = `
      <button onclick="convertDocument(${jsq(doc.id)}, 'RE')" class="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
        ➔ รับชำระเงินออกใบเสร็จ (RE)
      </button>
    `;
  } else if (doc.type === 'PO' && canAccessPage('RI')) {
    convEl.innerHTML = `
      <button onclick="convertDocument(${jsq(doc.id)}, 'RI')" class="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
        ➔ รับสินค้าเข้าสต็อก (RI)
      </button>
    `;
  } else if (doc.type === 'RI' && !doc.stockApplied && !isDocCancelled(doc)) {
    convEl.innerHTML = `
      <button onclick="confirmReceiveStockFromRI(${jsq(doc.id)})" class="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm">
        📦 กดรับเข้าสต็อกแล้ว
      </button>
    `;
  } else {
    convEl.innerHTML = '';
  }

  document.getElementById('previewModal').classList.remove('hidden');
}

function closePreviewModal() {
  document.getElementById('previewModal').classList.add('hidden');
}

function copyOnlineDocLink() {
  if (!previewingDocId) return;
  const doc = db.documents.find((d) => d.id === previewingDocId);
  if (!doc) return;
  const url = `${window.location.origin}${window.location.pathname}?doc=${encodeURIComponent(doc.id)}`;
  navigator.clipboard.writeText(url).then(() => {
    showToast('คัดลอกลิงก์บิลออนไลน์แล้ว! ส่งให้ลูกค้าทาง LINE ได้เลย', 'success');
  });
}

// Helper to wrap text lines on 2D Canvas
function wrapCanvasText(ctx, text, maxWidth) {
  const rawLines = String(text || '').split('\n');
  const lines = [];
  for (const raw of rawLines) {
    if (!raw) {
      lines.push('');
      continue;
    }
    let current = '';
    for (let i = 0; i < raw.length; i++) {
      const testLine = current + raw[i];
      if (ctx.measureText(testLine).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = raw[i];
      } else {
        current = testLine;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

// High-Resolution Native 2D Canvas A4 Document Renderer (Works 100% offline & file:// without CORS or CSS bugs)
async function renderDocToCanvasNative(doc) {
  const c = db.company;
  const meta = DOC_META[doc.type] || DOC_META.QT;
  const t = calcDocTotals(doc);
  const signerName = (doc.createdByName || '').replace(/^แอดมิน \d+\s*\(|\)$/g, '') || doc.createdByName || c.nameTh;
  const fontStack = '"Sarabun", "Tahoma", sans-serif';

  // Load official LP CAR SERVICE logo from embedded Base64 Data URI
  let logoImg = null;
  const logoSrc = window.LP_LOGO_DATA_URI || 'logo-cropped.png';
  try {
    logoImg = await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = logoSrc;
    });
  } catch (e) {
    logoImg = null;
  }

  const W = 1240;
  const padX = 76;
  const contentW = W - padX * 2;

  // Pre-measure item rows so canvas height expands if there are many items
  const tempCanvas = document.createElement('canvas');
  const tempCtx = tempCanvas.getContext('2d');
  tempCtx.font = `500 20px ${fontStack}`;

  const items = doc.items || [];
  const preparedItems = items.map((it, idx) => {
    const nameLines = wrapCanvasText(tempCtx, it.name || '-', 460);
    const hasSubCode = it.code && !it.code.startsWith('ซื้อสด') && !it.code.startsWith('งานนอก') && !it.code.startsWith('ค่าแรง');
    const rowH = Math.max(54, nameLines.length * 26 + (hasSubCode ? 22 : 0) + 22);
    return {
      idx: idx + 1,
      nameLines,
      codeText: hasSubCode ? `(${it.code})` : '',
      qty: Number(it.qty) || 0,
      unit: it.unit || '',
      price: fmtMoney(it.price),
      total: fmtMoney((Number(it.qty) || 0) * (Number(it.price) || 0)),
      rowH,
    };
  });

  const totalTableRowsH = preparedItems.reduce((sum, r) => sum + r.rowH, 0);
  const H = Math.max(1754, 980 + totalTableRowsH);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 1. White A4 background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);

  // 2. Top-Right Blue Corner Ribbon
  ctx.fillStyle = '#bae6fd';
  ctx.beginPath();
  ctx.moveTo(W - 115, 0);
  ctx.lineTo(W, 0);
  ctx.lineTo(W, 115);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0369a1';
  ctx.font = `bold 20px ${fontStack}`;
  ctx.textAlign = 'center';
  ctx.fillText('1', W - 32, 38);

  // 3. Left Header: Official Logo & Shop Info
  let leftY = 64;
  if (logoImg && logoImg.width > 0) {
    const targetH = 92;
    const targetW = (logoImg.width / logoImg.height) * targetH;
    ctx.drawImage(logoImg, padX, leftY, targetW, targetH);
    leftY += targetH + 18;
  } else {
    ctx.fillStyle = '#0284c7';
    ctx.font = `bold 34px ${fontStack}`;
    ctx.textAlign = 'left';
    ctx.fillText('LP CAR // SERVICE', padX, leftY + 34);
    leftY += 56;
  }

  ctx.textAlign = 'left';
  ctx.fillStyle = '#0f172a';
  ctx.font = `bold 21px ${fontStack}`;
  ctx.fillText(c.nameTh, padX, leftY + 20);
  leftY += 30;

  ctx.fillStyle = '#334155';
  ctx.font = `400 18.5px ${fontStack}`;
  const addrLines = wrapCanvasText(ctx, c.address, 540);
  for (const line of addrLines) {
    ctx.fillText(line, padX, leftY + 18);
    leftY += 26;
  }
  ctx.fillText(`เลขประจำตัวผู้เสียภาษี ${c.taxId}`, padX, leftY + 18);
  leftY += 26;
  ctx.fillText(`เบอร์มือถือ ${c.phone}`, padX, leftY + 18);
  leftY += 42;

  // Customer / Supplier Info
  ctx.fillStyle = '#0284c7';
  ctx.font = `bold 20px ${fontStack}`;
  ctx.fillText(meta.partyLabel, padX, leftY + 18);
  leftY += 28;

  ctx.fillStyle = '#0f172a';
  ctx.font = `bold 21px ${fontStack}`;
  const partyLines = wrapCanvasText(ctx, doc.partyName || '-', 540);
  for (const line of partyLines) {
    ctx.fillText(line, padX, leftY + 18);
    leftY += 27;
  }

  if (doc.partyAddress) {
    ctx.fillStyle = '#334155';
    ctx.font = `400 18.5px ${fontStack}`;
    const pAddrLines = wrapCanvasText(ctx, doc.partyAddress, 540);
    for (const line of pAddrLines) {
      ctx.fillText(line, padX, leftY + 18);
      leftY += 25;
    }
  }

  // 4. Right Header: Document Title & Metadata Box
  const rightX = W - padX - 480;
  const rightW = 480;
  let rightY = 68;

  ctx.textAlign = 'center';
  ctx.fillStyle = '#0284c7';
  ctx.font = `bold 36px ${fontStack}`;
  ctx.fillText(meta.titleTh, rightX + rightW / 2, rightY + 32);
  rightY += 42;

  ctx.fillStyle = '#0369a1';
  ctx.font = `600 18px ${fontStack}`;
  ctx.fillText(`ต้นฉบับ / ${meta.titleEn}`, rightX + rightW / 2, rightY + 20);
  rightY += 34;

  // Divider
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(rightX, rightY);
  ctx.lineTo(rightX + rightW, rightY);
  ctx.stroke();
  rightY += 16;

  const drawMetaRow = (label, val, boldVal = false) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#0284c7';
    ctx.font = `600 19px ${fontStack}`;
    ctx.fillText(label, rightX + 6, rightY + 20);

    ctx.fillStyle = '#0f172a';
    ctx.font = `${boldVal ? 'bold' : '500'} 19px ${fontStack}`;
    const vLines = wrapCanvasText(ctx, val || '-', 310);
    for (const vl of vLines) {
      ctx.fillText(vl, rightX + 155, rightY + 20);
      rightY += 27;
    }
  };

  drawMetaRow('เลขที่', doc.docNo, true);
  drawMetaRow('วันที่', fmtDateThai(doc.date));
  if (doc.creditDays > 0) {
    drawMetaRow('เครดิต', `${doc.creditDays} วัน`);
  }
  drawMetaRow('ครบกำหนด', fmtDateThai(doc.dueDate || doc.date));
  drawMetaRow(meta.isRevenueSide ? 'ผู้ขาย/ผู้ออก' : 'ผู้จัดทำ', doc.createdByName || doc.createdBy);
  if (doc.reference) {
    drawMetaRow('อ้างอิง', doc.reference);
  }

  rightY += 6;
  ctx.beginPath();
  ctx.moveTo(rightX, rightY);
  ctx.lineTo(rightX + rightW, rightY);
  ctx.stroke();
  rightY += 14;

  drawMetaRow('ชื่องาน', doc.projectVehicle || '-', true);
  if (doc.partyPhone) {
    drawMetaRow('ผู้ติดต่อ', doc.partyPhone);
  }

  // 5. Line Items Table
  let tableY = Math.max(leftY, rightY) + 32;
  const thH = 48;

  // Blue Table Header
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(padX, tableY, contentW, thH);

  const colHashX = padX + 32;
  const colDescX = padX + 74;
  const colQtyX = padX + contentW - 390;
  const colUnitX = padX + contentW - 365;
  const colPriceX = padX + contentW - 165;
  const colTotalX = padX + contentW - 16;

  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 19px ${fontStack}`;
  ctx.textAlign = 'center';
  ctx.fillText('#', colHashX, tableY + 31);
  ctx.textAlign = 'left';
  ctx.fillText('รายละเอียด', colDescX, tableY + 31);
  ctx.textAlign = 'right';
  ctx.fillText('จำนวน', colQtyX, tableY + 31);
  ctx.textAlign = 'left';
  ctx.fillText('หน่วย', colUnitX, tableY + 31);
  ctx.textAlign = 'right';
  ctx.fillText('ราคาต่อหน่วย', colPriceX, tableY + 31);
  ctx.fillText('ยอดรวม', colTotalX, tableY + 31);

  tableY += thH;

  // Table Rows
  for (const row of preparedItems) {
    const rowTop = tableY;
    ctx.fillStyle = '#0f172a';
    ctx.font = `500 19px ${fontStack}`;

    ctx.textAlign = 'center';
    ctx.fillText(String(row.idx), colHashX, rowTop + 32);

    ctx.textAlign = 'left';
    let descY = rowTop + 32;
    for (const nl of row.nameLines) {
      ctx.fillText(nl, colDescX, descY);
      descY += 26;
    }
    if (row.codeText) {
      ctx.fillStyle = '#475569';
      ctx.font = `400 16.5px ${fontStack}`;
      ctx.fillText(row.codeText, colDescX, descY - 2);
    }

    ctx.fillStyle = '#0f172a';
    ctx.font = `500 19px ${fontStack}`;
    ctx.textAlign = 'right';
    ctx.fillText(String(row.qty), colQtyX, rowTop + 32);

    ctx.textAlign = 'left';
    ctx.fillText(row.unit, colUnitX, rowTop + 32);

    ctx.textAlign = 'right';
    ctx.fillText(row.price, colPriceX, rowTop + 32);

    ctx.font = `bold 19px ${fontStack}`;
    ctx.fillText(row.total, colTotalX, rowTop + 32);

    tableY += row.rowH;

    // Row bottom border
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(padX, tableY);
    ctx.lineTo(padX + contentW, tableY);
    ctx.stroke();
  }

  // 6. Totals & Thai Baht Text
  let summaryY = tableY + 34;

  // Left: Thai Baht Text & Notes
  ctx.textAlign = 'left';
  ctx.fillStyle = '#1e293b';
  ctx.font = `600 20px ${fontStack}`;
  ctx.fillText(thaiBahtText(t.grandTotal), padX, summaryY + 18);

  if (doc.notes) {
    let noteY = summaryY + 62;
    ctx.fillStyle = '#0284c7';
    ctx.font = `bold 19px ${fontStack}`;
    ctx.fillText('หมายเหตุ', padX, noteY);
    noteY += 28;

    ctx.fillStyle = '#334155';
    ctx.font = `400 18px ${fontStack}`;
    const nLines = wrapCanvasText(ctx, doc.notes, 600);
    for (const nl of nLines) {
      ctx.fillText(nl, padX, noteY);
      noteY += 25;
    }
  }

  // Right: Subtotal, Discount, Grand Total
  const sumLabelX = W - padX - 420;
  const sumValX = W - padX;
  let rSumY = summaryY;

  const drawTotalLine = (label, valText, isGrand = false) => {
    ctx.textAlign = 'left';
    ctx.fillStyle = isGrand ? '#0369a1' : '#0284c7';
    ctx.font = `${isGrand ? 'bold 22px' : '600 20px'} ${fontStack}`;
    ctx.fillText(label, sumLabelX, rSumY + 20);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#0f172a';
    ctx.font = `${isGrand ? 'bold 25px' : 'bold 20px'} ${fontStack}`;
    ctx.fillText(valText, sumValX, rSumY + 20);
    rSumY += isGrand ? 38 : 32;
  };

  drawTotalLine('รวมเป็นเงิน', `${fmtMoney(t.subtotal)} บาท`);
  if (t.discount > 0) {
    drawTotalLine('ส่วนลด', `${fmtMoney(t.discount)} บาท`);
    drawTotalLine('จำนวนเงินหลังหักส่วนลด', `${fmtMoney(t.grandTotal)} บาท`);
  }

  rSumY += 6;
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(sumLabelX, rSumY);
  ctx.lineTo(sumValX, rSumY);
  ctx.stroke();
  rSumY += 14;

  drawTotalLine('จำนวนเงินรวมทั้งสิ้น', `${fmtMoney(t.grandTotal)} บาท`, true);

  // 7. Bottom Signature Section (Anchored near bottom of A4)
  const sigTopY = H - 230;
  ctx.fillStyle = '#1e293b';
  ctx.font = `500 18.5px ${fontStack}`;
  ctx.textAlign = 'left';
  ctx.fillText(`ในนาม ${doc.partyName || 'ลูกค้า'}`, padX, sigTopY);
  ctx.textAlign = 'right';
  ctx.fillText(`ในนาม ${c.nameTh}`, W - padX, sigTopY);

  const lineBaseY = sigTopY + 105;
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.5;

  // Left signature line
  ctx.beginPath();
  ctx.moveTo(padX, lineBaseY);
  ctx.lineTo(padX + 250, lineBaseY);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#334155';
  ctx.font = `400 18px ${fontStack}`;
  ctx.fillText(meta.signerLeftLabel, padX + 125, lineBaseY + 28);

  // Left date line
  ctx.beginPath();
  ctx.moveTo(padX + 280, lineBaseY);
  ctx.lineTo(padX + 430, lineBaseY);
  ctx.stroke();
  ctx.fillText('วันที่', padX + 355, lineBaseY + 28);

  // Center small official LP CAR SERVICE emblem
  if (logoImg && logoImg.width > 0) {
    const sH = 44;
    const sW = (logoImg.width / logoImg.height) * sH;
    ctx.drawImage(logoImg, W / 2 - sW / 2, lineBaseY - sH - 4, sW, sH);
  }

  // Right signature line + italic signature
  const rSigX1 = W - padX - 430;
  const rSigX2 = W - padX - 180;
  ctx.beginPath();
  ctx.moveTo(rSigX1, lineBaseY);
  ctx.lineTo(rSigX2, lineBaseY);
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  ctx.font = `italic 28px Georgia, "Times New Roman", serif`;
  ctx.fillText(c.signatureText || signerName, (rSigX1 + rSigX2) / 2, lineBaseY - 14);

  ctx.fillStyle = '#334155';
  ctx.font = `400 18px ${fontStack}`;
  ctx.fillText(meta.signerRightLabel, (rSigX1 + rSigX2) / 2, lineBaseY + 28);

  // Right date line
  const rDateX1 = W - padX - 150;
  const rDateX2 = W - padX;
  ctx.beginPath();
  ctx.moveTo(rDateX1, lineBaseY);
  ctx.lineTo(rDateX2, lineBaseY);
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  ctx.font = `500 18px ${fontStack}`;
  ctx.fillText(fmtDateThai(doc.date), (rDateX1 + rDateX2) / 2, lineBaseY - 12);
  ctx.fillStyle = '#334155';
  ctx.font = `400 18px ${fontStack}`;
  ctx.fillText('วันที่', (rDateX1 + rDateX2) / 2, lineBaseY + 28);

  return canvas;
}

async function downloadDocAsImage(optionalDocId) {
  const targetDocId = optionalDocId || previewingDocId;
  const doc = db.documents.find((d) => d.id === targetDocId);
  if (!doc) {
    showToast('ไม่พบข้อมูลเอกสารที่จะสร้างรูปภาพ', 'error');
    return;
  }

  try {
    showToast(`กำลังสร้างรูปภาพ ${doc.docNo}.png ความละเอียดสูง...`, 'info');
    const canvas = await renderDocToCanvasNative(doc);
    const fileName = `${doc.docNo}_${(doc.partyName || 'LPCarService').replace(/[\\/:*?"<>|\s]+/g, '_')}.png`;

    canvas.toBlob((blob) => {
      if (!blob) {
        const dataUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = fileName;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        link.remove();
        showToast(`ดาวน์โหลดรูป ${fileName} สำเร็จ! ส่งเข้า LINE ได้เลย`, 'success');
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = fileName;
      link.href = url;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      showToast(`ดาวน์โหลดรูป ${fileName} สำเร็จ! ลากส่งเข้า LINE ได้เลย`, 'success');
    }, 'image/png');
  } catch (err) {
    console.error('downloadDocAsImage error:', err);
    showToast('เกิดข้อผิดพลาดในการสร้างรูปภาพ กรุณาลองอีกครั้ง', 'error');
  }
}

async function copyDocAsImageToClipboard(optionalDocId) {
  const targetDocId = optionalDocId || previewingDocId;
  const doc = db.documents.find((d) => d.id === targetDocId);
  if (!doc) {
    showToast('ไม่พบข้อมูลเอกสารที่จะคัดลอกรูป', 'error');
    return;
  }

  try {
    showToast(`กำลังคัดลอกรูปภาพ ${doc.docNo} ลงคลิปบอร์ด...`, 'info');
    const canvas = await renderDocToCanvasNative(doc);

    canvas.toBlob(async (blob) => {
      if (!blob) {
        await downloadDocAsImage(targetDocId);
        return;
      }
      if (navigator.clipboard && window.ClipboardItem) {
        try {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          showToast(`คัดลอกรูปบิล ${doc.docNo} แล้ว! ไปที่แชท LINE แล้วกด Ctrl+V วางส่งได้เลย`, 'success');
          return;
        } catch (clipErr) {
          console.warn('Clipboard image write fallback to download:', clipErr);
        }
      }
      // Fallback: auto-download if browser blocks clipboard image write
      await downloadDocAsImage(targetDocId);
    }, 'image/png');
  } catch (err) {
    console.error('copyDocAsImageToClipboard error:', err);
    await downloadDocAsImage(targetDocId);
  }
}

function checkOnlineCustomerMode() {
  const params = new URLSearchParams(window.location.search);
  const sharedDocId = params.get('doc');
  if (!sharedDocId) return false;

  const doc = db.documents.find((d) => d.id === sharedDocId || d.docNo === sharedDocId);
  if (!doc) return false;

  previewingDocId = doc.id;
  document.getElementById('loginScreen').classList.add('hidden');
  document.getElementById('appShell').classList.add('hidden');
  document.getElementById('customerOnlineView').classList.remove('hidden');
  document.getElementById('onlineViewTitle').textContent = `${DOC_META[doc.type].titleTh} #${doc.docNo} — ${db.company.nameTh}`;
  document.getElementById('onlinePaperContainer').innerHTML = `<div id="onlinePrintArea" class="a4-paper">${buildA4DocumentHTML(doc)}</div>`;
  return true;
}

function exitOnlineCustomerView() {
  window.history.replaceState({}, '', window.location.pathname);
  document.getElementById('customerOnlineView').classList.add('hidden');
  const needsServerLogin = Boolean(getGoogleSheetConfig().url) && !getSessionToken();
  const savedSessionUser = needsServerLogin ? null : sessionStorage.getItem(SESSION_USER_KEY);
  const rememberedAcc = needsServerLogin ? null : tryAutoLoginRememberedDevice();
  const activeAcc =
    (savedSessionUser && db.accounts.find((a) => a.id === savedSessionUser)) || rememberedAcc;

  if (activeAcc) {
    currentAccountId = activeAcc.id;
    sessionStorage.setItem(SESSION_USER_KEY, activeAcc.id);
    document.getElementById('loginScreen').classList.add('hidden');
    document.getElementById('appShell').classList.remove('hidden');
    updateAccountUI();
    navigateTo(getDefaultLandingPage(activeAcc));
  } else {
    document.getElementById('appShell').classList.add('hidden');
    document.getElementById('loginScreen').classList.remove('hidden');
    applyRememberedUsernameToLoginForm();
  }
}

// ============================================================================
// Product CRUD & Excel (FlowAccount) Import / Export
// ============================================================================
// Product Image Helpers (ย่อภาพคมชัด 800px แล้วอัปโหลดเก็บเป็นไฟล์จริงใน Google Drive + แสดงผลผ่าน =IMAGE() ใน Google Sheets)
function normalizeProductImageUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return { imageUrl: '', driveUrl: '' };
  let m = s.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);
  if (!m) m = s.match(/googleusercontent\.com\/d\/([a-zA-Z0-9_-]{10,})/);
  if (!m) m = s.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (m) {
    return {
      imageUrl: `https://lh3.googleusercontent.com/d/${m[1]}`,
      driveUrl: `https://drive.google.com/file/d/${m[1]}/view`,
    };
  }
  return { imageUrl: s, driveUrl: s.startsWith('http') ? s : '' };
}

function compressImageFileToDataUrl(file, maxDim = 800, maxChars = 160000) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ไฟล์นี้ไม่ใช่รูปภาพที่รองรับ'));
      img.onload = () => {
        let targetMax = maxDim;
        let quality = 0.82;
        let dataUrl = '';
        for (let attempt = 0; attempt < 6; attempt++) {
          let w = img.width;
          let h = img.height;
          if (w > targetMax || h > targetMax) {
            if (w >= h) {
              h = Math.round((h * targetMax) / w);
              w = targetMax;
            } else {
              w = Math.round((w * targetMax) / h);
              h = targetMax;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, w);
          canvas.height = Math.max(1, h);
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          dataUrl = canvas.toDataURL('image/jpeg', quality);
          if (dataUrl.length <= maxChars) break;
          quality = Math.max(0.5, quality - 0.08);
          targetMax = Math.round(targetMax * 0.82);
        }
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function updateProductImagePreviewUI(src, statusNote = '') {
  const imgEl = document.getElementById('prodImagePreview');
  const phEl = document.getElementById('prodImagePlaceholder');
  const rmBtn = document.getElementById('prodImageRemoveBtn');
  const statusEl = document.getElementById('prodImageStatusText');
  const cleanSrc = String(src || '').trim();
  if (cleanSrc) {
    const norm = normalizeProductImageUrl(cleanSrc);
    if (imgEl) {
      imgEl.src = norm.imageUrl;
      imgEl.classList.remove('hidden');
    }
    if (phEl) phEl.classList.add('hidden');
    if (rmBtn) rmBtn.classList.remove('hidden');
    if (statusEl) {
      if (statusNote) {
        statusEl.textContent = statusNote;
      } else if (cleanSrc.startsWith('data:image/')) {
        const kb = Math.max(1, Math.round((cleanSrc.length * 0.75) / 1024));
        statusEl.textContent = `พร้อมอัปโหลดขึ้น Google Drive (~${kb} KB)`;
      } else if (cleanSrc.includes('googleusercontent.com') || cleanSrc.includes('drive.google.com')) {
        statusEl.textContent = '✓ เก็บเป็นลิงก์ Google Drive แล้ว (เปิดดูใน Sheet ได้)';
      } else {
        statusEl.textContent = 'ใช้รูปภาพจากลิงก์ URL';
      }
    }
  } else {
    if (imgEl) {
      imgEl.src = '';
      imgEl.classList.add('hidden');
    }
    if (phEl) phEl.classList.remove('hidden');
    if (rmBtn) rmBtn.classList.add('hidden');
    if (statusEl) statusEl.textContent = 'อัปโหลดเก็บ Google Drive อัตโนมัติ พร้อมลิงก์ดูใน Sheet';
  }
}

async function handleProductImageFileChange(event) {
  const file = event?.target?.files?.[0];
  if (!file) return;
  try {
    const dataUrl = await compressImageFileToDataUrl(file);
    const dataEl = document.getElementById('prodImageData');
    const urlEl = document.getElementById('prodImageUrlInput');
    if (dataEl) dataEl.value = dataUrl;
    if (urlEl) urlEl.value = '';
    const kb = Math.max(1, Math.round((dataUrl.length * 0.75) / 1024));
    updateProductImagePreviewUI(dataUrl, `พร้อมอัปโหลดขึ้น Google Drive (~${kb} KB — กดบันทึกสินค้าได้เลย)`);
  } catch (err) {
    showToast(err.message || 'ไม่สามารถโหลดรูปภาพได้', 'error');
  } finally {
    if (event?.target) event.target.value = '';
  }
}

function handleProductImageUrlInput(val) {
  const trimmed = String(val || '').trim();
  const dataEl = document.getElementById('prodImageData');
  if (trimmed) {
    const norm = normalizeProductImageUrl(trimmed);
    if (dataEl) dataEl.value = norm.imageUrl;
    updateProductImagePreviewUI(
      norm.imageUrl,
      norm.driveUrl && norm.driveUrl.includes('drive.google.com')
        ? '✓ เชื่อมลิงก์ Google Drive แล้ว'
        : 'ใช้รูปจากลิงก์ URL'
    );
  } else if (dataEl && !dataEl.value.startsWith('data:image/')) {
    dataEl.value = '';
    updateProductImagePreviewUI('');
  }
}

function clearProductModalImage() {
  const dataEl = document.getElementById('prodImageData');
  const urlEl = document.getElementById('prodImageUrlInput');
  const fileEl = document.getElementById('prodImageFileInput');
  if (dataEl) dataEl.value = '';
  if (urlEl) urlEl.value = '';
  if (fileEl) fileEl.value = '';
  updateProductImagePreviewUI('');
}

function openImageLightbox(prodId) {
  const p = (db.products || []).find((x) => x.id === prodId);
  if (!p || !p.image) return;
  const norm = normalizeProductImageUrl(p.image);
  const modal = document.getElementById('imageLightboxModal');
  const img = document.getElementById('imageLightboxImg');
  const title = document.getElementById('imageLightboxTitle');
  const driveLinkEl = document.getElementById('imageLightboxDriveLink');
  if (img) img.src = norm.imageUrl;
  if (title) title.textContent = `${p.code || ''} — ${p.name || 'รูปภาพสินค้า'}`;
  const dUrl = p.driveUrl || norm.driveUrl || '';
  if (driveLinkEl) {
    if (dUrl && dUrl.startsWith('http')) {
      driveLinkEl.href = dUrl;
      driveLinkEl.classList.remove('hidden');
    } else {
      driveLinkEl.classList.add('hidden');
    }
  }
  if (modal) {
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  }
}

function closeImageLightbox() {
  const modal = document.getElementById('imageLightboxModal');
  if (modal) {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
}

function openProductModal(prodId = null) {
  const fileEl = document.getElementById('prodImageFileInput');
  if (fileEl) fileEl.value = '';
  if (prodId) {
    const p = db.products.find((x) => x.id === prodId);
    if (!p) return;
    document.getElementById('productModalTitle').textContent = `แก้ไขสินค้า (${p.code})`;
    document.getElementById('prodEditId').value = p.id;
    document.getElementById('prodCode').value = p.code;
    document.getElementById('prodType').value = p.type;
    document.getElementById('prodName').value = p.name;
    document.getElementById('prodCategory').value = p.category || '';
    document.getElementById('prodUnit').value = p.unit || 'Pcs.';
    document.getElementById('prodCost').value = p.cost || 0;
    document.getElementById('prodPrice').value = p.price || 0;
    document.getElementById('prodQty').value = p.qty || 0;
    document.getElementById('prodMinQty').value = p.minQty || 2;
    const imgVal = p.image || '';
    const dataEl = document.getElementById('prodImageData');
    const urlEl = document.getElementById('prodImageUrlInput');
    if (dataEl) dataEl.value = imgVal;
    if (urlEl) urlEl.value = imgVal.startsWith('http') ? imgVal : '';
    updateProductImagePreviewUI(imgVal);
  } else {
    document.getElementById('productModalTitle').textContent = 'เพิ่มสินค้า / อะไหล่ / บริการใหม่';
    document.getElementById('prodEditId').value = '';
    document.getElementById('prodCode').value = '';
    document.getElementById('prodType').value = 'STOCK';
    document.getElementById('prodName').value = '';
    document.getElementById('prodCategory').value = 'อะไหล่เครื่องยนต์';
    document.getElementById('prodUnit').value = 'Pcs.';
    document.getElementById('prodCost').value = 0;
    document.getElementById('prodPrice').value = 0;
    document.getElementById('prodQty').value = 0;
    document.getElementById('prodMinQty').value = 2;
    clearProductModalImage();
  }
  const costInputWrap = document.getElementById('prodCost')?.closest('div');
  if (costInputWrap) costInputWrap.style.display = canSeeCost() ? '' : 'none';
  document.getElementById('productModal').classList.remove('hidden');
}

function closeProductModal() {
  document.getElementById('productModal').classList.add('hidden');
}

function saveProductFromModal() {
  const editId = document.getElementById('prodEditId').value;
  const code = document.getElementById('prodCode').value.trim();
  const name = document.getElementById('prodName').value.trim();
  if (!code || !name) {
    showToast('กรุณากรอกรหัสสินค้าและชื่อสินค้า', 'warning');
    return;
  }

  const rawImageVal = (document.getElementById('prodImageData')?.value || '').trim();
  const normImg = rawImageVal.startsWith('data:image/')
    ? { imageUrl: rawImageVal, driveUrl: '' }
    : normalizeProductImageUrl(rawImageVal);
  const obj = {
    id: editId || `PROD_${Date.now()}`,
    code,
    type: document.getElementById('prodType').value,
    name,
    category: document.getElementById('prodCategory').value.trim(),
    unit: document.getElementById('prodUnit').value.trim() || 'Pcs.',
    cost: parseFloat(document.getElementById('prodCost').value || '0') || 0,
    price: parseFloat(document.getElementById('prodPrice').value || '0') || 0,
    qty: parseFloat(document.getElementById('prodQty').value || '0') || 0,
    minQty: parseFloat(document.getElementById('prodMinQty').value || '0') || 0,
    image: normImg.imageUrl,
    driveUrl: normImg.driveUrl,
  };

  if (editId) {
    const idx = db.products.findIndex((p) => p.id === editId);
    if (idx !== -1) {
      const oldProd = db.products[idx];
      const oldQty = Number(oldProd.qty) || 0;
      const newQty = Number(obj.qty) || 0;
      db.products[idx] = { ...oldProd, ...obj };
      if (obj.type === 'STOCK' && oldQty !== newQty) {
        recordStockLog({
          product: db.products[idx],
          actionType: 'ADJUST',
          qtyChange: newQty - oldQty,
          qtyBefore: oldQty,
          qtyAfter: newQty,
          note: `แก้ไขยอดคงคลังในหน้าสินค้า (${oldQty} ➔ ${newQty} ${obj.unit})`,
        });
      }
    }
  } else {
    db.products.unshift(obj);
    if (obj.type === 'STOCK' && Number(obj.qty) > 0) {
      recordStockLog({
        product: obj,
        actionType: 'IN',
        qtyChange: Number(obj.qty),
        qtyBefore: 0,
        qtyAfter: Number(obj.qty),
        note: 'ตั้งยอดสต็อกเริ่มต้น (เพิ่มสินค้าใหม่)',
      });
    }
  }

  saveDatabase();
  closeProductModal();
  renderCurrentPage();
  showToast(`บันทึกสินค้า "${code} - ${name}" เรียบร้อยแล้ว`, 'success');
}

function deleteProduct(prodId) {
  if (!isBoss()) {
    showToast('เฉพาะ BOSS เท่านั้นที่ลบรายการสินค้าหลักได้', 'warning');
    return;
  }
  if (!confirm('ยืนยันการลบรายการสินค้านี้?')) return;
  db.products = db.products.filter((p) => p.id !== prodId);
  saveDatabase();
  renderCurrentPage();
  showToast('ลบรายการสินค้าแล้ว', 'info');
}

function handleExcelFileImport(event) {
  const file = event.target.files[0];
  if (!file) return;
  showLoadingOverlay('กำลังนำเข้ารายการสินค้าจาก Excel...', `ไฟล์: ${file.name}`);
  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const data = new Uint8Array(e.target.result);
      const workbook = XLSX.read(data, { type: 'array' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });

      let importedCount = 0;
      rows.forEach((row) => {
        const code = String(row['รหัสสินค้า'] || row['Code'] || row['SKU'] || row['รหัส'] || '').trim();
        const name = String(row['ชื่อสินค้า'] || row['รายละเอียด'] || row['Name'] || '').trim();
        if (!code && !name) return;

        const price = parseFloat(row['ราคาขาย'] || row['ราคาต่อหน่วย'] || row['Price'] || 0) || 0;
        const cost = parseFloat(row['ราคาทุน'] || row['ต้นทุน'] || row['Cost'] || 0) || 0;
        const qty = parseFloat(row['จำนวนคงคลัง'] || row['คงเหลือ'] || row['Qty'] || 0) || 0;
        const unit = String(row['หน่วย'] || row['หน่วยนับ'] || row['Unit'] || 'Pcs.').trim();
        const category = String(row['หมวดสินค้า'] || row['หมวดหมู่'] || row['Category'] || 'อะไหล่').trim();
        const rawType = String(row['ประเภท'] || row['Type'] || '');
        const type = rawType.includes('บริการ') || code.startsWith('Z-') ? 'SERVICE' : 'STOCK';

        const existing = db.products.find((p) => p.code === code && code !== '');
        if (existing) {
          existing.name = name || existing.name;
          if (price > 0) existing.price = price;
          if (cost > 0) existing.cost = cost;
          existing.qty = qty;
          existing.unit = unit || existing.unit;
          existing.category = category || existing.category;
        } else {
          db.products.push({
            id: `IMP_${Date.now()}_${importedCount}`,
            code: code || `ITEM-${importedCount + 1}`,
            name: name || code,
            type,
            category,
            unit,
            cost,
            price,
            qty,
            minQty: 2,
          });
        }
        importedCount++;
      });

      saveDatabase();
      renderCurrentPage();
      showToast(`นำเข้า/อัปเดตรายการสินค้าจาก Excel สำเร็จ ${importedCount} รายการ!`, 'success');
    } catch (err) {
      console.error(err);
      showToast('รูปแบบไฟล์ Excel ไม่ถูกต้อง กรุณาตรวจสอบไฟล์', 'error');
    } finally {
      hideLoadingOverlay();
      event.target.value = '';
    }
  };
  reader.readAsArrayBuffer(file);
}

function exportInventoryToExcel() {
  if (typeof XLSX === 'undefined') return;
  const showCost = canSeeCost();
  const exportRows = db.products.map((p) => {
    const row = {
      รหัสสินค้า: p.code,
      ชื่อสินค้า: p.name,
      ประเภท: p.type === 'SERVICE' ? 'บริการ' : p.type === 'STOCK' ? 'สินค้านับสต็อก' : 'สินค้าไม่นับสต็อก',
      หมวดสินค้า: p.category || '',
    };
    if (showCost) row['ราคาทุน'] = p.cost;
    row['ราคาต่อหน่วย'] = p.price;
    row['จำนวนคงคลัง'] = p.qty;
    row['หน่วย'] = p.unit;
    row['สถานะสต็อก'] = p.stockStatus || 'พร้อมขาย';
    return row;
  });
  const ws = XLSX.utils.json_to_sheet(exportRows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Products_LPCarService');
  XLSX.writeFile(wb, `สต็อกสินค้า_LPCarService_${new Date().toISOString().slice(0, 10)}.xlsx`);
}

// ============================================================================
// Bootstrap App on Load (รองรับลิงก์เชิญองค์กร, เปิดหลายแท็บพร้อมกัน และจดจำเครื่อง)
// ============================================================================
window.addEventListener('storage', (ev) => {
  try {
    if (ev.key === STORAGE_KEY && ev.newValue) {
      const updated = JSON.parse(ev.newValue);
      if (updated && Array.isArray(updated.documents)) {
        db = updated;
        if (currentAccountId) {
          updateAccountUI();
          renderCurrentPage();
        }
      }
    } else if (ev.key === ACTIVE_TAB_SESSION_KEY && !ev.newValue) {
      // หากกดออกจากระบบในแท็บอื่น ให้ทุกแท็บล็อกเอาต์พร้อมกัน
      sessionStorage.removeItem(SESSION_USER_KEY);
      document.getElementById('appShell')?.classList.add('hidden');
      document.getElementById('loginScreen')?.classList.remove('hidden');
    }
  } catch (_) {}
});

window.addEventListener('DOMContentLoaded', async () => {
  const capturedOrgKey = captureOrgKeyFromUrl();
  await loadDatabase();
  if (checkOnlineCustomerMode()) return;

  // เชื่อม Google Sheets อยู่แต่ไม่มี Session Token ที่ใช้ได้ -> ต้องเข้าสู่ระบบกับเซิร์ฟเวอร์ใหม่ (ห้ามเข้าแบบออฟไลน์ด้วยข้อมูลเก่า)
  const needsServerLogin = Boolean(getGoogleSheetConfig().url) && !getSessionToken();
  const savedSessionUser = needsServerLogin
    ? null
    : sessionStorage.getItem(SESSION_USER_KEY) || localStorage.getItem(ACTIVE_TAB_SESSION_KEY);
  const sessionAcc = savedSessionUser ? db.accounts.find((a) => a.id === savedSessionUser) : null;
  const rememberedAcc = !sessionAcc && !needsServerLogin ? tryAutoLoginRememberedDevice() : null;
  const activeAcc = sessionAcc || rememberedAcc;

  if (activeAcc) {
    currentAccountId = activeAcc.id;
    setActiveTabSession(activeAcc.id);
    document.getElementById('loginScreen').classList.add('hidden');
    document.getElementById('appShell').classList.remove('hidden');
    updateAccountUI();
    applyDeepLinkAfterAuth(activeAcc);
    if (capturedOrgKey) {
      showToast('บันทึกรหัสเชื่อมต่อองค์กรลงเครื่องนี้เรียบร้อยแล้ว ✓', 'success');
    } else if (rememberedAcc) {
      showToast(`เข้าสู่ระบบอัตโนมัติ (จดจำเครื่องนี้สำหรับ @${activeAcc.username})`, 'info');
    }
  } else {
    document.getElementById('appShell').classList.add('hidden');
    document.getElementById('loginScreen').classList.remove('hidden');
    applyRememberedUsernameToLoginForm();
    if (capturedOrgKey) {
      showToast('เชื่อมรหัสองค์กรเรียบร้อยแล้ว! กรุณาเข้าสู่ระบบด้วย Username ของคุณ', 'success');
    }
  }
});
