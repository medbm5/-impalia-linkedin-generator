export interface PdfExportData {
  description: string;
  brief: string;
  toneLabel: string;
  lengthLabel: string;
  lengthHint: string;
  languageLabel: string;
  linkedin_post: string;
  intention_note: string;
  cached: boolean;
}

export async function exportToPdf(data: PdfExportData): Promise<void> {
  const { default: jsPDF } = await import("jspdf");
  console.log("************************************")
  console.log(data)
  console.log("************************************")


  const PW = 210;
  const PH = 297;
  const ML = 20;
  const MR = 20;
  const CW = PW - ML - MR;
  const FOOTER_Y = PH - 13;
  const BOTTOM = FOOTER_Y - 5;

  const doc = new jsPDF({ unit: "mm", format: "a4" });
  let y = 0;

  // Strip characters outside Latin-1 (emoji, arrows …) that jsPDF Helvetica
  // cannot render — they produce garbled per-byte letter-spacing.
  function sanitize(text: string): string {
    return Array.from(text)
      .filter((ch) => {
        const n = ch.charCodeAt(0);
        return n === 0x0a || (n >= 0x20 && n <= 0xff);
      })
      .join("")
      .replace(/ {2,}/g, " ");
  }

  function lh(pt: number): number {
    return pt * 0.3528 * 1.45;
  }

  function guard(needed: number): void {
    if (y + needed > BOTTOM) {
      doc.addPage();
      y = 22;
    }
  }

  // Renders body text with **bold** markdown support.
  //
  // Strategy:
  //   1. Split paragraph by **...** pattern into typed tokens {text, bold}.
  //   2. Each token is further split on spaces so we work word-by-word.
  //   3. Wrap by measuring every word with its actual font (bold or normal)
  //      so line breaks are exact and bold words never overflow.
  //   4. Render each line segment-by-segment, advancing x with getTextWidth.
  function renderBody(
    text: string,
    pt: number,
    rgb: [number, number, number],
    indent = 0,
  ): void {
    const step = lh(pt);
    // Reset to a known font state before any measurement or rendering.
    // Without this, font/size left by section() or fieldLabel() bleeds into
    // getTextWidth() calls, producing wrong line-break positions or no output.
    doc.setFont("helvetica", "normal");
    doc.setFontSize(pt);
    doc.setTextColor(...rgb);
    const maxW = CW - indent;

    type Seg = { text: string; bold: boolean };

    function measure(t: string, bold: boolean): number {
      doc.setFont("helvetica", bold ? "bold" : "normal");
      doc.setFontSize(pt);
      return doc.getTextWidth(t);
    }

    for (const para of text.split("\n")) {
      if (para.length === 0) {
        y += step * 0.6;
        continue;
      }

      // Parse paragraph into word-level tokens with bold flag
      const tokens: Seg[] = [];
      for (const chunk of para.split(/(\*\*[^*]+\*\*)/g)) {
        if (!chunk) continue;
        const isBold = chunk.startsWith("**") && chunk.endsWith("**");
        const raw = isBold ? chunk.slice(2, -2) : chunk;
        for (const word of raw.split(/( +)/)) {
          if (word) tokens.push({ text: word, bold: isBold });
        }
      }

      // Word-wrap: measure each token with its own font
      const lines: Seg[][] = [];
      let cur: Seg[] = [];
      let curW = 0;

      const append = (t: string, bold: boolean) => {
        const last = cur[cur.length - 1];
        if (last && last.bold === bold) { last.text += t; }
        else { cur.push({ text: t, bold }); }
      };

      const flush = () => {
        while (cur.length > 0 && cur[cur.length - 1].text.trim() === "") cur.pop();
        if (cur.length > 0) lines.push(cur);
        cur = []; curW = 0;
      };

      for (const tok of tokens) {
        const tw = measure(tok.text, tok.bold);
        if (/^ +$/.test(tok.text)) {
          // Space token: always add (trimmed from line-end by flush)
          append(tok.text, tok.bold);
          curW += tw;
        } else if (curW + tw > maxW && curW > 0) {
          // Word doesn't fit — break line
          flush();
          append(tok.text, tok.bold);
          curW = tw;
        } else {
          append(tok.text, tok.bold);
          curW += tw;
        }
      }
      flush();

      // Render each wrapped line
      for (const line of lines) {
        guard(step + 1);
        let x = ML + indent;
        for (const seg of line) {
          doc.setFont("helvetica", seg.bold ? "bold" : "normal");
          doc.setFontSize(pt);
          doc.text(seg.text, x, y);
          x += doc.getTextWidth(seg.text);
        }
        y += step;
      }
    }
  }

  function section(label: string, squareRgb: [number, number, number]): void {
    guard(22);
    doc.setFillColor(...squareRgb);
    doc.rect(ML, y - 2.6, 2.8, 2.8, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    doc.text(label, ML + 4.5, y);
    y += 2;
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.line(ML, y, PW - MR, y);
    y += 6;
    doc.setFont("helvetica", "normal");
  }

  function fieldLabel(label: string): void {
    guard(14);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(label, ML, y);
    y += 5;
    doc.setFont("helvetica", "normal");
  }

  // ── Header ──────────────────────────────────────────────────────────────
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, PW, 46, "F");
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, 5, 46, "F");
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 44, PW, 2, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text("LinkedIn Post Generator", ML + 5, 20);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  const dateStr = new Date().toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  doc.text(dateStr, ML + 5, 31);

  const charCount = data.linkedin_post.length;
  const countRgb: [number, number, number] =
    charCount >= 1300 ? [252, 165, 165]
    : charCount >= 1100 ? [253, 230, 138]
    : [134, 239, 172];
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(...countRgb);
  doc.text(`${charCount}`, PW - MR, 22, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text("caracteres", PW - MR, 30, { align: "right" });

  if (data.cached) {
    doc.setFontSize(7);
    doc.setTextColor(253, 230, 138);
    doc.text("DEPUIS LE CACHE", PW - MR, 39, { align: "right" });
  }

  y = 58;

  // ── Parameters ──────────────────────────────────────────────────────────
  section("PARAMETRES DE GENERATION", [37, 99, 235]);

  const col = CW / 3;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(148, 163, 184);
  (["TON", "LONGUEUR", "LANGUE"] as const).forEach((lbl, i) => {
    doc.text(lbl, ML + col * i, y);
  });
  y += lh(6.5) + 1;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(data.toneLabel,     ML,           y);
  doc.text(data.lengthLabel,   ML + col,     y);
  doc.text(data.languageLabel, ML + col * 2, y);
  y += lh(10.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(data.lengthHint, ML + col, y);
  y += 10;

  fieldLabel("DESCRIPTION DE L'ENTREPRISE");
  renderBody(sanitize(data.description), 9, [51, 65, 85]);
  y += 7;

  fieldLabel("BRIEF DU POST");
  renderBody(sanitize(data.brief), 9, [51, 65, 85]);
  y += 13;

  // ── LinkedIn post ────────────────────────────────────────────────────────
  section("POST LINKEDIN", [37, 99, 235]);
  renderBody(sanitize(data.linkedin_post), 10.5, [15, 23, 42]);
  y += 13;

  // ── Editorial note ───────────────────────────────────────────────────────
  section("NOTE D'INTENTION EDITORIALE", [99, 102, 241]);
  renderBody(sanitize(data.intention_note), 9, [71, 85, 105]);

  // ── Footer on every page ─────────────────────────────────────────────────
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const totalPages = (doc as any).getNumberOfPages() as number;
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.25);
    doc.line(ML, FOOTER_Y - 1, PW - MR, FOOTER_Y - 1);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `LinkedIn Post Generator   |   Page ${p} sur ${totalPages}`,
      PW / 2,
      FOOTER_Y + 5,
      { align: "center" },
    );
  }

  doc.save(`linkedin-post-${new Date().toISOString().slice(0, 10)}.pdf`);
}
