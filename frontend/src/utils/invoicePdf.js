import { getBill, itemOptions, paymentLabel, shortOrderId } from './orderFormat';

// jsPDF ke default fonts me ₹ aur emoji nahi hote — isliye PDF me "Rs." aur plain text
const plain = (s) =>
  String(s ?? '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '')
    .replace(/[·•]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();

const rs = (n) => `Rs. ${Number(n || 0).toLocaleString('en-IN')}`;

const PAGE_W = 210;
const MARGIN = 15;
const RIGHT  = PAGE_W - MARGIN;
const ORANGE = [255, 102, 0];

// Pure function: doc ek jsPDF instance hai (test me bhi use hota hai)
export function buildInvoice(doc, order) {
  const bill = getBill(order);
  const placed = new Date(order.createdAt);
  let y = 18;

  const ensureSpace = (needed) => {
    if (y + needed > 280) { doc.addPage(); y = 18; }
  };
  const line = (yy, color = [200, 200, 200]) => {
    doc.setDrawColor(...color);
    doc.setLineWidth(0.3);
    doc.line(MARGIN, yy, RIGHT, yy);
  };

  // ── Header ──
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(...ORANGE);
  doc.text('HeatTreat Pizza', MARGIN, y);
  doc.setFontSize(11);
  doc.setTextColor(60, 60, 60);
  doc.text('TAX INVOICE / ORDER RECEIPT', RIGHT, y, { align: 'right' });

  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(110, 110, 110);
  doc.text('123 Pizza Street, Surat, Gujarat 395001  |  +91 9876543210  |  support@heattreat.com', MARGIN, y);

  y += 5;
  line(y, ORANGE);

  // ── Order meta ──
  y += 8;
  doc.setFontSize(10);
  doc.setTextColor(30, 30, 30);
  doc.setFont('helvetica', 'bold');
  doc.text(`Invoice No: #${shortOrderId(order._id)}`, MARGIN, y);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Date: ${placed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}, ` +
      placed.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    RIGHT, y, { align: 'right' }
  );

  y += 6;
  doc.text(`Status: ${order.status}`, MARGIN, y);
  doc.text(`Payment: ${plain(paymentLabel(order.payment))}`, RIGHT, y, { align: 'right' });

  // ── Delivery ──
  y += 10;
  doc.setFont('helvetica', 'bold');
  doc.text('Deliver To', MARGIN, y);
  doc.setFont('helvetica', 'normal');
  y += 5;
  const addressLines = doc.splitTextToSize(plain(order.address), RIGHT - MARGIN);
  doc.text(addressLines, MARGIN, y);
  y += addressLines.length * 5;
  if (order.phone) { doc.text(`Phone: +91 ${order.phone}`, MARGIN, y); y += 5; }
  if (order.instructions) {
    const note = doc.splitTextToSize(`Note: ${plain(order.instructions)}`, RIGHT - MARGIN);
    doc.text(note, MARGIN, y);
    y += note.length * 5;
  }

  // ── Items table ──
  y += 4;
  doc.setFillColor(245, 245, 245);
  doc.rect(MARGIN, y - 5, RIGHT - MARGIN, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('ITEM', MARGIN + 2, y);
  doc.text('QTY', 128, y, { align: 'right' });
  doc.text('RATE', 158, y, { align: 'right' });
  doc.text('AMOUNT', RIGHT - 2, y, { align: 'right' });
  y += 7;

  (order.cartItems || []).forEach((item) => {
    const name = doc.splitTextToSize(plain(item.name), 95);
    const opts = itemOptions(item) ? doc.splitTextToSize(plain(itemOptions(item)), 95) : [];
    ensureSpace(name.length * 5 + opts.length * 4 + 6);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 30, 30);
    doc.text(name, MARGIN + 2, y);
    doc.setFont('helvetica', 'normal');
    doc.text(String(item.quantity), 128, y, { align: 'right' });
    doc.text(rs(item.price), 158, y, { align: 'right' });
    doc.text(rs(item.price * item.quantity), RIGHT - 2, y, { align: 'right' });
    y += name.length * 5;

    if (opts.length) {
      doc.setFontSize(8);
      doc.setTextColor(120, 120, 120);
      doc.text(opts, MARGIN + 2, y - 1);
      y += opts.length * 4;
      doc.setTextColor(30, 30, 30);
    }
    y += 2;
    line(y - 1, [230, 230, 230]);
    y += 4;
  });

  // ── Totals ──
  ensureSpace(46);
  y += 2;
  const totalRow = (label, value, opts = {}) => {
    doc.setFont('helvetica', opts.bold ? 'bold' : 'normal');
    doc.setFontSize(opts.big ? 12 : 10);
    doc.setTextColor(...(opts.color || [30, 30, 30]));
    doc.text(label, 128, y);
    doc.text(value, RIGHT - 2, y, { align: 'right' });
    y += opts.big ? 8 : 6;
  };

  totalRow('Subtotal', rs(bill.subtotal));
  if (bill.discount > 0) {
    totalRow(`Discount${order.promoCode ? ` (${plain(order.promoCode)})` : ''}`, `- ${rs(bill.discount)}`, { color: [16, 150, 100] });
  }
  totalRow('GST (18%)', rs(bill.gst));
  totalRow('Delivery', bill.deliveryFee ? rs(bill.deliveryFee) : 'FREE');
  line(y - 3);
  y += 2;
  totalRow('TOTAL', rs(bill.total), { bold: true, big: true, color: ORANGE });

  // ── Footer ──
  y += 8;
  ensureSpace(20);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(110, 110, 110);
  doc.text('Thank you for ordering with HeatTreat Pizza!', PAGE_W / 2, y, { align: 'center' });
  y += 5;
  doc.text('This is a computer generated invoice and does not require a signature.', PAGE_W / 2, y, { align: 'center' });

  return doc;
}

// jsPDF sirf tab load hota hai jab user "Download Invoice" dabata hai (bundle chhota rehta hai)
export async function downloadInvoice(order) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  buildInvoice(doc, order);
  doc.save(`HeatTreat_Invoice_${shortOrderId(order._id)}.pdf`);
}