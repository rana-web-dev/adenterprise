import 'regenerator-runtime/runtime';
import { readFileSync } from 'fs';
import { PDFDocument, rgb, type PDFFont, type RGB } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongo';
import { Order } from '@/lib/models/order';

const FONT_PATH_BENGALI = new URL('../../../public/fonts/NotoSansBengali-Regular.ttf', import.meta.url);
const FONT_PATH_LATIN = new URL('../../../public/fonts/NotoSans-Regular.ttf', import.meta.url);
const formatCurrency = (value: number) => `BDT ${value.toFixed(2)}`;
const normalizeText = (value: string) => value?.normalize?.('NFC') ?? '';
const isBengaliCodePoint = (codePoint: number) => codePoint >= 0x0980 && codePoint <= 0x09FF;
const isLatinCodePoint = (codePoint: number) =>
  (codePoint >= 0x0041 && codePoint <= 0x005A) || // A-Z
  (codePoint >= 0x0061 && codePoint <= 0x007A) || // a-z
  (codePoint >= 0x0030 && codePoint <= 0x0039); // 0-9
const isNeutralCodePoint = (codePoint: number) =>
  codePoint === 0x200C ||
  codePoint === 0x200D ||
  codePoint === 0x0020 ||
  codePoint === 0x002D ||
  codePoint === 0x002E ||
  codePoint === 0x002F ||
  codePoint === 0x003A ||
  codePoint === 0x003B ||
  codePoint === 0x002C ||
  codePoint === 0x003F ||
  codePoint === 0x0021 ||
  codePoint === 0x0022 ||
  codePoint === 0x0027 ||
  codePoint === 0x0028 ||
  codePoint === 0x0029 ||
  codePoint === 0x002C ||
  codePoint === 0x003B ||
  codePoint === 0x003A ||
  codePoint === 0x002F ||
  codePoint === 0x005F ||
  codePoint === 0x003C ||
  codePoint === 0x003E ||
  codePoint === 0x005B ||
  codePoint === 0x005D ||
  codePoint === 0x007B ||
  codePoint === 0x007D ||
  codePoint === 0x0022 ||
  codePoint === 0x0027;

const getScriptType = (char: string) => {
  const code = char.codePointAt(0) ?? 0;
  if (isBengaliCodePoint(code)) return 'bengali';
  if (isLatinCodePoint(code)) return 'latin';
  if (isNeutralCodePoint(code)) return 'neutral';
  return 'latin';
};

type ScriptType = 'bengali' | 'latin' | 'neutral';

type PdfOrderItem = {
  _id: string;
  name: string;
  quantity: number;
  salePrice: number;
  regularPrice: number;
};

type PdfOrder = {
  _id: string;
  orderNumber: string;
  customer: {
    fullName: string;
    phone: string;
    address: string;
    division?: { id: string; name: string; bn_name: string };
    district?: { id: string; name: string; bn_name: string };
    upazila?: { id: string; name: string; bn_name: string };
  };
  paymentMethod: 'Cash on Delivery' | 'bKash' | 'Nagad';
  paymentDetails?: {
    number: string;
    transactionId: string;
  };
  items: PdfOrderItem[];
  totals: {
    subtotal: number;
    shipping: number;
    paymentCharge: number;
    total: number;
  };
  status: string;
  createdAt: string;
};

const getFontForChar = (char: string, currentFont: ScriptType, nextFont: ScriptType | null) => {
  const script = getScriptType(char);
  if (script === 'bengali') return 'bengali';
  if (script === 'latin') return 'latin';
  if (script === 'neutral') {
    if (currentFont === 'bengali' || nextFont === 'bengali') return 'bengali';
    return 'latin';
  }
  return 'latin';
};

const buildInvoicePdf = async (order: PdfOrder) => {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  const bengaliFontBytes = readFileSync(FONT_PATH_BENGALI);
  const latinFontBytes = readFileSync(FONT_PATH_LATIN);
  const bengaliFont = await pdfDoc.embedFont(bengaliFontBytes, { subset: false });
  const latinFont = await pdfDoc.embedFont(latinFontBytes, { subset: false });

  const page = pdfDoc.addPage([595, 842]);
  const { width } = page.getSize();
  const margin = 50;
  let y = 780;
  const lineHeight = 18;

  const buildTextRuns = (text: string) => {
    const runs: { text: string; font: PDFFont }[] = [];
    let currentFont: PDFFont | null = null;
    let currentText = '';

    const peekNextScript = (startIndex: number) => {
      for (let j = startIndex + 1; j < text.length; j += 1) {
        const script = getScriptType(text[j]);
        if (script === 'neutral') continue;
        return script;
      }
      return null;
    };

    for (let idx = 0; idx < text.length; idx += 1) {
      const char = text[idx];
      const nextScript = peekNextScript(idx);
      const nextFontHint = nextScript === 'bengali' ? 'bengali' : null;
      const targetFont = getFontForChar(char, currentFont === bengaliFont ? 'bengali' : 'latin', nextFontHint);
      const font = targetFont === 'bengali' ? bengaliFont : latinFont;

      if (!currentFont || currentFont !== font) {
        if (currentText && currentFont) runs.push({ text: currentText, font: currentFont });
        currentText = char;
        currentFont = font;
      } else {
        currentText += char;
      }
    }

    if (currentText && currentFont) runs.push({ text: currentText, font: currentFont });
    return runs;
  };

  const measureMixedTextWidth = (text: string, size: number) =>
    buildTextRuns(text).reduce((sum, run) => sum + run.font.widthOfTextAtSize(run.text, size), 0);

  const wrapText = (text: string, maxWidth: number, size: number) => {
    const words = text.split(' ');
    const lines: string[] = [];
    let currentLine = '';

    const flushLine = () => {
      if (currentLine) {
        lines.push(currentLine);
        currentLine = '';
      }
    };

    const splitLongWord = (word: string) => {
      let chunk = '';
      for (const char of word) {
        const potentialChunk = chunk ? `${chunk}${char}` : char;
        if (measureMixedTextWidth(potentialChunk, size) <= maxWidth) {
          chunk = potentialChunk;
        } else {
          if (chunk) {
            lines.push(chunk);
          }
          chunk = char;
        }
      }
      if (chunk) {
        lines.push(chunk);
      }
    };

    for (const word of words) {
      const potentialLine = currentLine ? `${currentLine} ${word}` : word;
      if (measureMixedTextWidth(potentialLine, size) <= maxWidth) {
        currentLine = potentialLine;
      } else {
        flushLine();
        if (measureMixedTextWidth(word, size) <= maxWidth) {
          currentLine = word;
        } else {
          splitLongWord(word);
        }
      }
    }

    flushLine();
    return lines;
  };

  const drawText = (
    text: string,
    x: number,
    yPos: number,
    options?: { size?: number; color?: RGB; align?: 'left' | 'right' | 'center'; maxWidth?: number }
  ) => {
    const size = options?.size ?? 10;
    const color = options?.color ?? rgb(0.06, 0.09, 0.17);
    const runs = buildTextRuns(text);
    const totalWidth = runs.reduce((sum, run) => sum + run.font.widthOfTextAtSize(run.text, size), 0);
    let xPos = x;

    if (options?.align === 'right') {
      xPos = x - totalWidth;
    } else if (options?.align === 'center') {
      xPos = x - totalWidth / 2;
    }

    for (const run of runs) {
      page.drawText(run.text, {
        x: xPos,
        y: yPos,
        size,
        font: run.font,
        color,
      });
      xPos += run.font.widthOfTextAtSize(run.text, size);
    }
  };

  const drawWrappedText = (text: string, x: number, yPos: number, maxWidth: number, size: number) => {
    const lines = wrapText(text, maxWidth, size);
    lines.forEach((line, index) => {
      drawText(line, x, yPos - index * lineHeight, { size, color: rgb(0.06, 0.09, 0.17) });
    });
    return lines.length * lineHeight;
  };

  const headerRightX = width - margin;
  drawText(normalizeText('AS Enterprise'), margin, y, { size: 16 });
  drawText(normalizeText('INVOICE'), headerRightX, y, { size: 26, align: 'right' });
  y -= lineHeight * 2.5;

  page.drawLine({ start: { x: margin, y }, end: { x: width - margin, y }, thickness: 1.5, color: rgb(0.22, 0.31, 0.46) });
  y -= lineHeight * 1.5;

  const summaryLeftX = margin;
  const summaryRightX = width - margin;
  drawText(normalizeText('Order Confirmed'), summaryLeftX, y, { size: 12 });
  drawText(normalizeText(order.orderNumber || 'N/A'), summaryRightX, y, { size: 12, align: 'right' });
  y -= lineHeight * 1.5;
  drawText(normalizeText('Status'), summaryLeftX, y, { size: 11 });
  drawText(normalizeText(order.status || 'Pending'), summaryRightX, y, { size: 11, align: 'right' });
  y -= lineHeight * 1.5;
  drawText(normalizeText('Order Date'), summaryLeftX, y, { size: 11 });
  drawText(normalizeText(new Date(order.createdAt).toLocaleString()), summaryRightX, y, { size: 11, align: 'right' });
  y -= lineHeight * 2;

  const leftColumnWidth = 240;
  const rightColumnWidth = width - margin * 2 - leftColumnWidth - 20;
  const customerInfoTop = y;

  drawText(normalizeText('Customer'), summaryLeftX, customerInfoTop, { size: 11 });
  let customerY = customerInfoTop - lineHeight;
  customerY -= drawWrappedText(normalizeText(order.customer?.fullName || ''), summaryLeftX, customerY, leftColumnWidth, 10);
  customerY -= drawWrappedText(normalizeText(order.customer?.phone || ''), summaryLeftX, customerY, leftColumnWidth, 10);
  customerY -= drawWrappedText(normalizeText(order.customer?.address || ''), summaryLeftX, customerY, leftColumnWidth, 10);

  drawText(normalizeText('Payment Method'), summaryLeftX, customerInfoTop - lineHeight * 4.2, { size: 11 });
  drawText(normalizeText(order.paymentMethod || 'Cash on Delivery'), summaryLeftX, customerInfoTop - lineHeight * 5.2, { size: 10 });

  const paymentDetailsY = customerInfoTop;
  drawText(normalizeText('Payment Details'), summaryLeftX + leftColumnWidth + 20, paymentDetailsY, { size: 11 });
  let paymentY = paymentDetailsY - lineHeight;
  if (order.paymentMethod && order.paymentMethod !== 'Cash on Delivery') {
    paymentY -= drawWrappedText(normalizeText(order.paymentDetails?.number || 'N/A'), summaryLeftX + leftColumnWidth + 20, paymentY, rightColumnWidth, 10);
    paymentY -= drawWrappedText(normalizeText(order.paymentDetails?.transactionId || 'N/A'), summaryLeftX + leftColumnWidth + 20, paymentY, rightColumnWidth, 10);
  } else {
    drawText(normalizeText('N/A'), summaryLeftX + leftColumnWidth + 20, paymentY, { size: 10 });
    paymentY -= lineHeight;
  }

  y = Math.min(customerY, paymentY) - lineHeight * 1.5;

  const tableX = margin;
  const qtyX = 280;
  const priceX = 360;
  const totalX = 460;

  drawText(normalizeText('Product'), tableX, y, { size: 10 });
  drawText(normalizeText('Qty'), qtyX, y, { size: 10, align: 'right' });
  drawText(normalizeText('Price'), priceX, y, { size: 10, align: 'right' });
  drawText(normalizeText('Total'), totalX, y, { size: 10, align: 'right' });
  y -= lineHeight;
  page.drawLine({ start: { x: margin, y }, end: { x: width - margin, y }, thickness: 1, color: rgb(0.78, 0.83, 0.88) });
  y -= lineHeight * 0.4;

  const items = Array.isArray(order.items) ? (order.items as PdfOrderItem[]) : [];
  for (const item of items) {
    const itemName = normalizeText(item.name || '');
    const productCellWidth = qtyX - tableX - 10;
    const itemLines = wrapText(itemName, productCellWidth, 10);
    itemLines.forEach((line, index) => {
      const currentY = y - index * lineHeight;
      drawText(line, tableX, currentY, { size: 10 });
      if (index === 0) {
        drawText(normalizeText(String(item.quantity ?? 0)), qtyX, currentY, { size: 10, align: 'right' });
        drawText(normalizeText(formatCurrency(Number(item.salePrice ?? 0))), priceX, currentY, { size: 10, align: 'right' });
        drawText(normalizeText(formatCurrency((Number(item.salePrice ?? 0) || 0) * (Number(item.quantity ?? 0) || 0))), totalX, currentY, { size: 10, align: 'right' });
      }
    });
    y -= itemLines.length * lineHeight;
    y -= lineHeight * 0.2;
  }

  y -= lineHeight * 0.5;
  page.drawLine({ start: { x: margin, y }, end: { x: width - margin, y }, thickness: 1, color: rgb(0.78, 0.83, 0.88) });
  y -= lineHeight * 1.2;

  drawText(normalizeText('Subtotal'), priceX, y, { size: 11 });
  drawText(normalizeText(formatCurrency(Number(order.totals?.subtotal ?? 0))), totalX, y, { size: 11 });
  y -= lineHeight;
  drawText(normalizeText('Shipping'), priceX, y, { size: 11 });
  drawText(normalizeText(formatCurrency(Number(order.totals?.shipping ?? 0))), totalX, y, { size: 11 });
  y -= lineHeight;
  drawText(normalizeText(order.paymentMethod === 'bKash' ? 'bKash Charge' : order.paymentMethod === 'Nagad' ? 'Nagad Charge' : 'Payment Charge'), priceX, y, { size: 11 });
  drawText(normalizeText(formatCurrency(Number(order.totals?.paymentCharge ?? 0))), totalX, y, { size: 11 });
  y -= lineHeight;
  page.drawLine({ start: { x: priceX, y }, end: { x: width - margin, y }, thickness: 1.2, color: rgb(0.22, 0.31, 0.46) });
  y -= lineHeight * 0.8;
  drawText(normalizeText('Total'), priceX, y, { size: 14 });
  drawText(normalizeText(formatCurrency(Number(order.totals?.total ?? 0))), totalX, y, { size: 14 });
  y -= lineHeight * 2;

  drawText(normalizeText('Thank you for your order from AS Enterprise.'), margin, y, { size: 10 });

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
};

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const orderId = request.nextUrl.searchParams.get('orderId');
    if (!orderId) {
      return NextResponse.json({ error: 'Order id is required' }, { status: 400 });
    }

    const order = await Order.findById(orderId).lean();
    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const pdfBuffer = await buildInvoicePdf(order);

    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="invoice-${order.orderNumber || order._id}.pdf"`,
      },
    });
  } catch (error: unknown) {
    console.error('Error generating invoice PDF:', error);
    const errorMessage = error instanceof Error ? error.message : 'Failed to generate invoice';
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}
