import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { MANUAL_CHAPTERS, MANUAL_FAQS, MANUAL_META } from './manualData';
import { AROMA_FLOWER_LOGO_URL } from '../common/AromaFlowersLogo';

interface LoadedLogoAsset {
  dataUrl: string;
  width: number;
  height: number;
}

const COLORS = {
  wine: [92, 17, 37] as [number, number, number],
  wineDark: [63, 9, 24] as [number, number, number],
  wineSoft: [251, 242, 244] as [number, number, number],
  gold: [195, 162, 93] as [number, number, number],
  goldSoft: [252, 250, 244] as [number, number, number],
  olive: [83, 91, 40] as [number, number, number],
  ivory: [250, 248, 245] as [number, number, number],
  ink: [28, 25, 23] as [number, number, number],
  body: [60, 56, 52] as [number, number, number],
  muted: [120, 113, 108] as [number, number, number],
  hairline: [226, 221, 214] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
};

function loadImageAsDataUrl(url: string): Promise<LoadedLogoAsset> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 582;
        canvas.height = img.naturalHeight || 500;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0);
        const dataUrl = canvas.toDataURL('image/png');
        resolve({
          dataUrl,
          width: canvas.width,
          height: canvas.height,
        });
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
    img.src = url;
  });
}

async function resolveBrandLogo(): Promise<LoadedLogoAsset | null> {
  const candidates = ['/aromaflowerlogo.png', AROMA_FLOWER_LOGO_URL, '/aromaflowericono.png'];
  for (const src of candidates) {
    try {
      const asset = await loadImageAsDataUrl(src);
      if (asset?.dataUrl) return asset;
    } catch {
      // Try next candidate
    }
  }
  return null;
}

export async function generateUserManualPdf(): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 215.9 mm
  const pageHeight = doc.internal.pageSize.getHeight(); // 279.4 mm
  const marginX = 18;
  const contentWidth = pageWidth - marginX * 2;
  const topStart = 26;
  const bottomLimit = pageHeight - 20;

  const logo = await resolveBrandLogo();

  // =========================================================================
  // PAGE 1: INSTITUTIONAL COVER PAGE
  // =========================================================================
  doc.setFillColor(...COLORS.ivory);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  // Top architectural wine header band
  doc.setFillColor(...COLORS.wine);
  doc.rect(0, 0, pageWidth, 42, 'F');
  doc.setFillColor(...COLORS.gold);
  doc.rect(0, 42, pageWidth, 1.5, 'F');

  doc.setTextColor(...COLORS.gold);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('SISTEMA INTEGRAL DE GESTIÓN FLORÍCOLA', pageWidth / 2, 18, { align: 'center' });

  doc.setTextColor(...COLORS.white);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.text(
    `${MANUAL_META.edition.toUpperCase()}  ·  ${MANUAL_META.version.toUpperCase()}  ·  DOCUMENTACIÓN OFICIAL`,
    pageWidth / 2,
    28,
    { align: 'center' }
  );

  // Logo frame centered with ample whitespace
  let coverY = 62;
  if (logo) {
    const maxW = 68;
    const maxH = 58;
    const ratio = logo.width / logo.height;
    let drawW = maxW;
    let drawH = drawW / ratio;
    if (drawH > maxH) {
      drawH = maxH;
      drawW = drawH * ratio;
    }
    doc.addImage(logo.dataUrl, 'PNG', (pageWidth - drawW) / 2, coverY, drawW, drawH);
    coverY += drawH + 16;
  } else {
    coverY += 20;
  }

  // Ornamental gold hairline above title
  doc.setDrawColor(...COLORS.gold);
  doc.setLineWidth(0.6);
  doc.line(pageWidth / 2 - 28, coverY, pageWidth / 2 + 28, coverY);
  coverY += 12;

  // Main Cover Title
  doc.setTextColor(...COLORS.wine);
  doc.setFont('times', 'bold');
  doc.setFontSize(28);
  doc.text('Manual del Usuario', pageWidth / 2, coverY, { align: 'center' });
  coverY += 11;

  doc.setTextColor(...COLORS.ink);
  doc.setFont('times', 'normal');
  doc.setFontSize(18);
  doc.text('y Guía Técnica Operativa', pageWidth / 2, coverY, { align: 'center' });
  coverY += 12;

  doc.setTextColor(...COLORS.olive);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`${MANUAL_META.brand.toUpperCase()} — ${MANUAL_META.tagline.toUpperCase()}`, pageWidth / 2, coverY, {
    align: 'center',
  });
  coverY += 8;

  doc.setTextColor(...COLORS.muted);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const coverIntro = doc.splitTextToSize(
    'Guía oficial de operación, administración, punto de venta, control agronómico, gestión financiera y especificaciones técnicas para todo el personal operativo y directivo.',
    contentWidth - 20
  );
  doc.text(coverIntro, pageWidth / 2, coverY, { align: 'center', lineHeightFactor: 1.5 });

  // Executive specification strip near bottom of cover
  const stripY = pageHeight - 74;
  doc.setFillColor(...COLORS.white);
  doc.setDrawColor(...COLORS.hairline);
  doc.setLineWidth(0.4);
  doc.roundedRect(marginX, stripY, contentWidth, 30, 3, 3, 'FD');

  const coverMetrics = [
    { value: `${MANUAL_META.modulesCount}`, label: 'Módulos Activos' },
    { value: `${MANUAL_META.rolesCount}`, label: 'Roles Operativos' },
    { value: `${MANUAL_META.varietiesCount}`, label: 'Variedades de Flor' },
    { value: `${MANUAL_META.cloudTablesCount}`, label: 'Tablas en Nube' },
  ];
  const colW = contentWidth / coverMetrics.length;
  coverMetrics.forEach((m, idx) => {
    const cx = marginX + colW * idx + colW / 2;
    if (idx > 0) {
      doc.setDrawColor(...COLORS.hairline);
      doc.line(marginX + colW * idx, stripY + 6, marginX + colW * idx, stripY + 24);
    }
    doc.setTextColor(...COLORS.wine);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text(m.value, cx, stripY + 14, { align: 'center' });

    doc.setTextColor(...COLORS.muted);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(m.label, cx, stripY + 22, { align: 'center' });
  });

  // Footer details on cover
  doc.setFillColor(...COLORS.wineDark);
  doc.rect(0, pageHeight - 24, pageWidth, 24, 'F');
  doc.setTextColor(...COLORS.gold);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(MANUAL_META.scope.toUpperCase(), marginX, pageHeight - 13);

  const generatedDate = new Date().toLocaleDateString('es-MX', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  doc.setTextColor(...COLORS.white);
  doc.setFont('helvetica', 'normal');
  doc.text(`Emitido el ${generatedDate}`, pageWidth - marginX, pageHeight - 13, { align: 'right' });

  // =========================================================================
  // HELPER FOR PAGINATION
  // =========================================================================
  let cursorY = topStart;

  const ensureSpace = (neededMm: number) => {
    if (cursorY + neededMm > bottomLimit) {
      doc.addPage();
      cursorY = topStart;
    }
  };

  // =========================================================================
  // PAGE 2: TABLE OF CONTENTS
  // =========================================================================
  doc.addPage();
  cursorY = topStart;

  doc.setTextColor(...COLORS.olive);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('ESTRUCTURA DEL DOCUMENTO', marginX, cursorY);
  cursorY += 7;

  doc.setTextColor(...COLORS.wine);
  doc.setFont('times', 'bold');
  doc.setFontSize(20);
  doc.text('Índice General', marginX, cursorY);
  cursorY += 4;

  doc.setDrawColor(...COLORS.gold);
  doc.setLineWidth(0.5);
  doc.line(marginX, cursorY, marginX + 38, cursorY);
  cursorY += 10;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: marginX, right: marginX },
    head: [['Cap.', 'Título del Capítulo', 'Contenido principal']],
    body: MANUAL_CHAPTERS.map((ch) => [ch.number, ch.title, ch.subtitle]),
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 9,
      cellPadding: 3.5,
      textColor: COLORS.body,
      lineColor: COLORS.hairline,
      lineWidth: 0.25,
    },
    headStyles: {
      fillColor: COLORS.wine,
      textColor: COLORS.white,
      fontStyle: 'bold',
      fontSize: 9,
    },
    columnStyles: {
      0: { cellWidth: 14, halign: 'center', fontStyle: 'bold', textColor: COLORS.wine },
      1: { cellWidth: 66, fontStyle: 'bold', textColor: COLORS.ink },
      2: { cellWidth: 'auto' },
    },
    alternateRowStyles: {
      fillColor: COLORS.ivory,
    },
  });

  // =========================================================================
  // CHAPTERS 01 TO 10
  // =========================================================================
  for (const chapter of MANUAL_CHAPTERS) {
    doc.addPage();
    cursorY = topStart;

    // Chapter Header Banner
    doc.setFillColor(...COLORS.ivory);
    doc.setDrawColor(...COLORS.hairline);
    doc.setLineWidth(0.3);
    doc.roundedRect(marginX, cursorY, contentWidth, 28, 2.5, 2.5, 'FD');

    doc.setTextColor(...COLORS.olive);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(`CAPÍTULO ${chapter.number}`, marginX + 6, cursorY + 7.5);

    doc.setTextColor(...COLORS.wine);
    doc.setFont('times', 'bold');
    doc.setFontSize(16.5);
    doc.text(chapter.title, marginX + 6, cursorY + 15.5);

    doc.setTextColor(...COLORS.muted);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(chapter.subtitle, marginX + 6, cursorY + 22.5);

    cursorY += 35;

    // Chapter intro summary
    doc.setTextColor(...COLORS.body);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9.5);
    const summaryLines = doc.splitTextToSize(chapter.summary, contentWidth);
    doc.text(summaryLines, marginX, cursorY, { lineHeightFactor: 1.45 });
    cursorY += summaryLines.length * 4.8 + 5;

    // Subsections
    for (const sub of chapter.subsections) {
      ensureSpace(22);

      doc.setTextColor(...COLORS.ink);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.text(sub.title, marginX, cursorY);
      cursorY += 2.5;

      doc.setDrawColor(...COLORS.gold);
      doc.setLineWidth(0.35);
      doc.line(marginX, cursorY, marginX + 26, cursorY);
      cursorY += 5.5;

      // Paragraphs
      for (const p of sub.paragraphs) {
        doc.setTextColor(...COLORS.body);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.5);
        const lines = doc.splitTextToSize(p, contentWidth);
        ensureSpace(lines.length * 4.7 + 4);
        doc.text(lines, marginX, cursorY, { lineHeightFactor: 1.48 });
        cursorY += lines.length * 4.7 + 3.5;
      }

      // Bullets
      if (sub.bullets && sub.bullets.length > 0) {
        for (const bullet of sub.bullets) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(9.2);
          const bLines = doc.splitTextToSize(bullet, contentWidth - 7);
          ensureSpace(bLines.length * 4.5 + 3);

          doc.setFillColor(...COLORS.wine);
          doc.circle(marginX + 2.2, cursorY - 1.2, 0.9, 'F');
          doc.setTextColor(...COLORS.body);
          doc.text(bLines, marginX + 6.5, cursorY, { lineHeightFactor: 1.45 });
          cursorY += bLines.length * 4.5 + 2.4;
        }
        cursorY += 2;
      }

      // Steps
      if (sub.steps && sub.steps.length > 0) {
        for (const st of sub.steps) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(9);
          const detailLines = doc.splitTextToSize(st.detail, contentWidth - 26);
          const boxH = Math.max(12, detailLines.length * 4.3 + 8);
          ensureSpace(boxH + 3);

          doc.setFillColor(...COLORS.ivory);
          doc.setDrawColor(...COLORS.hairline);
          doc.setLineWidth(0.25);
          doc.roundedRect(marginX, cursorY, contentWidth, boxH, 2, 2, 'FD');

          doc.setTextColor(...COLORS.wine);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8.5);
          doc.text(st.step.toUpperCase(), marginX + 4, cursorY + 5.8);

          doc.setTextColor(...COLORS.ink);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9.5);
          doc.text(st.title, marginX + 22, cursorY + 5.8);

          doc.setTextColor(...COLORS.body);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.8);
          doc.text(detailLines, marginX + 22, cursorY + 10.6, { lineHeightFactor: 1.4 });

          cursorY += boxH + 3;
        }
        cursorY += 2;
      }

      // Table
      if (sub.table) {
        ensureSpace(26);
        if (sub.table.caption) {
          doc.setTextColor(...COLORS.muted);
          doc.setFont('helvetica', 'italic');
          doc.setFontSize(8.5);
          doc.text(sub.table.caption, marginX, cursorY);
          cursorY += 4;
        }
        autoTable(doc, {
          startY: cursorY,
          margin: { left: marginX, right: marginX, top: topStart, bottom: 20 },
          head: [sub.table.headers],
          body: sub.table.rows,
          theme: 'grid',
          styles: {
            font: 'helvetica',
            fontSize: 8.5,
            cellPadding: 3,
            textColor: COLORS.body,
            lineColor: COLORS.hairline,
            lineWidth: 0.25,
            valign: 'top',
          },
          headStyles: {
            fillColor: COLORS.wine,
            textColor: COLORS.white,
            fontStyle: 'bold',
            fontSize: 8.5,
          },
          columnStyles: {
            0: { fontStyle: 'bold', textColor: COLORS.ink, cellWidth: sub.table.headers.length === 2 ? 52 : 44 },
          },
          alternateRowStyles: {
            fillColor: COLORS.ivory,
          },
        });
        const finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY;
        cursorY = (finalY ? finalY : cursorY + 20) + 7;
      }

      // Callout note
      if (sub.note) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.8);
        const noteLines = doc.splitTextToSize(sub.note.body, contentWidth - 10);
        const noteH = noteLines.length * 4.3 + 11;
        ensureSpace(noteH + 4);

        doc.setFillColor(...COLORS.goldSoft);
        doc.setDrawColor(...COLORS.gold);
        doc.setLineWidth(0.35);
        doc.roundedRect(marginX, cursorY, contentWidth, noteH, 2, 2, 'FD');

        doc.setTextColor(...COLORS.wine);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.text(sub.note.title, marginX + 5, cursorY + 6);

        doc.setTextColor(...COLORS.body);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.8);
        doc.text(noteLines, marginX + 5, cursorY + 11, { lineHeightFactor: 1.4 });
        cursorY += noteH + 6;
      }
    }

    // Special chapter 10: FAQ Table
    if (chapter.id === 'faq-soporte') {
      autoTable(doc, {
        startY: cursorY,
        margin: { left: marginX, right: marginX, top: topStart, bottom: 20 },
        head: [['Categoría', 'Pregunta Frecuente', 'Solución / Respuesta']],
        body: MANUAL_FAQS.map((f) => [f.category, f.question, f.answer]),
        theme: 'grid',
        styles: {
          font: 'helvetica',
          fontSize: 8.6,
          cellPadding: 3.4,
          textColor: COLORS.body,
          lineColor: COLORS.hairline,
          lineWidth: 0.25,
          valign: 'top',
        },
        headStyles: {
          fillColor: COLORS.wine,
          textColor: COLORS.white,
          fontStyle: 'bold',
        },
        columnStyles: {
          0: { cellWidth: 28, fontStyle: 'bold', textColor: COLORS.olive },
          1: { cellWidth: 58, fontStyle: 'bold', textColor: COLORS.ink },
          2: { cellWidth: 'auto' },
        },
        alternateRowStyles: {
          fillColor: COLORS.ivory,
        },
      });
    }
  }

  // =========================================================================
  // RUNNING HEADERS & FOOTERS ON ALL CONTENT PAGES (PAGE 2..N)
  // =========================================================================
  const totalPages = doc.getNumberOfPages();
  for (let p = 2; p <= totalPages; p++) {
    doc.setPage(p);

    // Header
    if (logo) {
      const h = 8.5;
      const w = h * (logo.width / logo.height);
      doc.addImage(logo.dataUrl, 'PNG', marginX, 7.5, w, h);
    }

    doc.setTextColor(...COLORS.wine);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text(`${MANUAL_META.brand.toUpperCase()}  ·  MANUAL DEL USUARIO`, logo ? marginX + 13 : marginX, 13);

    doc.setTextColor(...COLORS.muted);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`${MANUAL_META.edition} · ${MANUAL_META.version}`, pageWidth - marginX, 13, { align: 'right' });

    doc.setDrawColor(...COLORS.hairline);
    doc.setLineWidth(0.3);
    doc.line(marginX, 18, pageWidth - marginX, 18);

    // Footer
    doc.setDrawColor(...COLORS.hairline);
    doc.line(marginX, pageHeight - 15, pageWidth - marginX, pageHeight - 15);

    doc.setTextColor(...COLORS.muted);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`${MANUAL_META.brand} — ${MANUAL_META.tagline} · ${MANUAL_META.scope}`, marginX, pageHeight - 10);

    doc.setTextColor(...COLORS.wine);
    doc.setFont('helvetica', 'bold');
    doc.text(`Página ${p} de ${totalPages}`, pageWidth - marginX, pageHeight - 10, { align: 'right' });
  }

  doc.save('Manual_de_Usuario_Aroma_Flower_2026.pdf');
}
