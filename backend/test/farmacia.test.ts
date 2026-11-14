import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { FarmaciaService } from "../src/services/FarmaciaService";

describe("Farmacias Comunitarias Peñalolén - Suite de Pruebas Automatizadas", () => {
  let service: FarmaciaService;

  beforeEach(() => {
    service = new FarmaciaService();
  });

  describe("HU-01: Consulta de Medicamentos y Disponibilidad", () => {
    it("P-01 · Debe consultar producto con stock y mostrar presentación, precio y disponibilidad", () => {
      const resultados = service.buscarMedicamentos("Paracetamol");
      assert.ok(resultados.length > 0, "Debe encontrar al menos un medicamento");
      
      const prod = resultados[0];
      assert.strictEqual(prod.id, 1);
      assert.strictEqual(prod.precio, 2500);
      assert.strictEqual(prod.stockDisponible, 10);
      assert.strictEqual(prod.agotado, false);
      assert.ok(prod.presentacion.includes("comprimidos"));
    });

    it("P-01 (variación) · Debe identificar producto con stock cero como Agotado", () => {
      const resultados = service.buscarMedicamentos("Ibuprofeno");
      assert.ok(resultados.length > 0);
      
      const prodAgotado = resultados[0];
      assert.strictEqual(prodAgotado.stockDisponible, 0);
      assert.strictEqual(prodAgotado.agotado, true);
    });
  });

  describe("HU-02: Carrito y Simulación de Pago", () => {
    it("P-02 · Dado un carrito válido con stock 10, cuando se aprueba el pago simulado por 1 unidad, genera folio y restan 9 unidades", () => {
      const antes = service.obtenerProductoPorId(1);
      assert.strictEqual(antes?.stockDisponible, 10);

      const resultado = service.simularPedido({
        items: [{ productoId: 1, cantidad: 1 }],
        resultadoSimulado: "APROBADO",
        tipoEntrega: "DESPACHO",
        datosDespacho: {
          direccion: "Diagonal Las Torres 1234",
          sector: "alto",
        },
      });

      assert.strictEqual(resultado.exito, true);
      assert.ok(resultado.folio, "Debe generar un folio de compra");
      assert.strictEqual(resultado.pedido?.estado, "CONFIRMADO");

      const despues = service.obtenerProductoPorId(1);
      assert.strictEqual(despues?.stockDisponible, 9, "El stock disponible debe rebajarse de 10 a 9 unidades");
    });

    it("P-03 · Dado un carrito con stock 10, cuando se simula un pago rechazado, el stock se conserva en 10", () => {
      const antes = service.obtenerProductoPorId(1);
      assert.strictEqual(antes?.stockDisponible, 10);

      const resultado = service.simularPedido({
        items: [{ productoId: 1, cantidad: 1 }],
        resultadoSimulado: "RECHAZADO",
        tipoEntrega: "RETIRO",
      });

      assert.strictEqual(resultado.exito, false);
      assert.ok(resultado.mensaje?.includes("rechazado"));

      const despues = service.obtenerProductoPorId(1);
      assert.strictEqual(despues?.stockDisponible, 10, "El stock no debe modificarse ante rechazo de pago");
    });
  });

  describe("HU-03: Control de Inventario con Criterio FEFO (First Expire, First Out)", () => {
    it("P-04 · Descuenta del lote elegible con vencimiento más próximo y excluye lotes vencidos", () => {
      const lotesAntes = service.obtenerInventarioLotes().filter(l => l.productoId === 1);
      const loteVencido = lotesAntes.find(l => l.codigoLote === "LOTE-2025-V");
      const loteFefoProximo = lotesAntes.find(l => l.codigoLote === "LOTE-2026-A");
      
      assert.ok(loteVencido?.vencido, "El lote LOTE-2025-V debe figurar como vencido");
      assert.ok(loteFefoProximo?.esProximoAVencer, "El lote LOTE-2026-A debe ser la prioridad #1 FEFO");
      assert.strictEqual(loteFefoProximo?.cantidad, 6);

      const resultado = service.simularPedido({
        items: [{ productoId: 1, cantidad: 1 }],
        resultadoSimulado: "APROBADO",
      });

      assert.strictEqual(resultado.exito, true);
      assert.ok(resultado.deduccionesFEFO && resultado.deduccionesFEFO.length > 0);
      assert.strictEqual(resultado.deduccionesFEFO[0].loteCodigo, "LOTE-2026-A", "Debe descontar exclusivamente del lote próximo a vencer");

      const lotesDespues = service.obtenerInventarioLotes().filter(l => l.productoId === 1);
      const loteFefoDespues = lotesDespues.find(l => l.codigoLote === "LOTE-2026-A");
      assert.strictEqual(loteFefoDespues?.cantidad, 5, "Restan 5 unidades en el lote FEFO prioritario");
      
      const loteVencidoDespues = lotesDespues.find(l => l.codigoLote === "LOTE-2025-V");
      assert.strictEqual(loteVencidoDespues?.cantidad, 5, "El lote vencido debe permanecer intacto sin vender (5 unidades)");
    });
  });

  describe("HU-04: Gestión y Ciclo de Reparto Comunal (Delivery)", () => {
    it("P-05 · Cambia un pedido desde EN_PREPARACION a EN_RUTA y luego a ENTREGADO con trazabilidad de repartidor", () => {
      const despacho = service.actualizarEstadoDespacho(
        "DEMO-001",
        "EN_RUTA",
        "Carlos Muñoz • Furgón Comunal #3",
        "16:30 - 18:00 hrs"
      );
      assert.ok(despacho, "Debe actualizar despacho existente");
      assert.strictEqual(despacho?.estadoDespacho, "EN_RUTA");
      assert.strictEqual(despacho?.repartidor, "Carlos Muñoz • Furgón Comunal #3");

      const entregado = service.actualizarEstadoDespacho(
        "DEMO-001",
        "ENTREGADO"
      );
      assert.strictEqual(entregado?.estadoDespacho, "ENTREGADO");
    });
  });
});
