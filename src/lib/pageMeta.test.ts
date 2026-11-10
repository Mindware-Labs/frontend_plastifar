import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pageMetaFor } from "./pageMeta.ts";

describe("pageMetaFor", () => {
  it("titula una lista con su hoja y su sección", () => {
    const meta = pageMetaFor([{ label: "Correo", to: "/bandeja" }, { label: "Bandeja" }]);
    assert.equal(meta.title, "Bandeja · Correo · Plastifar");
    assert.match(meta.description, /correo/i);
  });

  it("titula una ficha con el nombre del registro", () => {
    const meta = pageMetaFor([
      { label: "Tickets y Tareas", to: "/tickets" },
      { label: "Tickets", to: "/tickets" },
      { label: "No llega el pedido" },
    ]);
    assert.equal(meta.title, "No llega el pedido · Tickets · Plastifar");
    assert.match(meta.description, /tickets/i);
  });

  it("una sola miga lleva solo el sitio", () => {
    assert.equal(pageMetaFor([{ label: "Clientes" }]).title, "Clientes · Plastifar");
  });

  it("recorta nombres largos y cae a la descripción general", () => {
    const meta = pageMetaFor([{ label: "Otro" }, { label: "x".repeat(100) }]);
    assert.ok(meta.title.length < 90);
    assert.match(meta.description, /Plastifar/);
  });

  it("sin migas usa el título por defecto", () => {
    assert.equal(pageMetaFor([]).title, "Plastifar · Panel interno");
  });
});
