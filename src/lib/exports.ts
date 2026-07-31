interface PdfOptions {
  title: string;
  subtitle?: string;
  head: string[];
  body: (string | number)[][];
  footerLabel?: string;
  fileName: string;
}

const GREEN: [number, number, number] = [11, 93, 59];
const GOLD: [number, number, number] = [201, 162, 39];

/**
 * Remplace les espaces insécables (U+202F fine, U+00A0) par une espace normale :
 * les polices standard de jsPDF ne les rendent pas et cassent l'affichage des montants.
 */
function pdfSafe(value: string | number): string {
  return String(value).replace(/[\u202F\u00A0]/g, ' ');
}

/** Génère et télécharge un PDF stylé (couleurs Sadaqa Jariya). Les libs sont chargées à la demande. */
export async function exportPDF({ title, subtitle, head, body, footerLabel, fileName }: PdfOptions) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();

  // Bandeau vert
  doc.setFillColor(...GREEN);
  doc.rect(0, 0, pageWidth, 26, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(0, 26, pageWidth, 1.4, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('Sadaqa Jariya', 14, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(title, 14, 20);

  doc.setTextColor(90, 90, 90);
  doc.setFontSize(9);
  let y = 34;
  if (subtitle) {
    doc.text(subtitle, 14, y);
    y += 5;
  }
  doc.text(`Exporté le ${new Date().toLocaleDateString('fr-FR')}`, 14, y);

  autoTable(doc, {
    startY: y + 4,
    head: [head.map(pdfSafe)],
    body: body.map((row) => row.map(pdfSafe)),
    theme: 'grid',
    headStyles: { fillColor: GREEN, textColor: 255, fontSize: 10, halign: 'left' },
    bodyStyles: { fontSize: 9.5, textColor: [40, 40, 40] },
    alternateRowStyles: { fillColor: [244, 248, 245] },
    margin: { left: 14, right: 14 },
  });

  if (footerLabel) {
    const finalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY || y;
    const label = pdfSafe(footerLabel);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    const width = doc.getTextWidth(label) + 10;
    doc.setFillColor(...GREEN);
    doc.roundedRect(14, finalY + 8, width, 11, 2, 2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.text(label, 18, finalY + 15);
  }

  doc.save(fileName);
}
