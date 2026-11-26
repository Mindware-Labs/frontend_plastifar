import assert from "node:assert/strict";
import { describe, it } from "node:test";
import ExcelJS from "exceljs";
import JSZip from "jszip";
import { readDrawings } from "./drawings.ts";
import { formatDate, formatNumber } from "./cellFormat.ts";
import { buildSheets, columnLabel, MAX_ROWS } from "./sheetModel.ts";

describe("formato de celdas", () => {
  it("aplica máscaras numéricas", () => {
    assert.equal(formatNumber(0.1 + 0.2), "0.3");
    assert.equal(formatNumber(1234.5, "#,##0.00"), "1,234.50");
    assert.equal(formatNumber(0.256, "0.0%"), "25.6%");
    assert.equal(formatNumber(-5, '"RD$"#,##0;("RD$"#,##0)'), "(RD$5)");
    assert.equal(formatNumber(-5, "0"), "-5");
    assert.equal(formatNumber(1500, "[$RD$-1C0A] #,##0.00"), "RD$ 1,500.00");
    assert.equal(formatNumber(7, "00000"), "00007");
    assert.equal(formatNumber(2_500_000, '#,##0,"k"'), "2,500k");
    assert.equal(formatNumber(12, '0 "lbs"'), "12 lbs");
  });

  it("formatea fechas y horas en UTC", () => {
    const date = new Date(Date.UTC(2026, 10, 16, 14, 5, 9));
    assert.equal(formatDate(date, "mm-dd-yy"), "16/11/2026");
    assert.equal(formatDate(date, "d-mmm-yy"), "16-nov-26");
    assert.equal(formatDate(date, "h:mm AM/PM"), "2:05 p. m.");
    assert.equal(formatDate(date, 'dd "de" mmmm'), "16 de noviembre");
    assert.equal(formatDate(date, "mm:ss"), "05:09");
  });
});

describe("modelo de hoja", () => {
  it("nombra las columnas como Excel", () => {
    assert.deepEqual([1, 26, 27, 702, 703].map(columnLabel), ["A", "Z", "AA", "ZZ", "AAA"]);
  });

  it("conserva combinadas, estilos y omite lo oculto tras releer el archivo", async () => {
    const source = new ExcelJS.Workbook();
    const sheet = source.addWorksheet("Reclamo");
    sheet.mergeCells("A1:C1");
    sheet.getCell("A1").value = "Título";
    sheet.getCell("A1").font = { bold: true, color: { argb: "FFE4002B" } };
    sheet.getCell("A2").value = { formula: "1+1", result: 2 };
    sheet.getCell("B2").value = "oculta";
    sheet.getColumn(2).hidden = true;
    sheet.getCell("C3").border = { top: { style: "thin" } };
    source.addWorksheet("Secreta", { state: "hidden" });

    const loaded = new ExcelJS.Workbook();
    await loaded.xlsx.load(await source.xlsx.writeBuffer());
    const sheets = buildSheets(loaded);

    assert.equal(sheets.length, 1);
    const [model] = sheets;
    assert.deepEqual(model.columns.map((c) => c.label), ["A", "C"]);
    const title = model.rows[0].cells[0];
    assert.equal(title.colSpan, 2);
    assert.equal(title.css.fontWeight, 700);
    assert.equal(title.css.color, "#E4002B");
    assert.equal(model.rows[0].cells.length, 1);
    assert.equal(model.rows[1].cells[0].text, "2");
    assert.equal(model.rows[1].cells[1].css.borderBottom, "1px solid #000000");
    assert.equal(model.truncated, false);
    assert.doesNotThrow(() => structuredClone(sheets));
  });

  it("lee imágenes y las coloca según las celdas", async () => {
    const source = new ExcelJS.Workbook();
    const sheet = source.addWorksheet("Logo");
    const image = source.addImage({ base64: "iVBORw0KGgo=", extension: "png" });
    sheet.addImage(image, { tl: { col: 1, row: 1 }, br: { col: 3, row: 4 } } as never);
    const data = await source.xlsx.writeBuffer();
    const loaded = new ExcelJS.Workbook();
    await loaded.xlsx.load(data);

    const [model] = buildSheets(loaded, await readDrawings(data as unknown as ArrayBuffer));
    const [drawing] = model.drawings;
    assert.equal(drawing.kind, "image");
    assert.deepEqual([drawing.x, drawing.y, drawing.width, drawing.height], [64, 20, 128, 60]);
    assert.equal(model.rows.length, 5);
  });

  it("lee formas con el color y grosor del tema", async () => {
    const zip = new JSZip();
    const rel = (type: string, target: string) =>
      `<Relationships><Relationship Id="rId1" Type="http://x/${type}" Target="${target}"/></Relationships>`;
    zip.file("xl/workbook.xml", '<workbook><sheets><sheet name="A &amp; B" r:id="rId1"/></sheets></workbook>');
    zip.file("xl/_rels/workbook.xml.rels", rel("worksheet", "worksheets/sheet1.xml"));
    zip.file("xl/worksheets/_rels/sheet1.xml.rels", rel("drawing", "../drawings/drawing1.xml"));
    zip.file("xl/theme/theme1.xml", '<a:theme><a:lnStyleLst><a:ln w="9525"/><a:ln w="19050"/></a:lnStyleLst></a:theme>');
    zip.file(
      "xl/drawings/drawing1.xml",
      '<?xml version="1.0"?><xdr:wsDr><xdr:twoCellAnchor><xdr:from><xdr:col>1</xdr:col></xdr:from><xdr:to><xdr:col>2</xdr:col></xdr:to>' +
        '<xdr:sp><xdr:spPr><a:prstGeom prst="rect"/></xdr:spPr><xdr:style><a:lnRef idx="2"><a:schemeClr val="dk1"/></a:lnRef>' +
        '<a:fillRef idx="1"><a:schemeClr val="lt1"/></a:fillRef></xdr:style></xdr:sp></xdr:twoCellAnchor></xdr:wsDr>',
    );

    const found = await readDrawings(await zip.generateAsync({ type: "uint8array" }));
    assert.deepEqual(found.get("A & B")?.[0].content, {
      kind: "shape",
      text: "",
      css: { backgroundColor: "#ffffff", border: "2px solid #000000" },
    });
  });

  it("recorta las hojas enormes", () => {
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet("Grande");
    for (let r = 1; r <= MAX_ROWS + 5; r++) sheet.getCell(r, 1).value = r;

    const [model] = buildSheets(workbook);
    assert.equal(model.rows.length, MAX_ROWS);
    assert.equal(model.truncated, true);
  });
});
