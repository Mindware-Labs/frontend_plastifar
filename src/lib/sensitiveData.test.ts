import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { findSensitiveData, passesLuhn } from "./sensitiveData.ts";

const kinds = (text: string) => findSensitiveData(text).map((f) => f.kind);

describe("findSensitiveData", () => {
  it("detecta una tarjeta válida con espacios o guiones y la enmascara", () => {
    const [finding] = findSensitiveData("Cárguelo a la 4111 1111 1111 1111, por favor.");
    assert.equal(finding.kind, "card");
    assert.equal(finding.sample, "•••• 1111");
    assert.deepEqual(kinds("Mastercard 5555-5555-5555-4444"), ["card"]);
    assert.deepEqual(kinds("Amex 378282246310005"), ["card"]);
  });

  it("no confunde números de factura, pedidos ni teléfonos con tarjetas", () => {
    assert.deepEqual(kinds("Factura 1234567890123456 del pedido 20261106"), []);
    assert.deepEqual(kinds("Llámenos al +1 (809) 555-0101"), []);
    assert.deepEqual(kinds("Lote 4111111111111112"), []);
  });

  it("detecta la cédula con guiones o junto a la palabra, pero no un teléfono de once dígitos", () => {
    assert.deepEqual(kinds("Mi cédula es 001-1234567-3"), ["cedula"]);
    assert.deepEqual(kinds("Cédula: 00112345673"), ["cedula"]);
    assert.deepEqual(kinds("Tel. 18095550101"), []);
    assert.deepEqual(kinds("Ref. 001-1234567-4"), []);
    assert.deepEqual(kinds("RNC 131-12345-6"), []);
  });

  it("detecta contraseñas y PIN escritos como clave: valor", () => {
    assert.deepEqual(kinds("Usuario: ana / Contraseña: Plast2026!"), ["password"]);
    assert.deepEqual(kinds("El PIN = 4821"), ["password"]);
    assert.deepEqual(kinds("La clave del éxito es la constancia."), []);
  });

  it("detecta claves de acceso conocidas", () => {
    assert.deepEqual(kinds("sk_live_51HxYzAbCdEfGhIjKlMnOp"), ["secret"]);
    assert.deepEqual(kinds("AKIAIOSFODNN7EXAMPLE"), ["secret"]);
    assert.deepEqual(kinds("api_key=AbCdEfGhIjKlMnOpQrSt"), ["secret"]);
    assert.deepEqual(kinds("-----BEGIN RSA PRIVATE KEY-----"), ["secret"]);
  });

  it("no repite el mismo hallazgo y deja pasar un correo normal", () => {
    assert.equal(findSensitiveData("4111 1111 1111 1111 y otra vez 4111111111111111").length, 1);
    assert.deepEqual(kinds("Hola, adjunto la cotización del pedido. Saludos."), []);
  });

  it("valida el dígito de Luhn", () => {
    assert.equal(passesLuhn("4111111111111111"), true);
    assert.equal(passesLuhn("4111111111111112"), false);
  });
});
