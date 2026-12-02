import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { describeLink, noteLinksPreview, splitNoteLinks } from "./noteLinks.ts";

const links = (text: string) => splitNoteLinks(text).flatMap((s) => (s.type === "link" ? [s.link] : []));

describe("splitNoteLinks", () => {
  it("separa el link del texto y conserva los saltos de línea", () => {
    const url = "https://drive.google.com/file/d/10svFg_G05-VlMy/view?usp=sharing";
    const segments = splitNoteLinks(`LINK VIDEO EVIDENCIA\n\n${url}`);
    assert.deepEqual(segments[0], { type: "text", text: "LINK VIDEO EVIDENCIA\n\n" });
    assert.deepEqual(segments[1], {
      type: "link",
      link: { href: url, service: "drive", label: "Archivo de Drive", detail: "drive.google.com" },
    });
  });

  it("deja fuera la puntuación final y respeta paréntesis propios", () => {
    const segments = splitNoteLinks("Ver (https://example.com/a_(b)).");
    assert.equal(links("Ver (https://example.com/a_(b)).")[0].href, "https://example.com/a_(b)");
    assert.deepEqual(segments.at(-1), { type: "text", text: ")." });
  });

  it("completa los links que empiezan con www", () => {
    assert.equal(links("entra a www.example.com hoy")[0].href, "https://www.example.com/");
  });

  it("no convierte otros esquemas ni texto sin links", () => {
    assert.equal(links("javascript:alert(1) correo@example.com ftp://x.com").length, 0);
  });
});

describe("describeLink", () => {
  it("no confunde dominios que imitan a un servicio", () => {
    assert.equal(describeLink("https://drive.google.com.evil.com/x")?.service, "web");
    assert.equal(describeLink("https://drive.google.com@evil.com/x")?.label, "evil.com");
    assert.equal(describeLink("https://notyoutube.com/x")?.service, "web");
  });

  it("distingue los tipos de documento de Google", () => {
    assert.equal(describeLink("https://docs.google.com/spreadsheets/d/1/edit")?.service, "sheets");
    assert.equal(describeLink("https://docs.google.com/document/d/1/edit")?.service, "docs");
  });
});

describe("noteLinksPreview", () => {
  it("cambia la URL por su nombre", () => {
    assert.equal(noteLinksPreview("Video: https://youtu.be/abc"), "Video: 🔗 Video de YouTube");
  });
});
