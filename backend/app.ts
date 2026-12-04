import express, { Request, Response, NextFunction } from "express";
import { FarmaciaService } from "./src/services/FarmaciaService";
import { StateStore } from "./src/services/StateStore";

export const farmaciaService = new FarmaciaService();
export const stateStore = new StateStore();

let localTypeOrmConnected = false;

export function setLocalTypeOrmConnected(connected: boolean) {
  localTypeOrmConnected = connected;
}

const app = express();

// Middleware de CORS + Private Network Access para permitir peticiones desde localhost y Vercel
app.use((req: Request, res: Response, next: NextFunction) => {
  const origin = req.headers.origin;
  res.header("Access-Control-Allow-Origin", origin || "*");
  if (origin) {
    res.header("Vary", "Origin");
  }
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  res.header(
    "Access-Control-Allow-Headers",
    (req.headers["access-control-request-headers"] as string) ||
      "Origin, X-Requested-With, Content-Type, Accept, Authorization"
  );
  res.header("Access-Control-Allow-Private-Network", "true");
  if (req.method === "OPTIONS") {
    res.sendStatus(204);
    return;
  }
  next();
});

app.use(express.json());

// Sincroniza estado desde PostgreSQL (Vercel/Neon) antes de cada petición a /api/*
app.use("/api", async (_req: Request, _res: Response, next: NextFunction) => {
  await stateStore.syncFromDb(farmaciaService);
  next();
});

function getModoPersistencia(): string {
  if (stateStore.isConnected()) return "PostgreSQL (Vercel / Neon)";
  if (localTypeOrmConnected) return "PostgreSQL (TypeORM)";
  return "En memoria (Demo Standalone)";
}

// Estado del sistema
app.get("/api/status", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    mensaje: "Servidor de Farmacia Comunitaria de Peñalolén activo",
    modoPersistencia: getModoPersistencia(),
    timestamp: new Date().toISOString(),
    historiasSoportadas: ["HU-01 (Must)", "HU-02 (Must)", "HU-03 (Must)", "HU-04 (Must)"],
  });
});

// HU-01: Buscador de medicamentos por nombre, principio activo, código o categoría
app.get("/api/productos", (req: Request, res: Response) => {
  const query = req.query.q as string | undefined;
  const categoria = req.query.categoria as string | undefined;
  const resultados = farmaciaService.buscarMedicamentos(query, categoria);
  res.json(resultados);
});

app.get("/api/productos/:id", (req: Request, res: Response) => {
  const id = parseInt(String(req.params.id), 10);
  const prod = farmaciaService.obtenerProductoPorId(id);
  if (!prod) {
    res.status(404).json({ error: "Producto no encontrado" });
    return;
  }
  res.json(prod);
});

// Crear nuevo medicamento (Químico Farmacéutico)
app.post("/api/productos", async (req: Request, res: Response) => {
  try {
    const { nombre, principioActivo, presentacion } = req.body;
    if (!nombre || !principioActivo || !presentacion) {
      res.status(400).json({ error: "Nombre, principio activo y presentación son requeridos." });
      return;
    }
    const nuevo = farmaciaService.crearProducto(req.body);
    await stateStore.saveToDb(farmaciaService);
    res.status(201).json(nuevo);
  } catch (error: any) {
    res.status(400).json({ error: error.message || "Error al crear producto." });
  }
});

// Editar medicamento existente (Químico Farmacéutico)
app.put("/api/productos/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(String(req.params.id), 10);
    const actualizado = farmaciaService.actualizarProducto(id, req.body);
    if (!actualizado) {
      res.status(404).json({ error: "Producto no encontrado." });
      return;
    }
    await stateStore.saveToDb(farmaciaService);
    res.json(actualizado);
  } catch (error: any) {
    res.status(400).json({ error: error.message || "Error al actualizar producto." });
  }
});

// Importar planilla CSV de inventario y lotes
app.post("/api/productos/importar-csv", async (req: Request, res: Response) => {
  try {
    const { registros } = req.body;
    if (!registros || !Array.isArray(registros)) {
      res.status(400).json({ error: "Se requiere un arreglo de registros para importar." });
      return;
    }
    const resultado = farmaciaService.importarLotesCSV(registros);
    await stateStore.saveToDb(farmaciaService);
    res.json({
      exito: true,
      mensaje: `Planilla procesada con éxito: ${resultado.agregados} medicamentos agregados, ${resultado.actualizados} actualizados.`,
      ...resultado,
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || "Error al importar planilla CSV." });
  }
});

// HU-03: Consulta de inventario por lotes y estado FEFO para Químico Farmacéutico
app.get("/api/lotes", (_req: Request, res: Response) => {
  const lotes = farmaciaService.obtenerInventarioLotes();
  res.json(lotes);
});

// HU-02: Confirmar pedido con simulación de pago (Aprobado / Rechazado) y descuento FEFO
app.post("/api/pedidos/simular", async (req: Request, res: Response) => {
  try {
    const { items, resultadoSimulado, tipoEntrega, datosDespacho, recetaAdjunta } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: "Debe incluir al menos un producto en el pedido." });
      return;
    }

    if (!resultadoSimulado || (resultadoSimulado !== "APROBADO" && resultadoSimulado !== "RECHAZADO")) {
      res.status(400).json({ error: "resultadoSimulado debe ser 'APROBADO' o 'RECHAZADO'." });
      return;
    }

    const resultado = farmaciaService.simularPedido({
      items,
      resultadoSimulado,
      tipoEntrega: tipoEntrega || "RETIRO",
      datosDespacho,
      recetaAdjunta,
    });

    await stateStore.saveToDb(farmaciaService);
    res.json(resultado);
  } catch (error: any) {
    res.status(400).json({
      exito: false,
      error: error.message || "Error al procesar el pedido.",
    });
  }
});

// Listar pedidos realizados
app.get("/api/pedidos", (_req: Request, res: Response) => {
  res.json(farmaciaService.obtenerPedidos());
});

// Listar despachos a domicilio activos (para repartidores y administradores)
app.get("/api/despachos", (_req: Request, res: Response) => {
  res.json(farmaciaService.obtenerDespachos());
});

// Buscar pedidos por RUT del vecino
app.get("/api/pedidos/rut/:rut", (req: Request, res: Response) => {
  const pedidos = farmaciaService.obtenerPedidosPorRut(String(req.params.rut));
  res.json(pedidos);
});

// Actualizar estado de despacho (HU-04: 'EN_PREPARACION' -> 'EN_RUTA' -> 'ENTREGADO')
app.patch("/api/pedidos/:folio/estado", async (req: Request, res: Response) => {
  const { estadoDespacho, repartidor } = req.body;
  if (!estadoDespacho || !["EN_PREPARACION", "EN_RUTA", "ENTREGADO"].includes(estadoDespacho)) {
    res.status(400).json({ error: "estadoDespacho debe ser 'EN_PREPARACION', 'EN_RUTA' o 'ENTREGADO'." });
    return;
  }
  const folio = String(req.params.folio);
  const actualizado = farmaciaService.actualizarEstadoDespacho(folio, estadoDespacho, repartidor);
  if (!actualizado) {
    res.status(404).json({ error: "Pedido no encontrado." });
    return;
  }
  await stateStore.saveToDb(farmaciaService);
  res.json({
    exito: true,
    mensaje: `Estado de despacho del pedido ${folio} actualizado a ${estadoDespacho}.`,
    pedido: actualizado,
  });
});

// Buscar pedido por folio
app.get("/api/pedidos/:folio", (req: Request, res: Response) => {
  const pedido = farmaciaService.obtenerPedidoPorFolio(String(req.params.folio));
  if (!pedido) {
    res.status(404).json({ error: "Pedido no encontrado." });
    return;
  }
  res.json(pedido);
});

// HU-03: Gestión de Recetas Médicas para Químico Farmacéutico
app.get("/api/recetas", (_req: Request, res: Response) => {
  res.json(farmaciaService.obtenerRecetas());
});

app.patch("/api/recetas/:id/validar", async (req: Request, res: Response) => {
  const id = parseInt(String(req.params.id), 10);
  const { estado, quimico, observaciones } = req.body;
  if (!estado || !["APROBADA", "RECHAZADA", "PENDIENTE"].includes(estado)) {
    res.status(400).json({ error: "El estado debe ser 'APROBADA', 'RECHAZADA' o 'PENDIENTE'." });
    return;
  }
  const receta = farmaciaService.validarReceta(
    id,
    estado,
    quimico || "Dra. Marcela Paz • QF Reg. 4821",
    observaciones
  );
  if (!receta) {
    res.status(404).json({ error: "Receta no encontrada." });
    return;
  }
  await stateStore.saveToDb(farmaciaService);
  res.json({
    exito: true,
    mensaje: `Receta ${receta.folio} ha sido ${estado === "APROBADA" ? "aprobada" : "rechazada"}.`,
    receta,
  });
});

// HU-03: Fraccionar lote en Dead Zone (< 3 meses)
app.patch("/api/lotes/:id/fraccionar", async (req: Request, res: Response) => {
  const id = parseInt(String(req.params.id), 10);
  const resultado = farmaciaService.fraccionarLote(id);
  if (!resultado.exito) {
    res.status(404).json(resultado);
    return;
  }
  await stateStore.saveToDb(farmaciaService);
  res.json(resultado);
});

// Endpoint para reiniciar datos de la demo para repetir las pruebas P-01 a P-04
app.post("/api/demo/reset", async (_req: Request, res: Response) => {
  farmaciaService.resetSeedData();
  await stateStore.saveToDb(farmaciaService);
  res.json({
    mensaje:
      "Datos de demo reiniciados con éxito. Stock de prueba restaurado a 10 unidades (6 en lote próximo a vencer, 4 en segundo lote, 5 en lote vencido).",
    productos: farmaciaService.buscarMedicamentos(),
  });
});

app.get("/", (_req: Request, res: Response) => {
  res.send(`
    <html>
      <head><title>Backend Farmacia Comunitaria</title></head>
      <body style="font-family: sans-serif; padding: 2rem; max-width: 800px; margin: auto;">
        <h1 style="color: #065f46;">Backend Farmacia Comunitaria de Peñalolén</h1>
        <p>API Node.js + Express funcionando correctamente.</p>
        <p><strong>Modo:</strong> ${getModoPersistencia()}</p>
        <h3>Endpoints principales:</h3>
        <ul>
          <li><a href="/api/status">GET /api/status</a> - Estado del servicio</li>
          <li><a href="/api/productos">GET /api/productos</a> - Catálogo y buscador (HU-01)</li>
          <li><a href="/api/lotes">GET /api/lotes</a> - Inventario y lotes FEFO (HU-03)</li>
          <li><a href="/api/pedidos">GET /api/pedidos</a> - Pedidos simulados (HU-02)</li>
        </ul>
      </body>
    </html>
  `);
});

export default app;
