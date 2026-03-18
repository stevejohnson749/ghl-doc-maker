/**
 * Document Generation Service
 * Creates professional DOCX and PDF documents from structured AI output.
 */
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel,
  Table, TableRow, TableCell, WidthType, AlignmentType,
  BorderStyle, PageBreak, ShadingType, Header, Footer,
  PageNumber, NumberFormat, Tab, TabStopPosition, TabStopType,
} = require('docx');
const puppeteer = require('puppeteer');
const logger = require('../utils/logger');
const { getFormattedDate } = require('../utils/helpers');

const GENERATED_DIR = path.join(__dirname, '../../generated');

class DocumentService {
  /**
   * Generate both DOCX and PDF from structured document data
   * @param {string} docId — unique document identifier
   * @param {Object} data — structured document content from AI
   * @returns {Promise<{docxPath: string, pdfPath: string}>}
   */
  async generate(docId, data) {
    const docxPath = path.join(GENERATED_DIR, `${docId}.docx`);
    const pdfPath = path.join(GENERATED_DIR, `${docId}.pdf`);

    // Generate DOCX
    logger.info('Generating DOCX...');
    await this._generateDocx(data, docxPath);

    // Generate PDF
    logger.info('Generating PDF...');
    await this._generatePdf(data, pdfPath);

    return { docxPath, pdfPath };
  }

  /**
   * Generate DOCX using the docx library
   */
  async _generateDocx(data, outputPath) {
    const {
      coverPage,
      // Standardized sections (optional)
      executiveSummary,
      clientRequirements,
      solutionDetails,
      scopeOfWork,
      deliverables,
      assumptions,
      nextSteps,
      // Legacy sections
      clientOverview,
      requirementsUnderstanding,
      proposedSolution,
      workflow,
      timeline,
      techStack,
      communicationPlan,
      pricingEstimate,
      conclusion,
    } = data;

    const hasStandardSections = [
      executiveSummary,
      clientRequirements,
      solutionDetails,
      scopeOfWork,
      deliverables,
      assumptions,
      nextSteps,
    ].some(v => typeof v === 'string' && v.trim().length > 0);

    const isMeaningfulTimeline = (items) => {
      if (!Array.isArray(items) || items.length === 0) return false;
      return items.some(i =>
        (i && typeof i.phase === 'string' && i.phase.trim() && i.phase.trim().toLowerCase() !== 'phase 1') ||
        (i && typeof i.duration === 'string' && i.duration.trim() && i.duration.trim().toLowerCase() !== 'tbd') ||
        (i && typeof i.deliverables === 'string' && i.deliverables.trim() && i.deliverables.trim().toLowerCase() !== 'tbd')
      );
    };

    const isMeaningfulPricing = (text) => {
      if (!text || typeof text !== 'string') return false;
      const t = text.trim().toLowerCase();
      if (!t) return false;
      // Treat placeholders as "no pricing available"
      if (t.includes('available upon request')) return false;
      if (t.includes('to be provided')) return false;
      return true;
    };

    const doc = new Document({
      styles: {
        default: {
          document: {
            run: { font: 'Calibri', size: 24 },
          },
          heading1: {
            run: { font: 'Calibri', size: 36, bold: true, color: '1B3A5C' },
            paragraph: { spacing: { before: 360, after: 200 } },
          },
          heading2: {
            run: { font: 'Calibri', size: 30, bold: true, color: '2C5F8A' },
            paragraph: { spacing: { before: 280, after: 160 } },
          },
        },
      },
      sections: [
        // ── Cover Page ────────────────────────────────────
        {
          properties: {
            page: {
              margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
            },
          },
          children: [
            new Paragraph({ spacing: { before: 3000 } }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: coverPage?.title || 'Pre-Sales Proposal',
                  bold: true,
                  size: 56,
                  color: '1B3A5C',
                  font: 'Calibri',
                }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 200, after: 400 },
              children: [
                new TextRun({
                  text: coverPage?.subtitle || '',
                  size: 28,
                  color: '555555',
                  font: 'Calibri',
                  italics: true,
                }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({
                  text: '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
                  color: '2C5F8A',
                  size: 24,
                }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 600 },
              children: [
                new TextRun({ text: 'Prepared for: ', size: 24, color: '666666' }),
                new TextRun({ text: coverPage?.clientName || '', size: 28, bold: true, color: '1B3A5C' }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 200 },
              children: [
                new TextRun({ text: 'Date: ', size: 24, color: '666666' }),
                new TextRun({ text: coverPage?.date || getFormattedDate(), size: 24 }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 200 },
              children: [
                new TextRun({ text: 'Prepared by: ', size: 24, color: '666666' }),
                new TextRun({ text: coverPage?.preparedBy || 'Our Team', size: 24 }),
              ],
            }),
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 1200 },
              children: [
                new TextRun({ text: 'CONFIDENTIAL', size: 20, bold: true, color: 'CC3333' }),
              ],
            }),
          ],
        },

        // ── Main Content ──────────────────────────────────
        {
          properties: {
            page: {
              margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
            },
          },
          headers: {
            default: new Header({
              children: [
                new Paragraph({
                  alignment: AlignmentType.RIGHT,
                  children: [
                    new TextRun({ text: coverPage?.title || 'Proposal', size: 18, color: '999999', italics: true }),
                  ],
                }),
              ],
            }),
          },
          footers: {
            default: new Footer({
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  children: [
                    new TextRun({ text: 'Page ', size: 18, color: '999999' }),
                    new TextRun({ children: [PageNumber.CURRENT], size: 18, color: '999999' }),
                    new TextRun({ text: ' of ', size: 18, color: '999999' }),
                    new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 18, color: '999999' }),
                  ],
                }),
              ],
            }),
          },
          children: [
            // Table of Contents heading
            ...this._createSection(
              'Table of Contents',
              hasStandardSections
                ? [
                  '1. Executive Summary',
                  '2. Client Requirements',
                  '3. Solution / Details',
                  scopeOfWork?.trim() ? '4. Scope of Work' : null,
                  deliverables?.trim() ? '5. Deliverables' : null,
                  isMeaningfulTimeline(timeline) ? '6. Timeline' : null,
                  isMeaningfulPricing(pricingEstimate) ? '7. Pricing' : null,
                  assumptions?.trim() ? '8. Assumptions' : null,
                  '9. Conclusion / Next Steps',
                ].filter(Boolean).join('\n')
                : '1. Client Overview\n2. Understanding of Requirements\n3. Proposed Solution\n4. Workflow / Process\n5. Timeline & Milestones\n6. Tech Stack\n7. Communication Plan\n8. Pricing Estimate\n9. Conclusion'
            ),

            new Paragraph({ children: [new PageBreak()] }),

            ...(hasStandardSections ? [
              // Standard Structure
              ...this._createSection('1. Executive Summary', executiveSummary),
              ...this._createSection('2. Client Requirements', clientRequirements),
              ...this._createSection('3. Solution / Details', solutionDetails),

              ...(scopeOfWork && scopeOfWork.trim() ? this._createSection('4. Scope of Work', scopeOfWork) : []),
              ...(deliverables && deliverables.trim() ? this._createSection('5. Deliverables', deliverables) : []),

              ...(isMeaningfulTimeline(timeline) ? [
                this._createHeading('6. Timeline'),
                ...this._createTimelineTable(timeline),
              ] : []),

              ...(isMeaningfulPricing(pricingEstimate) ? this._createSection('7. Pricing', pricingEstimate) : []),

              ...(assumptions && assumptions.trim() ? this._createSection('8. Assumptions', assumptions) : []),

              new Paragraph({ children: [new PageBreak()] }),
              ...this._createSection('9. Conclusion / Next Steps', [conclusion, nextSteps].filter(Boolean).join('\n\n')),
            ] : [
              // Legacy Structure
              ...this._createSection('1. Client Overview', clientOverview),
              ...this._createSection('2. Understanding of Requirements', requirementsUnderstanding),
              ...this._createSection('3. Proposed Solution', proposedSolution),
              ...this._createSection('4. Workflow / Process', workflow),
              this._createHeading('5. Timeline & Milestones'),
              ...this._createTimelineTable(timeline),
              this._createHeading('6. Tech Stack'),
              ...this._createTechStackTable(techStack),
              ...this._createSection('7. Communication Plan', communicationPlan),
              ...this._createSection('8. Pricing Estimate', pricingEstimate),
              new Paragraph({ children: [new PageBreak()] }),
              ...this._createSection('9. Conclusion', conclusion),
            ]),
          ],
        },
      ],
    });

    const buffer = await Packer.toBuffer(doc);
    fs.writeFileSync(outputPath, buffer);
    logger.info(`DOCX saved: ${outputPath}`);
  }

  /**
   * Create a section with heading + content paragraphs
   */
  _createSection(title, content) {
    const children = [this._createHeading(title)];

    if (!content) return children;

    const paragraphs = content.split('\n').filter(p => p.trim());
    for (const para of paragraphs) {
      children.push(
        new Paragraph({
          spacing: { after: 120 },
          children: [
            new TextRun({ text: para.trim(), size: 24, font: 'Calibri' }),
          ],
        })
      );
    }

    return children;
  }

  /**
   * Create a heading paragraph
   */
  _createHeading(text) {
    return new Paragraph({
      heading: HeadingLevel.HEADING_1,
      children: [
        new TextRun({ text, bold: true, size: 36, color: '1B3A5C', font: 'Calibri' }),
      ],
    });
  }

  /**
   * Create Timeline table
   */
  _createTimelineTable(timeline) {
    if (!Array.isArray(timeline) || timeline.length === 0) {
      return [new Paragraph({ children: [new TextRun({ text: 'Timeline to be determined.', size: 24 })] })];
    }

    const headerRow = new TableRow({
      tableHeader: true,
      children: ['Phase', 'Duration', 'Deliverables'].map(text =>
        new TableCell({
          shading: { fill: '1B3A5C', type: ShadingType.SOLID, color: '1B3A5C' },
          width: { size: 33, type: WidthType.PERCENTAGE },
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text, bold: true, color: 'FFFFFF', size: 22, font: 'Calibri' })],
          })],
        })
      ),
    });

    const dataRows = timeline.map((item, i) =>
      new TableRow({
        children: [item.phase, item.duration, item.deliverables].map(text =>
          new TableCell({
            shading: i % 2 === 0 ? { fill: 'F5F7FA', type: ShadingType.SOLID, color: 'F5F7FA' } : undefined,
            width: { size: 33, type: WidthType.PERCENTAGE },
            children: [new Paragraph({
              children: [new TextRun({ text: text || '', size: 22, font: 'Calibri' })],
            })],
          })
        ),
      })
    );

    return [
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [headerRow, ...dataRows],
      }),
      new Paragraph({ spacing: { after: 200 } }),
    ];
  }

  /**
   * Create Tech Stack table
   */
  _createTechStackTable(techStack) {
    if (!Array.isArray(techStack) || techStack.length === 0) {
      return [new Paragraph({ children: [new TextRun({ text: 'Tech stack to be determined.', size: 24 })] })];
    }

    const headerRow = new TableRow({
      tableHeader: true,
      children: ['Category', 'Technologies', 'Purpose'].map(text =>
        new TableCell({
          shading: { fill: '1B3A5C', type: ShadingType.SOLID, color: '1B3A5C' },
          width: { size: 33, type: WidthType.PERCENTAGE },
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({ text, bold: true, color: 'FFFFFF', size: 22, font: 'Calibri' })],
          })],
        })
      ),
    });

    const dataRows = techStack.map((item, i) =>
      new TableRow({
        children: [item.category, item.technologies, item.purpose].map(text =>
          new TableCell({
            shading: i % 2 === 0 ? { fill: 'F5F7FA', type: ShadingType.SOLID, color: 'F5F7FA' } : undefined,
            width: { size: 33, type: WidthType.PERCENTAGE },
            children: [new Paragraph({
              children: [new TextRun({ text: text || '', size: 22, font: 'Calibri' })],
            })],
          })
        ),
      })
    );

    return [
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [headerRow, ...dataRows],
      }),
      new Paragraph({ spacing: { after: 200 } }),
    ];
  }

  /**
   * Generate PDF using Puppeteer from HTML template
   */
  async _generatePdf(data, outputPath) {
    const html = this._buildHtmlTemplate(data);
    let browser;

    try {
      browser = await puppeteer.launch({
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });

      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'networkidle0' });

      await page.pdf({
        path: outputPath,
        format: 'A4',
        printBackground: true,
        margin: { top: '60px', bottom: '60px', left: '60px', right: '60px' },
        displayHeaderFooter: true,
        headerTemplate: `<div style="font-size:9px;color:#999;width:100%;text-align:right;padding-right:60px;font-family:Calibri,sans-serif;">
          ${data.coverPage?.title || 'Proposal'}
        </div>`,
        footerTemplate: `<div style="font-size:9px;color:#999;width:100%;text-align:center;font-family:Calibri,sans-serif;">
          Page <span class="pageNumber"></span> of <span class="totalPages"></span>
        </div>`,
      });

      logger.info(`PDF saved: ${outputPath}`);
    } finally {
      if (browser) await browser.close();
    }
  }

  /**
   * Build HTML template for PDF generation
   */
  _buildHtmlTemplate(data) {
    const {
      coverPage,
      // Standardized sections (optional)
      executiveSummary,
      clientRequirements,
      solutionDetails,
      scopeOfWork,
      deliverables,
      assumptions,
      nextSteps,
      // Legacy sections
      clientOverview,
      requirementsUnderstanding,
      proposedSolution,
      workflow,
      timeline,
      techStack,
      communicationPlan,
      pricingEstimate,
      conclusion,
    } = data;

    const hasStandardSections = [
      executiveSummary,
      clientRequirements,
      solutionDetails,
      scopeOfWork,
      deliverables,
      assumptions,
      nextSteps,
    ].some(v => typeof v === 'string' && v.trim().length > 0);

    const isMeaningfulTimeline = (items) => {
      if (!Array.isArray(items) || items.length === 0) return false;
      return items.some(i =>
        (i && typeof i.phase === 'string' && i.phase.trim() && i.phase.trim().toLowerCase() !== 'phase 1') ||
        (i && typeof i.duration === 'string' && i.duration.trim() && i.duration.trim().toLowerCase() !== 'tbd') ||
        (i && typeof i.deliverables === 'string' && i.deliverables.trim() && i.deliverables.trim().toLowerCase() !== 'tbd')
      );
    };

    const isMeaningfulPricing = (text) => {
      if (!text || typeof text !== 'string') return false;
      const t = text.trim().toLowerCase();
      if (!t) return false;
      if (t.includes('available upon request')) return false;
      if (t.includes('to be provided')) return false;
      return true;
    };

    const timelineRows = Array.isArray(timeline)
      ? timeline.map((t, i) => `
        <tr class="${i % 2 === 0 ? 'even' : ''}">
          <td>${t.phase || ''}</td>
          <td>${t.duration || ''}</td>
          <td>${t.deliverables || ''}</td>
        </tr>`).join('')
      : '<tr><td colspan="3">Timeline to be determined.</td></tr>';

    const techRows = Array.isArray(techStack)
      ? techStack.map((t, i) => `
        <tr class="${i % 2 === 0 ? 'even' : ''}">
          <td>${t.category || ''}</td>
          <td>${t.technologies || ''}</td>
          <td>${t.purpose || ''}</td>
        </tr>`).join('')
      : '<tr><td colspan="3">Tech stack to be determined.</td></tr>';

    const formatContent = (text) => {
      if (!text) return '<p>To be provided.</p>';
      return text.split('\n').filter(p => p.trim()).map(p => `<p>${p.trim()}</p>`).join('');
    };

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');

    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Inter', 'Calibri', sans-serif;
      font-size: 11pt;
      line-height: 1.7;
      color: #2D3748;
    }

    /* Cover Page */
    .cover {
      page-break-after: always;
      height: 100vh;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      text-align: center;
      background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
    }
    .cover h1 {
      font-size: 32pt;
      color: #1B3A5C;
      font-weight: 700;
      margin-bottom: 8px;
    }
    .cover .subtitle {
      font-size: 14pt;
      color: #64748B;
      font-style: italic;
      margin-bottom: 40px;
    }
    .cover .divider {
      width: 200px;
      height: 3px;
      background: linear-gradient(90deg, #1B3A5C, #2C5F8A);
      margin: 0 auto 40px;
    }
    .cover .meta { font-size: 11pt; color: #475569; margin: 6px 0; }
    .cover .meta strong { color: #1B3A5C; }
    .cover .confidential {
      margin-top: 80px;
      font-size: 9pt;
      color: #DC2626;
      font-weight: 600;
      letter-spacing: 2px;
    }

    /* Content Sections */
    h1 {
      font-size: 18pt;
      color: #1B3A5C;
      border-bottom: 3px solid #2C5F8A;
      padding-bottom: 8px;
      margin: 32px 0 16px;
      font-weight: 700;
    }
    h2 {
      font-size: 14pt;
      color: #2C5F8A;
      margin: 24px 0 12px;
      font-weight: 600;
    }
    p {
      margin: 0 0 12px;
      text-align: justify;
    }

    /* Tables */
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 16px 0 24px;
      font-size: 10pt;
    }
    table th {
      background: #1B3A5C;
      color: #FFFFFF;
      padding: 10px 14px;
      text-align: left;
      font-weight: 600;
    }
    table td {
      padding: 9px 14px;
      border-bottom: 1px solid #E2E8F0;
    }
    table tr.even td {
      background: #F8FAFC;
    }

    .page-break { page-break-before: always; }
  </style>
</head>
<body>
  <div class="cover">
    <h1>${coverPage?.title || 'Pre-Sales Proposal'}</h1>
    <div class="subtitle">${coverPage?.subtitle || ''}</div>
    <div class="divider"></div>
    <div class="meta">Prepared for: <strong>${coverPage?.clientName || ''}</strong></div>
    <div class="meta">Date: <strong>${coverPage?.date || getFormattedDate()}</strong></div>
    <div class="meta">Prepared by: <strong>${coverPage?.preparedBy || 'Our Team'}</strong></div>
    <div class="confidential">CONFIDENTIAL</div>
  </div>
  ${hasStandardSections ? `
    <h1>1. Executive Summary</h1>
    ${formatContent(executiveSummary)}

    <h1>2. Client Requirements</h1>
    ${formatContent(clientRequirements)}

    <h1>3. Solution / Details</h1>
    ${formatContent(solutionDetails)}

    ${scopeOfWork && scopeOfWork.trim() ? `
      <h1>4. Scope of Work</h1>
      ${formatContent(scopeOfWork)}
    ` : ''}

    ${deliverables && deliverables.trim() ? `
      <h1>5. Deliverables</h1>
      ${formatContent(deliverables)}
    ` : ''}

    ${isMeaningfulTimeline(timeline) ? `
      <div class="page-break"></div>
      <h1>6. Timeline</h1>
      <table>
        <thead><tr><th>Phase</th><th>Duration</th><th>Deliverables</th></tr></thead>
        <tbody>${timelineRows}</tbody>
      </table>
    ` : ''}

    ${isMeaningfulPricing(pricingEstimate) ? `
      <h1>7. Pricing</h1>
      ${formatContent(pricingEstimate)}
    ` : ''}

    ${assumptions && assumptions.trim() ? `
      <h1>8. Assumptions</h1>
      ${formatContent(assumptions)}
    ` : ''}

    <div class="page-break"></div>
    <h1>9. Conclusion / Next Steps</h1>
    ${formatContent([conclusion, nextSteps].filter(Boolean).join('\n\n'))}
  ` : `
    <h1>1. Client Overview</h1>
    ${formatContent(clientOverview)}

    <h1>2. Understanding of Requirements</h1>
    ${formatContent(requirementsUnderstanding)}

    <h1>3. Proposed Solution</h1>
    ${formatContent(proposedSolution)}

    <h1>4. Workflow / Process</h1>
    ${formatContent(workflow)}

    <div class="page-break"></div>
    <h1>5. Timeline &amp; Milestones</h1>
    <table>
      <thead><tr><th>Phase</th><th>Duration</th><th>Deliverables</th></tr></thead>
      <tbody>${timelineRows}</tbody>
    </table>

    <h1>6. Tech Stack</h1>
    <table>
      <thead><tr><th>Category</th><th>Technologies</th><th>Purpose</th></tr></thead>
      <tbody>${techRows}</tbody>
    </table>

    <h1>7. Communication Plan</h1>
    ${formatContent(communicationPlan)}

    <h1>8. Pricing Estimate</h1>
    ${formatContent(pricingEstimate)}

    <div class="page-break"></div>
    <h1>9. Conclusion</h1>
    ${formatContent(conclusion)}
  `}
</body>
</html>`;
  }
}

module.exports = new DocumentService();
