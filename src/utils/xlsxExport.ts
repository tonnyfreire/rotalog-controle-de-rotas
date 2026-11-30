import JSZip from 'jszip';
import { MonthSummary, RouteSettings } from '../types/routes';
import { formatDateBR, MONTH_NAMES_PT, pad2 } from './holidays';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Converts YYYY-MM-DD to Excel serial date (days since 1899-12-30).
 */
function isoToExcelSerial(dateISO: string): number {
  const [y, m, d] = dateISO.split('-').map(Number);
  const utc = Date.UTC(y, m - 1, d);
  const epoch = Date.UTC(1899, 11, 30);
  return Math.round((utc - epoch) / 86400000);
}

function colLetter(colIdx: number): string {
  let n = colIdx + 1;
  let s = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

type CellSpec =
  | { type: 'str'; value: string; style?: number }
  | { type: 'num'; value: number; style?: number }
  | { type: 'date'; value: number; style?: number }
  | { type: 'formula'; formula: string; cachedValue?: number; style?: number };

function renderCell(row: number, col: number, spec: CellSpec): string {
  const ref = `${colLetter(col)}${row}`;
  const sAttr = spec.style !== undefined ? ` s="${spec.style}"` : '';

  if (spec.type === 'str') {
    return `<c r="${ref}"${sAttr} t="inlineStr"><is><t>${escapeXml(spec.value)}</t></is></c>`;
  }
  if (spec.type === 'num' || spec.type === 'date') {
    return `<c r="${ref}"${sAttr}><v>${spec.value}</v></c>`;
  }
  const vTag = spec.cachedValue !== undefined ? `<v>${spec.cachedValue}</v>` : '';
  return `<c r="${ref}"${sAttr}><f>${escapeXml(spec.formula)}</f>${vTag}</c>`;
}

type RowSpec = { rowNumber: number; cells: { col: number; spec: CellSpec }[]; height?: number };

function renderRows(rows: RowSpec[]): string {
  return rows
    .map((r) => {
      const ht = r.height ? ` ht="${r.height}" customHeight="1"` : '';
      const cellsXml = r.cells.map((c) => renderCell(r.rowNumber, c.col, c.spec)).join('');
      return `<row r="${r.rowNumber}"${ht}>${cellsXml}</row>`;
    })
    .join('');
}

/**
 * Generates an actual .xlsx workbook compatible with Google Sheets Mobile & Excel,
 * complete with live formulas (IF, OR, WEEKDAY, SUM, COUNTIF), currency formatting,
 * frozen header row, and 3 sheets: Controle Mensal, Resumo Quinzenal, Config.
 */
export async function exportMonthToXlsx(summary: MonthSummary, settings: RouteSettings): Promise<void> {
  const zip = new JSZip();
  const monthLabel = `${MONTH_NAMES_PT[summary.month]} ${summary.year}`;
  const daysCount = summary.days.length;

  // Styles mapping (index in cellXfs):
  // 0: Normal text
  // 1: Title bold 14pt
  // 2: Header dark slate white text bold centered
  // 3: Date dd/mm/yyyy centered
  // 4: Text centered
  // 5: Currency BRL "R$ "#,##0.00
  // 6: Currency BRL bold (totals)
  // 7: Section / Subtotal label bold fill slate-100
  // 8: Currency BRL bold fill slate-100
  // 9: Highlighted Sunday/Holiday row text centered (amber tint)
  // 10: Highlighted Sunday/Holiday currency (amber tint)
  // 11: Highlighted Sunday/Holiday date (amber tint)
  // 12: Highlighted Total row (blue tint bold)
  // 13: Highlighted Total currency (blue tint bold)

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="2">
    <numFmt numFmtId="164" formatCode="&quot;R$&quot; #,##0.00"/>
    <numFmt numFmtId="165" formatCode="dd/mm/yyyy"/>
  </numFmts>
  <fonts count="4">
    <font><sz val="11"/><name val="Arial"/><color rgb="FF0F172A"/></font>
    <font><b/><sz val="11"/><name val="Arial"/><color rgb="FF0F172A"/></font>
    <font><b/><sz val="11"/><name val="Arial"/><color rgb="FFFFFFFF"/></font>
    <font><b/><sz val="13"/><name val="Arial"/><color rgb="FF0F172A"/></font>
  </fonts>
  <fills count="6">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF0F172A"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF1F5F9"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFEF3C7"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFDBEAFE"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFE2E8F0"/></left>
      <right style="thin"><color rgb="FFE2E8F0"/></right>
      <top style="thin"><color rgb="FFE2E8F0"/></top>
      <bottom style="thin"><color rgb="FFE2E8F0"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="14">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1"/>
    <xf numFmtId="0" fontId="3" fillId="0" borderId="0"/>
    <xf numFmtId="0" fontId="2" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="165" fontId="0" fillId="0" borderId="1" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="164" fontId="1" fillId="0" borderId="1" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="1" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="164" fontId="1" fillId="3" borderId="1" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="4" borderId="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="164" fontId="0" fillId="4" borderId="1" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="165" fontId="0" fillId="4" borderId="1" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="1" fillId="5" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="164" fontId="1" fillId="5" borderId="1" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
  </cellXfs>
  <dxfs count="2">
    <dxf>
      <font><b/><color rgb="FFFFFFFF"/></font>
      <fill><patternFill patternType="solid"><fgColor rgb="FF1D4ED8"/><bgColor rgb="FF1D4ED8"/></patternFill></fill>
    </dxf>
    <dxf>
      <font><color rgb="FF64748B"/></font>
      <fill><patternFill patternType="solid"><fgColor rgb="FFF1F5F9"/><bgColor rgb="FFF1F5F9"/></patternFill></fill>
    </dxf>
  </dxfs>
</styleSheet>`;

  // Sheet 1: Controle Mensal
  // Rows 1-2: Title & metadata
  // Row 3: Column Headers (A: Data, B: Dia, C: Feriado, D: Rota 1, E: Rota 2, F: Extra, G: Adic. Dom/Fer, H: Total Dia, I: Obs)
  // Rows 4..(4+daysCount-1): Daily rows
  const firstDataRow = 4;
  const lastDataRow = firstDataRow + daysCount - 1;
  const row15 = firstDataRow + 14; // day 15
  const row16 = row15 + 1; // day 16

  const sheet1Rows: { rowNumber: number; cells: { col: number; spec: CellSpec }[]; height?: number }[] = [
    {
      rowNumber: 1,
      height: 26,
      cells: [
        {
          col: 0,
          spec: {
            type: 'str',
            value: `Controle de Rotas — ${monthLabel}${settings.driverName ? ` (${settings.driverName})` : ''}`,
            style: 1,
          },
        },
      ],
    },
    {
      rowNumber: 2,
      height: 18,
      cells: [
        {
          col: 0,
          spec: {
            type: 'str',
            value: `Completa: R$ ${settings.completeRouteValue} · Incompleta: R$ ${settings.incompleteRouteValue} · Adic. Dom/Fer: +R$ ${settings.holidaySundayBonus}`,
            style: 0,
          },
        },
      ],
    },
    {
      rowNumber: 3,
      height: 28,
      cells: [
        { col: 0, spec: { type: 'str', value: 'Data', style: 2 } },
        { col: 1, spec: { type: 'str', value: 'Dia', style: 2 } },
        { col: 2, spec: { type: 'str', value: 'Feriado', style: 2 } },
        { col: 3, spec: { type: 'str', value: 'Rota 1', style: 2 } },
        { col: 4, spec: { type: 'str', value: 'Rota 2', style: 2 } },
        { col: 5, spec: { type: 'str', value: 'Extra', style: 2 } },
        { col: 6, spec: { type: 'str', value: 'Adic. Dom/Fer', style: 2 } },
        { col: 7, spec: { type: 'str', value: 'Total Dia', style: 2 } },
        { col: 8, spec: { type: 'str', value: 'Observações', style: 2 } },
      ],
    },
  ];

  summary.days.forEach((day, idx) => {
    const r = firstDataRow + idx;
    const isSpecial = day.isSunday || day.isHoliday;
    const dateStyle = isSpecial ? 11 : 3;
    const textStyle = isSpecial ? 9 : 4;
    const numStyle = isSpecial ? 10 : 5;

    // Formula for Adic. Dom/Fer:
    // If Sunday (WEEKDAY(A{r})=1) or Feriado (C{r}="SIM") AND (D{r}+E{r}+F{r})>0
    const bonusFormula =
      settings.bonusMode === 'per_route'
        ? `IF(AND(OR(WEEKDAY(A${r})=1,C${r}="SIM"),(D${r}+E${r}+F${r})>0),Config!$B$5*MAX(1,(IF(D${r}>0,1,0)+IF(E${r}>0,1,0))),0)`
        : `IF(AND(OR(WEEKDAY(A${r})=1,C${r}="SIM"),(D${r}+E${r}+F${r})>0),Config!$B$5,0)`;

    const totalFormula = `D${r}+E${r}+F${r}+G${r}`;

    sheet1Rows.push({
      rowNumber: r,
      height: 22,
      cells: [
        { col: 0, spec: { type: 'date', value: isoToExcelSerial(day.dateISO), style: dateStyle } },
        { col: 1, spec: { type: 'str', value: day.weekdayShort, style: textStyle } },
        { col: 2, spec: { type: 'str', value: day.isHoliday ? 'SIM' : 'NÃO', style: textStyle } },
        { col: 3, spec: { type: 'num', value: day.entry.route1, style: numStyle } },
        { col: 4, spec: { type: 'num', value: day.entry.route2, style: numStyle } },
        { col: 5, spec: { type: 'num', value: day.entry.extra, style: numStyle } },
        {
          col: 6,
          spec: { type: 'formula', formula: bonusFormula, cachedValue: day.bonusAmount, style: numStyle },
        },
        {
          col: 7,
          spec: { type: 'formula', formula: totalFormula, cachedValue: day.dayTotal, style: isSpecial ? 10 : 6 },
        },
        { col: 8, spec: { type: 'str', value: day.entry.notes || (day.holidayName ?? ''), style: 0 } },
      ],
    });
  });

  // Totals rows at bottom of Controle Mensal
  const q1Row = lastDataRow + 2;
  const q2Row = lastDataRow + 3;
  const monthTotalRow = lastDataRow + 4;

  sheet1Rows.push(
    {
      rowNumber: q1Row,
      height: 24,
      cells: [
        { col: 0, spec: { type: 'str', value: '1ª Quinzena (01 a 15)', style: 7 } },
        { col: 1, spec: { type: 'str', value: '', style: 7 } },
        { col: 2, spec: { type: 'str', value: '', style: 7 } },
        { col: 3, spec: { type: 'formula', formula: `SUM(D${firstDataRow}:D${row15})`, style: 8 } },
        { col: 4, spec: { type: 'formula', formula: `SUM(E${firstDataRow}:E${row15})`, style: 8 } },
        { col: 5, spec: { type: 'formula', formula: `SUM(F${firstDataRow}:F${row15})`, style: 8 } },
        {
          col: 6,
          spec: {
            type: 'formula',
            formula: `SUM(G${firstDataRow}:G${row15})`,
            cachedValue: summary.firstHalf.bonusTotal,
            style: 8,
          },
        },
        {
          col: 7,
          spec: {
            type: 'formula',
            formula: `SUM(H${firstDataRow}:H${row15})`,
            cachedValue: summary.firstHalf.grossTotal,
            style: 8,
          },
        },
        { col: 8, spec: { type: 'str', value: 'Fechamento dia 15', style: 7 } },
      ],
    },
    {
      rowNumber: q2Row,
      height: 24,
      cells: [
        { col: 0, spec: { type: 'str', value: `2ª Quinzena (16 a ${daysCount})`, style: 7 } },
        { col: 1, spec: { type: 'str', value: '', style: 7 } },
        { col: 2, spec: { type: 'str', value: '', style: 7 } },
        { col: 3, spec: { type: 'formula', formula: `SUM(D${row16}:D${lastDataRow})`, style: 8 } },
        { col: 4, spec: { type: 'formula', formula: `SUM(E${row16}:E${lastDataRow})`, style: 8 } },
        { col: 5, spec: { type: 'formula', formula: `SUM(F${row16}:F${lastDataRow})`, style: 8 } },
        {
          col: 6,
          spec: {
            type: 'formula',
            formula: `SUM(G${row16}:G${lastDataRow})`,
            cachedValue: summary.secondHalf.bonusTotal,
            style: 8,
          },
        },
        {
          col: 7,
          spec: {
            type: 'formula',
            formula: `SUM(H${row16}:H${lastDataRow})`,
            cachedValue: summary.secondHalf.grossTotal,
            style: 8,
          },
        },
        { col: 8, spec: { type: 'str', value: `Fechamento dia ${daysCount}`, style: 7 } },
      ],
    },
    {
      rowNumber: monthTotalRow,
      height: 26,
      cells: [
        { col: 0, spec: { type: 'str', value: 'TOTAL MENSAL', style: 12 } },
        { col: 1, spec: { type: 'str', value: '', style: 12 } },
        { col: 2, spec: { type: 'str', value: '', style: 12 } },
        { col: 3, spec: { type: 'formula', formula: `SUM(D${firstDataRow}:D${lastDataRow})`, style: 13 } },
        { col: 4, spec: { type: 'formula', formula: `SUM(E${firstDataRow}:E${lastDataRow})`, style: 13 } },
        { col: 5, spec: { type: 'formula', formula: `SUM(F${firstDataRow}:F${lastDataRow})`, style: 13 } },
        {
          col: 6,
          spec: {
            type: 'formula',
            formula: `SUM(G${firstDataRow}:G${lastDataRow})`,
            cachedValue: summary.bonusTotal,
            style: 13,
          },
        },
        {
          col: 7,
          spec: {
            type: 'formula',
            formula: `SUM(H${firstDataRow}:H${lastDataRow})`,
            cachedValue: summary.grossTotal,
            style: 13,
          },
        },
        { col: 8, spec: { type: 'str', value: `${summary.totalRoutes} rotas no mês`, style: 12 } },
      ],
    }
  );

  const sheet1Xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetViews>
    <sheetView tabSelected="1" workbookViewId="0">
      <pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/>
    </sheetView>
  </sheetViews>
  <cols>
    <col min="1" max="1" width="13" customWidth="1"/>
    <col min="2" max="2" width="7" customWidth="1"/>
    <col min="3" max="3" width="9" customWidth="1"/>
    <col min="4" max="6" width="12" customWidth="1"/>
    <col min="7" max="8" width="14" customWidth="1"/>
    <col min="9" max="9" width="26" customWidth="1"/>
  </cols>
  <sheetData>${renderRows(sheet1Rows)}</sheetData>
  <conditionalFormatting sqref="A${firstDataRow}:I${lastDataRow}">
    <cfRule type="expression" dxfId="0" priority="1" stopIfTrue="1">
      <formula>$A${firstDataRow}=TODAY()</formula>
    </cfRule>
    <cfRule type="expression" dxfId="1" priority="2">
      <formula>$A${firstDataRow}&lt;TODAY()</formula>
    </cfRule>
  </conditionalFormatting>
</worksheet>`;

  // Sheet 2: Resumo Quinzenal (great for mobile quick view)
  const sheet2Rows: RowSpec[] = [
    {
      rowNumber: 1,
      height: 26,
      cells: [{ col: 0, spec: { type: 'str', value: `Resumo Quinzenal — ${monthLabel}`, style: 1 } }],
    },
    {
      rowNumber: 3,
      height: 24,
      cells: [
        { col: 0, spec: { type: 'str', value: 'Período', style: 2 } },
        { col: 1, spec: { type: 'str', value: 'Rotas Bruto', style: 2 } },
        { col: 2, spec: { type: 'str', value: 'Adic. Dom/Fer', style: 2 } },
        { col: 3, spec: { type: 'str', value: 'Total a Receber', style: 2 } },
        { col: 4, spec: { type: 'str', value: 'Vales / Descontos', style: 2 } },
        { col: 5, spec: { type: 'str', value: 'Líquido', style: 2 } },
      ],
    },
    {
      rowNumber: 4,
      height: 22,
      cells: [
        { col: 0, spec: { type: 'str', value: '1ª Quinzena (01 a 15)', style: 7 } },
        {
          col: 1,
          spec: {
            type: 'formula',
            formula: `'Controle Mensal'!D${q1Row}+'Controle Mensal'!E${q1Row}+'Controle Mensal'!F${q1Row}`,
            cachedValue: summary.firstHalf.routesSubtotal,
            style: 5,
          },
        },
        {
          col: 2,
          spec: {
            type: 'formula',
            formula: `'Controle Mensal'!G${q1Row}`,
            cachedValue: summary.firstHalf.bonusTotal,
            style: 5,
          },
        },
        {
          col: 3,
          spec: {
            type: 'formula',
            formula: `'Controle Mensal'!H${q1Row}`,
            cachedValue: summary.firstHalf.grossTotal,
            style: 6,
          },
        },
        { col: 4, spec: { type: 'num', value: summary.firstHalf.deductions, style: 5 } },
        { col: 5, spec: { type: 'formula', formula: 'D4-E4', cachedValue: summary.firstHalf.netTotal, style: 6 } },
      ],
    },
    {
      rowNumber: 5,
      height: 22,
      cells: [
        { col: 0, spec: { type: 'str', value: `2ª Quinzena (16 a ${daysCount})`, style: 7 } },
        {
          col: 1,
          spec: {
            type: 'formula',
            formula: `'Controle Mensal'!D${q2Row}+'Controle Mensal'!E${q2Row}+'Controle Mensal'!F${q2Row}`,
            cachedValue: summary.secondHalf.routesSubtotal,
            style: 5,
          },
        },
        {
          col: 2,
          spec: {
            type: 'formula',
            formula: `'Controle Mensal'!G${q2Row}`,
            cachedValue: summary.secondHalf.bonusTotal,
            style: 5,
          },
        },
        {
          col: 3,
          spec: {
            type: 'formula',
            formula: `'Controle Mensal'!H${q2Row}`,
            cachedValue: summary.secondHalf.grossTotal,
            style: 6,
          },
        },
        { col: 4, spec: { type: 'num', value: summary.secondHalf.deductions, style: 5 } },
        { col: 5, spec: { type: 'formula', formula: 'D5-E5', cachedValue: summary.secondHalf.netTotal, style: 6 } },
      ],
    },
    {
      rowNumber: 6,
      height: 26,
      cells: [
        { col: 0, spec: { type: 'str', value: 'TOTAL DO MÊS', style: 12 } },
        { col: 1, spec: { type: 'formula', formula: 'SUM(B4:B5)', cachedValue: summary.routesSubtotal, style: 13 } },
        { col: 2, spec: { type: 'formula', formula: 'SUM(C4:C5)', cachedValue: summary.bonusTotal, style: 13 } },
        { col: 3, spec: { type: 'formula', formula: 'SUM(D4:D5)', cachedValue: summary.grossTotal, style: 13 } },
        { col: 4, spec: { type: 'formula', formula: 'SUM(E4:E5)', cachedValue: summary.totalDeductions, style: 13 } },
        { col: 5, spec: { type: 'formula', formula: 'SUM(F4:F5)', cachedValue: summary.netTotal, style: 13 } },
      ],
    },
    {
      rowNumber: 8,
      height: 22,
      cells: [
        { col: 0, spec: { type: 'str', value: 'Rotas Completas (R$ ' + settings.completeRouteValue + ')', style: 7 } },
        {
          col: 1,
          spec: {
            type: 'formula',
            formula: `COUNTIF('Controle Mensal'!D${firstDataRow}:E${lastDataRow},Config!$B$3)`,
            cachedValue: summary.completeRoutes,
            style: 4,
          },
        },
      ],
    },
    {
      rowNumber: 9,
      height: 22,
      cells: [
        { col: 0, spec: { type: 'str', value: 'Rotas Incompletas (R$ ' + settings.incompleteRouteValue + ')', style: 7 } },
        {
          col: 1,
          spec: {
            type: 'formula',
            formula: `COUNTIF('Controle Mensal'!D${firstDataRow}:E${lastDataRow},Config!$B$4)`,
            cachedValue: summary.incompleteRoutes,
            style: 4,
          },
        },
      ],
    },
  ];

  const sheet2Xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <cols>
    <col min="1" max="1" width="28" customWidth="1"/>
    <col min="2" max="6" width="16" customWidth="1"/>
  </cols>
  <sheetData>${renderRows(sheet2Rows)}</sheetData>
</worksheet>`;

  // Sheet 3: Config
  const sheet3Rows: RowSpec[] = [
    {
      rowNumber: 1,
      height: 26,
      cells: [{ col: 0, spec: { type: 'str', value: 'Tabela de Valores Base', style: 1 } }],
    },
    {
      rowNumber: 2,
      height: 22,
      cells: [
        { col: 0, spec: { type: 'str', value: 'Item', style: 2 } },
        { col: 1, spec: { type: 'str', value: 'Valor', style: 2 } },
      ],
    },
    {
      rowNumber: 3,
      height: 22,
      cells: [
        { col: 0, spec: { type: 'str', value: 'Rota Completa', style: 0 } },
        { col: 1, spec: { type: 'num', value: settings.completeRouteValue, style: 6 } },
      ],
    },
    {
      rowNumber: 4,
      height: 22,
      cells: [
        { col: 0, spec: { type: 'str', value: 'Rota Não Completa', style: 0 } },
        { col: 1, spec: { type: 'num', value: settings.incompleteRouteValue, style: 6 } },
      ],
    },
    {
      rowNumber: 5,
      height: 22,
      cells: [
        { col: 0, spec: { type: 'str', value: 'Adicional Domingo / Feriado', style: 0 } },
        { col: 1, spec: { type: 'num', value: settings.holidaySundayBonus, style: 6 } },
      ],
    },
  ];

  const sheet3Xml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <cols>
    <col min="1" max="1" width="32" customWidth="1"/>
    <col min="2" max="2" width="16" customWidth="1"/>
  </cols>
  <sheetData>${renderRows(sheet3Rows)}</sheetData>
</worksheet>`;

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet3.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`
  );

  zip.file(
    'xl/workbook.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Controle Mensal" sheetId="1" r:id="rId1"/>
    <sheet name="Resumo Quinzenal" sheetId="2" r:id="rId2"/>
    <sheet name="Config" sheetId="3" r:id="rId3"/>
  </sheets>
</workbook>`
  );

  zip.file(
    'xl/_rels/workbook.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet3.xml"/>
  <Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`
  );

  zip.file('xl/styles.xml', stylesXml);
  zip.file('xl/worksheets/sheet1.xml', sheet1Xml);
  zip.file('xl/worksheets/sheet2.xml', sheet2Xml);
  zip.file('xl/worksheets/sheet3.xml', sheet3Xml);

  const blob = await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  const fileName = `controle-rotas-${summary.year}-${pad2(summary.month + 1)}.xlsx`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportMonthToCsv(summary: MonthSummary): void {
  const header = ['Data', 'Dia', 'Quinzena', 'Feriado', 'Rota 1', 'Rota 2', 'Extra', 'Adic. Dom/Fer', 'Total Dia', 'Observacoes'];
  const rows = summary.days.map((d) => [
    formatDateBR(d.dateISO),
    d.weekdayShort,
    `${d.fortnight}a`,
    d.isHoliday ? 'SIM' : 'NAO',
    d.entry.route1.toFixed(2).replace('.', ','),
    d.entry.route2.toFixed(2).replace('.', ','),
    d.entry.extra.toFixed(2).replace('.', ','),
    d.bonusAmount.toFixed(2).replace('.', ','),
    d.dayTotal.toFixed(2).replace('.', ','),
    `"${(d.entry.notes || d.holidayName || '').replace(/"/g, '""')}"`,
  ]);

  const csvContent =
    '\uFEFF' +
    [header.join(';'), ...rows.map((r) => r.join(';'))].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const fileName = `controle-rotas-${summary.year}-${pad2(summary.month + 1)}.csv`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
