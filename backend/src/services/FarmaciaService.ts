export interface ProductoData {
  id: number;
  codigo: string;
  nombre: string;
  principioActivo: string;
  presentacion: string;
  precio: number;
  requiereReceta: boolean;
  categoria: string;
  ventas: number;
  descripcion: string;
  lotes: LoteData[];
}

export interface LoteData {
  id: number;
  codigoLote: string;
  cantidad: number;
  fechaVencimiento: string; // YYYY-MM-DD
  productoId: number;
}

export interface PedidoData {
  id: number;
  folio: string;
  fecha: string;
  total: number;
  estado: "CONFIRMADO" | "RECHAZADO" | "PENDIENTE";
  estadoDespacho?: "EN_PREPARACION" | "EN_RUTA" | "ENTREGADO";
  repartidor?: string;
  horaEstimada?: string;
  rutCliente?: string;
  nombreCliente?: string;
  metodoPago: string;
  tipoEntrega: "RETIRO" | "DESPACHO";
  datosDespacho?: {
    direccion?: string;
    sector?: string;
    indicaciones?: string;
    rut?: string;
    nombre?: string;
  };
  items: {
    productoId: number;
    nombre: string;
    cantidad: number;
    precioUnitario: number;
    subtotal: number;
    lotesDeducidos?: { loteCodigo: string; cantidad: number }[];
  }[];
}

export class FarmaciaService {
  private productos: ProductoData[] = [];
  private pedidos: PedidoData[] = [];
  private nextFolioNumber: number = 1;

  constructor() {
    this.resetSeedData();
  }

  public resetSeedData() {
    this.nextFolioNumber = 2;
    this.pedidos = [
      {
        id: 1001,
        folio: "DEMO-001",
        fecha: new Date().toISOString(),
        total: 2500,
        estado: "CONFIRMADO",
        estadoDespacho: "EN_RUTA",
        repartidor: "Carlos Muñoz • Furgón Comunal Peñalolén #3",
        horaEstimada: "15:45 hrs (Hoy)",
        rutCliente: "11.111.111-1",
        nombreCliente: "Juan Pérez González",
        metodoPago: "SIMULADO_APROBADO",
        tipoEntrega: "DESPACHO",
        datosDespacho: {
          direccion: "Diagonal Las Torres 1234",
          sector: "alto",
          indicaciones: "Timbre 4B, dejar en conserjería si no contesta",
          rut: "11.111.111-1",
          nombre: "Juan Pérez González",
        },
        items: [
          {
            productoId: 1,
            nombre: "Producto de prueba A (Paracetamol)",
            cantidad: 1,
            precioUnitario: 2500,
            subtotal: 2500,
            lotesDeducidos: [{ loteCodigo: "LOTE-2026-A", cantidad: 1 }],
          },
        ],
      },
    ];

    this.productos = [
      {
        id: 1,
        codigo: "MED-001",
        nombre: "Producto de prueba A (Paracetamol)",
        principioActivo: "Paracetamol 500mg",
        presentacion: "Caja 16 comprimidos",
        precio: 2500,
        requiereReceta: false,
        categoria: "Analgésicos",
        ventas: 3420,
        descripcion: "Analgésico y antipirético indicado para el alivio de dolores de cabeza, musculares, articulares y cuadros febriles comunes. Medicamento de alta rotación comunitaria.",
        lotes: [
          {
            id: 101,
            codigoLote: "LOTE-2026-A",
            cantidad: 6,
            fechaVencimiento: "2026-11-30", // Elegible, vence antes (FEFO #1)
            productoId: 1,
          },
          {
            id: 102,
            codigoLote: "LOTE-2027-B",
            cantidad: 4,
            fechaVencimiento: "2027-08-15", // Elegible, vence después (FEFO #2)
            productoId: 1,
          },
          {
            id: 103,
            codigoLote: "LOTE-2025-V",
            cantidad: 5,
            fechaVencimiento: "2025-05-10", // VENCIDO -> Excluido de venta según HU-03
            productoId: 1,
          },
        ],
      },
      {
        id: 2,
        codigo: "MED-002",
        nombre: "Ibuprofeno 400mg (Agotado)",
        principioActivo: "Ibuprofeno",
        presentacion: "Caja 20 comprimidos",
        precio: 1800,
        requiereReceta: false,
        categoria: "Analgésicos",
        ventas: 2890,
        descripcion: "Antiinflamatorio no esteroideo (AINE) con acción analgésica y antipirética. En proceso de reposición de stock en bodega municipal.",
        lotes: [
          {
            id: 201,
            codigoLote: "LOTE-IBU-AGOTADO",
            cantidad: 0,
            fechaVencimiento: "2027-01-01",
            productoId: 2,
          },
        ],
      },
      {
        id: 3,
        codigo: "MED-003",
        nombre: "Amoxicilina 500mg",
        principioActivo: "Amoxicilina",
        presentacion: "Frasco suspensión 100ml",
        precio: 3200,
        requiereReceta: true,
        categoria: "Antibióticos",
        ventas: 1940,
        descripcion: "Antibiótico bactericida de amplio espectro perteneciente al grupo de las penicilinas. Requiere validación de receta médica vigente antes de la entrega.",
        lotes: [
          {
            id: 301,
            codigoLote: "LOTE-AMX-2027",
            cantidad: 8,
            fechaVencimiento: "2027-04-20",
            productoId: 3,
          },
        ],
      },
      {
        id: 4,
        codigo: "MED-004",
        nombre: "Losartán 50mg",
        principioActivo: "Losartán Potásico",
        presentacion: "Caja 30 comprimidos",
        precio: 1500,
        requiereReceta: false,
        categoria: "Cardiovascular",
        ventas: 2650,
        descripcion: "Antihipertensivo antagonista de los receptores de angiotensina II. Utilizado para el control crónico de la presión arterial en vecinos inscritos.",
        lotes: [
          {
            id: 401,
            codigoLote: "LOTE-LOS-2026",
            cantidad: 15,
            fechaVencimiento: "2026-12-31",
            productoId: 4,
          },
        ],
      },
      {
        id: 5,
        codigo: "MED-005",
        nombre: "Metformina 850mg",
        principioActivo: "Metformina Clorhidrato",
        presentacion: "Caja 60 comprimidos",
        precio: 2100,
        requiereReceta: false,
        categoria: "Crónicos",
        ventas: 3100,
        descripcion: "Hipoglucemiante oral para el tratamiento y control de la diabetes mellitus tipo 2. Programa de apoyo crónico comunal Peñalolén.",
        lotes: [
          {
            id: 501,
            codigoLote: "LOTE-MET-2027",
            cantidad: 20,
            fechaVencimiento: "2027-05-15",
            productoId: 5,
          },
        ],
      },
      {
        id: 6,
        codigo: "MED-006",
        nombre: "Salbutamol Aerosol 100mcg",
        principioActivo: "Salbutamol",
        presentacion: "Inhalador 200 dosis",
        precio: 2800,
        requiereReceta: true,
        categoria: "Respiratorio",
        ventas: 2310,
        descripcion: "Broncodilatador de acción rápida para el alivio de espasmos bronquiales en asma y enfermedades pulmonares obstructivas crónicas.",
        lotes: [
          {
            id: 601,
            codigoLote: "LOTE-SAL-2026",
            cantidad: 12,
            fechaVencimiento: "2026-10-15",
            productoId: 6,
          },
        ],
      },
      {
        id: 7,
        codigo: "MED-007",
        nombre: "Omeprazol 20mg",
        principioActivo: "Omeprazol",
        presentacion: "Caja 30 cápsulas",
        precio: 1400,
        requiereReceta: false,
        categoria: "Digestivo",
        ventas: 2780,
        descripcion: "Inhibidor de la bomba de protones que reduce la secreción ácida gástrica. Tratamiento para gastritis, reflujo y protección gástrica.",
        lotes: [
          {
            id: 701,
            codigoLote: "LOTE-OME-2027",
            cantidad: 18,
            fechaVencimiento: "2027-09-01",
            productoId: 7,
          },
        ],
      },
      {
        id: 8,
        codigo: "MED-008",
        nombre: "Loratadina 10mg",
        principioActivo: "Loratadina",
        presentacion: "Caja 30 comprimidos",
        precio: 1200,
        requiereReceta: false,
        categoria: "Respiratorio",
        ventas: 1650,
        descripcion: "Antihistamínico antialérgico de segunda generación que no produce somnolencia. Alivio para rinitis alérgica y urticaria.",
        lotes: [
          {
            id: 801,
            codigoLote: "LOTE-LOR-2027",
            cantidad: 25,
            fechaVencimiento: "2027-11-20",
            productoId: 8,
          },
        ],
      },
      {
        id: 9,
        codigo: "MED-009",
        nombre: "Paracetamol Infantil Jarabe",
        principioActivo: "Paracetamol 120mg/5ml",
        presentacion: "Frasco jarabe 100ml",
        precio: 1900,
        requiereReceta: false,
        categoria: "Infantil",
        ventas: 1820,
        descripcion: "Solución pediátrica con sabor agradable formulada especialmente para el control seguro de fiebre y malestar en niños.",
        lotes: [
          {
            id: 901,
            codigoLote: "LOTE-PARINF-2027",
            cantidad: 14,
            fechaVencimiento: "2027-03-30",
            productoId: 9,
          },
        ],
      },
    ];
  }

  // Verifica si un lote está vencido respecto al día de hoy
  private esLoteVencido(fechaVencimiento: string): boolean {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const fVenc = new Date(fechaVencimiento);
    fVenc.setHours(0, 0, 0, 0);
    return fVenc < hoy;
  }

  // Calcula stock disponible elegible (excluye lotes vencidos)
  public calcularStockElegible(producto: ProductoData): number {
    return producto.lotes
      .filter((l) => !this.esLoteVencido(l.fechaVencimiento))
      .reduce((sum, l) => sum + l.cantidad, 0);
  }

  // HU-01: Búsqueda de medicamentos con filtro de texto, categoría y ordenado por ventas (más vendidos primero)
  public buscarMedicamentos(filtro?: string, categoria?: string) {
    let list = [...this.productos];

    if (categoria && categoria.trim() !== "" && categoria.toLowerCase() !== "todas") {
      list = list.filter((p) => p.categoria.toLowerCase() === categoria.toLowerCase());
    }

    if (filtro && filtro.trim() !== "") {
      const q = filtro.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.nombre.toLowerCase().includes(q) ||
          p.principioActivo.toLowerCase().includes(q) ||
          p.codigo.toLowerCase().includes(q) ||
          p.categoria.toLowerCase().includes(q)
      );
    }

    // Ordenar de más vendidos a menos vendidos por defecto (requerimiento del usuario)
    list.sort((a, b) => b.ventas - a.ventas);

    return list.map((p) => {
      const stockDisponible = this.calcularStockElegible(p);
      return {
        id: p.id,
        codigo: p.codigo,
        nombre: p.nombre,
        principioActivo: p.principioActivo,
        presentacion: p.presentacion,
        precio: p.precio,
        requiereReceta: p.requiereReceta,
        categoria: p.categoria,
        ventas: p.ventas,
        descripcion: p.descripcion,
        stockDisponible,
        agotado: stockDisponible === 0,
        lotesTotal: p.lotes.length,
      };
    });
  }

  public obtenerProductoPorId(id: number) {
    const p = this.productos.find((prod) => prod.id === id);
    if (!p) return null;
    const stockDisponible = this.calcularStockElegible(p);
    return {
      ...p,
      stockDisponible,
      agotado: stockDisponible === 0,
    };
  }

  // HU-03: Visualización de lotes e inventario con lógica FEFO y estado de vencimiento
  public obtenerInventarioLotes() {
    const lotesDetalle: any[] = [];
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);

    for (const prod of this.productos) {
      // Ordenar lotes del producto por fecha de vencimiento ASC (FEFO)
      const lotesOrdenados = [...prod.lotes].sort(
        (a, b) => new Date(a.fechaVencimiento).getTime() - new Date(b.fechaVencimiento).getTime()
      );

      let primerElegibleIdentificado = false;

      for (const lote of lotesOrdenados) {
        const fVenc = new Date(lote.fechaVencimiento);
        fVenc.setHours(0, 0, 0, 0);
        const vencido = fVenc < hoy;
        const diasRestantes = Math.ceil((fVenc.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));

        let prioridadFefo = "No elegible";
        let esProximoAVencer = false;

        if (!vencido && lote.cantidad > 0) {
          if (!primerElegibleIdentificado) {
            esProximoAVencer = true;
            prioridadFefo = "Prioridad #1 (FEFO - Próximo a salir)";
            primerElegibleIdentificado = true;
          } else {
            prioridadFefo = "Elegible siguiente";
          }
        } else if (vencido) {
          prioridadFefo = "VENCIDO (Excluido de venta)";
        } else if (lote.cantidad === 0) {
          prioridadFefo = "Sin unidades";
        }

        lotesDetalle.push({
          loteId: lote.id,
          codigoLote: lote.codigoLote,
          productoId: prod.id,
          productoNombre: prod.nombre,
          principioActivo: prod.principioActivo,
          categoria: prod.categoria,
          cantidad: lote.cantidad,
          fechaVencimiento: lote.fechaVencimiento,
          vencido,
          diasRestantes,
          esProximoAVencer,
          prioridadFefo,
          elegibleParaVenta: !vencido && lote.cantidad > 0,
        });
      }
    }

    return lotesDetalle;
  }

  // HU-02: Confirmar pedido con simulación de pago y rebaja FEFO
  public simularPedido(params: {
    items: { productoId: number; cantidad: number }[];
    resultadoSimulado: "APROBADO" | "RECHAZADO";
    tipoEntrega?: "RETIRO" | "DESPACHO";
    datosDespacho?: any;
  }) {
    const { items, resultadoSimulado, tipoEntrega = "RETIRO", datosDespacho } = params;

    if (!items || items.length === 0) {
      throw new Error("El carrito no contiene productos.");
    }

    // 1. Validar productos y calcular totales
    let total = 0;
    const itemsProcesados: any[] = [];

    for (const item of items) {
      const prod = this.productos.find((p) => p.id === item.productoId);
      if (!prod) {
        throw new Error(`Producto con ID ${item.productoId} no encontrado.`);
      }

      if (item.cantidad <= 0) {
        throw new Error(`Cantidad inválida para ${prod.nombre}.`);
      }

      const stockDisponible = this.calcularStockElegible(prod);
      if (item.cantidad > stockDisponible) {
        throw new Error(
          `Stock insuficiente para ${prod.nombre}. Solicitado: ${item.cantidad}, Disponible elegible: ${stockDisponible}.`
        );
      }

      const subtotal = prod.precio * item.cantidad;
      total += subtotal;

      itemsProcesados.push({
        productoId: prod.id,
        nombre: prod.nombre,
        cantidad: item.cantidad,
        precioUnitario: prod.precio,
        subtotal,
        productoRef: prod,
      });
    }

    // 2. Si el pago simulado fue RECHAZADO (P-03):
    if (resultadoSimulado === "RECHAZADO") {
      const pedidoRechazado: PedidoData = {
        id: Date.now(),
        folio: "RECHAZADO-" + Math.floor(1000 + Math.random() * 9000),
        fecha: new Date().toISOString(),
        total,
        estado: "RECHAZADO",
        metodoPago: "SIMULADO_RECHAZADO",
        tipoEntrega,
        datosDespacho,
        items: itemsProcesados.map((it) => ({
          productoId: it.productoId,
          nombre: it.nombre,
          cantidad: it.cantidad,
          precioUnitario: it.precioUnitario,
          subtotal: it.subtotal,
        })),
      };

      this.pedidos.unshift(pedidoRechazado);

      return {
        exito: false,
        estado: "RECHAZADO",
        folio: null,
        total,
        mensaje: "Pago simulado rechazado: Transacción denegada por entidad bancaria de prueba. El stock no ha sido modificado y se conserva el carrito.",
        items: itemsProcesados.map((it) => ({
          productoId: it.productoId,
          nombre: it.nombre,
          cantidad: it.cantidad,
          stockActual: this.calcularStockElegible(it.productoRef),
        })),
      };
    }

    // 3. Si el pago simulado fue APROBADO (P-02 / P-04):
    const folio = `DEMO-${String(this.nextFolioNumber).padStart(3, "0")}`;
    this.nextFolioNumber++;

    const deduccionesRealizadas: any[] = [];

    // Descontar inventario aplicando FEFO estrictamente sobre lotes NO vencidos
    for (const item of itemsProcesados) {
      let cantidadPorDescontar = item.cantidad;
      const lotesAfectadosDelItem: { loteCodigo: string; cantidad: number }[] = [];

      const lotesElegibles = item.productoRef.lotes
        .filter((l: LoteData) => !this.esLoteVencido(l.fechaVencimiento) && l.cantidad > 0)
        .sort((a: LoteData, b: LoteData) => new Date(a.fechaVencimiento).getTime() - new Date(b.fechaVencimiento).getTime());

      for (const lote of lotesElegibles) {
        if (cantidadPorDescontar <= 0) break;

        const aDescontar = Math.min(lote.cantidad, cantidadPorDescontar);
        lote.cantidad -= aDescontar;
        cantidadPorDescontar -= aDescontar;

        lotesAfectadosDelItem.push({
          loteCodigo: lote.codigoLote,
          cantidad: aDescontar,
        });

        deduccionesRealizadas.push({
          producto: item.nombre,
          loteCodigo: lote.codigoLote,
          cantidadDescontada: aDescontar,
          unidadesRestantesEnLote: lote.cantidad,
          fechaVencimiento: lote.fechaVencimiento,
        });
      }

      // Incrementar ventas
      item.productoRef.ventas += item.cantidad;
      item.lotesDeducidos = lotesAfectadosDelItem;
    }

    const nuevoPedido: PedidoData = {
      id: Date.now(),
      folio,
      fecha: new Date().toISOString(),
      total,
      estado: "CONFIRMADO",
      metodoPago: "SIMULADO_APROBADO",
      tipoEntrega,
      estadoDespacho: tipoEntrega === "DESPACHO" ? "EN_PREPARACION" : undefined,
      repartidor: tipoEntrega === "DESPACHO" ? "Equipo Despacho Comunal Peñalolén" : undefined,
      horaEstimada: tipoEntrega === "DESPACHO" ? "Hoy entre 16:00 y 18:30 hrs" : undefined,
      rutCliente: datosDespacho?.rut || "11.111.111-1",
      nombreCliente: datosDespacho?.nombre || "Juan Pérez González",
      datosDespacho,
      items: itemsProcesados.map((it) => ({
        productoId: it.productoId,
        nombre: it.nombre,
        cantidad: it.cantidad,
        precioUnitario: it.precioUnitario,
        subtotal: it.subtotal,
        lotesDeducidos: it.lotesDeducidos,
      })),
    };

    this.pedidos.unshift(nuevoPedido);

    return {
      exito: true,
      estado: "CONFIRMADO",
      folio,
      total,
      fecha: nuevoPedido.fecha,
      mensaje: `¡Pago simulado aprobado! Se generó el pedido con folio ${folio}. Existencias actualizadas con criterio FEFO.`,
      deduccionesFEFO: deduccionesRealizadas,
      pedido: nuevoPedido,
      productosActualizados: itemsProcesados.map((it) => ({
        productoId: it.productoId,
        nombre: it.nombre,
        nuevoStockDisponible: this.calcularStockElegible(it.productoRef),
      })),
    };
  }

  public actualizarEstadoDespacho(
    folio: string,
    nuevoEstado: "EN_PREPARACION" | "EN_RUTA" | "ENTREGADO",
    repartidor?: string
  ): PedidoData | null {
    const pedido = this.pedidos.find((p) => p.folio === folio);
    if (!pedido) return null;

    pedido.estadoDespacho = nuevoEstado;
    if (repartidor) pedido.repartidor = repartidor;
    if (nuevoEstado === "EN_RUTA" && !pedido.repartidor) {
      pedido.repartidor = "Carlos Muñoz • Furgón Comunal Peñalolén #3";
    }
    return pedido;
  }

  public obtenerDespachos(): PedidoData[] {
    return this.pedidos.filter((p) => p.tipoEntrega === "DESPACHO" && p.estado === "CONFIRMADO");
  }

  public obtenerPedidosPorRut(rut: string): PedidoData[] {
    const cleanRut = rut.replace(/[\.\-]/g, "").toLowerCase();
    return this.pedidos.filter((p) => {
      const pedidoRut = (p.rutCliente || "").replace(/[\.\-]/g, "").toLowerCase();
      return pedidoRut === cleanRut;
    });
  }

  public obtenerPedidos() {
    return this.pedidos;
  }

  public obtenerPedidoPorFolio(folio: string) {
    return this.pedidos.find((p) => p.folio === folio) || null;
  }
}
