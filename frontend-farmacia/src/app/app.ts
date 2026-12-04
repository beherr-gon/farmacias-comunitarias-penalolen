import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface Producto {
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
  stockDisponible: number;
  agotado: boolean;
  lotesTotal: number;
}

export interface CartItem {
  producto: Producto;
  cantidad: number;
}

export interface LoteInventario {
  loteId: number;
  codigoLote: string;
  productoId: number;
  productoNombre: string;
  principioActivo: string;
  categoria: string;
  cantidad: number;
  fechaVencimiento: string;
  vencido: boolean;
  diasRestantes: number;
  esProximoAVencer: boolean;
  prioridadFefo: string;
  elegibleParaVenta: boolean;
}

export interface PedidoConfirmado {
  folio: string;
  fecha: string;
  total: number;
  estado: string;
  mensaje: string;
  deduccionesFEFO?: {
    producto: string;
    loteCodigo: string;
    cantidadDescontada: number;
    unidadesRestantesEnLote: number;
    fechaVencimiento: string;
  }[];
}

// Datos semilla síncronos iniciales para renderizado inmediato
const PRODUCTOS_INICIALES: Producto[] = [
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
    descripcion: "Analgésico y antipirético de uso común para aliviar dolores de cabeza, dolores musculares y reducir la fiebre. Formulado bajo estándares del Ministerio de Salud para la red comunal de Peñalolén.",
    stockDisponible: 10,
    agotado: false,
    lotesTotal: 3,
  },
  {
    id: 2,
    codigo: "MED-002",
    nombre: "Ibuprofeno 400mg Forte (Agotado)",
    principioActivo: "Ibuprofeno",
    presentacion: "Caja 20 comprimidos",
    precio: 1800,
    requiereReceta: false,
    categoria: "Analgésicos",
    ventas: 2890,
    descripcion: "Antiinflamatorio no esteroideo (AINE) con acción analgésica y antipirética para dolores de intensidad moderada. Actualmente en proceso de reposición en bodega comunal.",
    stockDisponible: 0,
    agotado: true,
    lotesTotal: 1,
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
    descripcion: "Hipoglucemiante oral para el tratamiento y control de la diabetes mellitus tipo 2 en adultos y adultos mayores inscritos en la red de Peñalolén.",
    stockDisponible: 20,
    agotado: false,
    lotesTotal: 1,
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
    descripcion: "Inhibidor de la bomba de protones para la reducción de ácido gástrico, reflujo gastroesofágico y úlceras duodenales.",
    stockDisponible: 18,
    agotado: false,
    lotesTotal: 1,
  },
  {
    id: 4,
    codigo: "MED-004",
    nombre: "Losartán Potásico 50mg",
    principioActivo: "Losartán",
    presentacion: "Caja 30 comprimidos",
    precio: 1500,
    requiereReceta: false,
    categoria: "Cardiovascular",
    ventas: 2650,
    descripcion: "Antihipertensivo indicado para el control de la hipertensión arterial y protección renal en pacientes hipertensos.",
    stockDisponible: 15,
    agotado: false,
    lotesTotal: 1,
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
    descripcion: "Broncodilatador de acción rápida para el alivio de espasmos bronquiales en asma bronquial y bronquitis crónica.",
    stockDisponible: 12,
    agotado: false,
    lotesTotal: 1,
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
    descripcion: "Antibiótico bactericida de amplio espectro para infecciones bacterianas agudas. Requiere receta médica obligatoria.",
    stockDisponible: 8,
    agotado: false,
    lotesTotal: 1,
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
    descripcion: "Antipirético y analgésico formulado para lactantes y niños pequeños con sabor agradable para facilitar su ingesta.",
    stockDisponible: 14,
    agotado: false,
    lotesTotal: 1,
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
    descripcion: "Antihistamínico no sedante para el tratamiento sintomático de rinitis alérgica estacional y urticaria idiopática crónica.",
    stockDisponible: 25,
    agotado: false,
    lotesTotal: 1,
  },
];

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  private readonly vercelApiUrl = 'https://farmacias-comunitarias-penalolen.vercel.app/api';
  readonly adminUrl = this.esLocal()
    ? 'http://localhost:4201'
    : 'https://farmacias-comunitarias-penalolen-x9-blue.vercel.app';
  private apiUrl = this.resolverApiUrl();

  private esLocal(): boolean {
    return (
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    );
  }

  private resolverApiUrl(): string {
    const fallback = this.esLocal() ? 'http://localhost:3000/api' : this.vercelApiUrl;
    if (typeof window === 'undefined') return fallback;
    try {
      const params = new URLSearchParams(window.location.search);
      const apiParam = params.get('api');
      if (apiParam === 'reset') {
        localStorage.removeItem('farmacia_api_url');
        return fallback;
      }
      if (apiParam) {
        const clean = apiParam.replace(/\/+$/, '');
        const normalized = clean.endsWith('/api') ? clean : `${clean}/api`;
        localStorage.setItem('farmacia_api_url', normalized);
        return normalized;
      }
      return localStorage.getItem('farmacia_api_url') || fallback;
    } catch {
      return fallback;
    }
  }

  // Vista activa: 'home' | 'detalle' | 'categorias' | 'admin' | 'perfil'
  vistaActual = signal<'home' | 'detalle' | 'categorias' | 'admin' | 'perfil'>('home');

  // Sección activa dentro de la ventana de Perfil (Imagen 2)
  seccionPerfil = signal<'datos' | 'envio' | 'carrito' | 'compras' | 'recetas'>('datos');

  // Estado del backend
  backendConectado = signal<boolean>(true);
  modoPersistencia = signal<string>('Conectado');

  // Autenticación de Vecino (Imagen Cruz Verde adaptada a Peñalolén)
  usuarioAutenticado = signal<{
    rut: string;
    nombre: string;
    sector: string;
    direccion: string;
    telefono: string;
    estado: string;
  } | null>(null);

  loginRut = signal<string>('11.111.111-1');
  loginPassword = signal<string>('1111');
  mostrarPassword = signal<boolean>(false);
  loginError = signal<string | null>(null);

  // Seguimiento de Entregas / Delivery para el Vecino
  folioRastreo = signal<string>('DEMO-001');
  entregaRastreada = signal<any | null>(null);
  cargandoRastreo = signal<boolean>(false);
  errorRastreo = signal<string | null>(null);
  entregasVecino = signal<any[]>([]);

  // Catálogo y Búsqueda
  productos = signal<Producto[]>(PRODUCTOS_INICIALES);
  productoSeleccionado = signal<Producto | null>(null);
  terminoBusqueda = signal<string>('');
  categoriaSeleccionada = signal<string>('Todas');

  // Categorías fijas con estilo circular (Imagen 4)
  categorias = [
    { id: 'Todas', nombre: 'Todas' },
    { id: 'Analgésicos', nombre: 'Analgésicos' },
    { id: 'Antibióticos', nombre: 'Antibióticos' },
    { id: 'Cardiovascular', nombre: 'Cardiovascular' },
    { id: 'Crónicos', nombre: 'Crónicos' },
    { id: 'Respiratorio', nombre: 'Respiratorio' },
    { id: 'Digestivo', nombre: 'Digestivo' },
    { id: 'Infantil', nombre: 'Infantil' },
  ];

  readonly Math = Math;

  // Carrusel de ofertas y novedades con tamaño fijo y tarjetas anterior/siguiente visibles (Peek Carousel)
  carruselSlides = [
    {
      id: 1,
      titulo: 'Campaña Invierno 2026',
      subtitulo: 'Medicamentos respiratorios a precio de costo comunal para todos los vecinos de Peñalolén.',
      etiqueta: 'Salud Respiratoria',
      icono: '✦',
      boton: 'Ver Medicamentos',
      colorFondo: 'from-[#ece8f6] to-[#f4effc]',
      colorBorde: 'border-[#ded7ec]',
      badgeBg: 'bg-[#5b4f96]',
      accion: 'medicamentos',
    },
    {
      id: 2,
      titulo: 'Despacho a Domicilio Gratuito',
      subtitulo: 'Para personas mayores y pacientes con movilidad reducida en Peñalolén Alto, Nuevo y San Luis.',
      etiqueta: 'Logística Comunal',
      icono: '▲',
      boton: 'Solicitar Despacho',
      colorFondo: 'from-[#eaf5ea] to-[#f0faf0]',
      colorBorde: 'border-[#cce7cc]',
      badgeBg: 'bg-[#2e7d32]',
      accion: 'despacho',
    },
    {
      id: 3,
      titulo: 'Control de Crónicos Cormup',
      subtitulo: 'Retira o programa tu entrega mensual de medicamentos antihipertensivos y diabetes sin filas.',
      etiqueta: 'Programa Crónicos',
      icono: '■',
      boton: 'Consultar Disponibilidad',
      colorFondo: 'from-[#e8f1fa] to-[#f0f6fc]',
      colorBorde: 'border-[#c9def2]',
      badgeBg: 'bg-[#1e295b]',
      accion: 'cronicos',
    },
    {
      id: 4,
      titulo: 'Subsidio Municipal Cormup 74%',
      subtitulo: 'Medicamentos esenciales hasta un 74% más económicos que las cadenas de farmacias comerciales.',
      etiqueta: 'Ahorro Comunal',
      icono: '✦',
      boton: 'Ver Catálogo',
      colorFondo: 'from-[#fbf0e8] to-[#fcf6f0]',
      colorBorde: 'border-[#f2ddcc]',
      badgeBg: 'bg-[#b85d19]',
      accion: 'medicamentos',
    },
    {
      id: 5,
      titulo: 'Receta Electrónica en Cesfam',
      subtitulo: 'Surtimiento directo de recetas emitidas en Cesfam San Luis, La Faena y Cordillera.',
      etiqueta: 'Red Asistencial',
      icono: '▲',
      boton: 'Ver Recetas',
      colorFondo: 'from-[#f3eef9] to-[#f8f5fc]',
      colorBorde: 'border-[#e0d6f2]',
      badgeBg: 'bg-[#6a4c93]',
      accion: 'recetas',
    },
  ];
  slideActivo = signal<number>(0);
  carruselPausado = signal<boolean>(false);

  // Modales
  menuCategoriasAbierto = signal<boolean>(false);
  modalLocacionAbierto = signal<boolean>(false);
  modalPerfilAbierto = signal<boolean>(false);
  modalCarritoAbierto = signal<boolean>(false);

  // Carrito y Pago Simulado (HU-02)
  carrito = signal<CartItem[]>([]);
  tipoEntrega = signal<'RETIRO' | 'DESPACHO'>('DESPACHO');
  direccionDespacho = signal<string>('Diagonal Las Torres 1234');
  sectorDespacho = signal<string>('alto');
  indicacionesDespacho = signal<string>('Dejar en conserjería si no responde');
  resultadoSimulacion = signal<'APROBADO' | 'RECHAZADO'>('APROBADO');
  procesandoPago = signal<boolean>(false);
  mensajeRechazo = signal<string | null>(null);
  pedidoConfirmado = signal<PedidoConfirmado | null>(null);

  // Macrosectores comunales oficiales para despacho y cobertura en Peñalolén
  sectoresComunales = [
    {
      id: 'alto',
      nombre: 'Peñalolén Alto',
      descripcion: 'Las Perdices, Álvaro Casanova, Diagonal Las Torres',
      tiempoEstimado: '45 - 60 min',
      icono: '▲',
    },
    {
      id: 'nuevo',
      nombre: 'Peñalolén Nuevo',
      descripcion: 'Consistorial, Los Presidentes, Quilín Norte',
      tiempoEstimado: '30 - 45 min',
      icono: '✦',
    },
    {
      id: 'san_luis',
      nombre: 'San Luis',
      descripcion: 'Av. Las Torres, San Luis de Macul, Los Molineros',
      tiempoEstimado: '30 - 50 min',
      icono: '■',
    },
  ];

  sectorNombreLegible = computed(() => {
    const s = this.sectorDespacho();
    if (s === 'alto') return 'Peñalolén Alto';
    if (s === 'nuevo') return 'Peñalolén Nuevo';
    if (s === 'san_luis') return 'San Luis';
    return s;
  });

  // Inventario y Lotes FEFO (HU-03 / Admin - Imagen 5)
  lotes = signal<LoteInventario[]>([]);

  // Notificaciones Toast
  toastMensaje = signal<{ texto: string; tipo: 'exito' | 'error' | 'info' } | null>(null);

  // Computeds
  totalCarrito = computed(() => {
    return this.carrito().reduce((sum, item) => sum + item.producto.precio * item.cantidad, 0);
  });

  cantidadItemsCarrito = computed(() => {
    return this.carrito().reduce((sum, item) => sum + item.cantidad, 0);
  });

  requiereRecetaEnCarrito = computed(() => {
    return this.carrito().some((item) => item.producto.requiereReceta);
  });

  // Detectar si el usuario tiene un envío pendiente (para mostrar el pedazo de header verde según Imagen 1)
  envioPendiente = computed(() => {
    if (!this.usuarioAutenticado()) return null;
    const pedidos = this.entregasVecino();
    const pendiente = pedidos.find(
      (p) => p.tipoEntrega === 'DESPACHO' && (p.estadoDespacho === 'EN_PREPARACION' || p.estadoDespacho === 'EN_RUTA')
    );
    if (pendiente) return pendiente;
    const actual = this.entregaRastreada();
    if (actual && actual.tipoEntrega === 'DESPACHO' && (actual.estadoDespacho === 'EN_PREPARACION' || actual.estadoDespacho === 'EN_RUTA')) {
      return actual;
    }
    return null;
  });

  // Productos ordenados por más vendidos a menos vendidos
  productosFiltrados = computed(() => {
    const term = this.terminoBusqueda().toLowerCase().trim();
    const cat = this.categoriaSeleccionada();

    let list = [...this.productos()];

    if (cat !== 'Todas') {
      list = list.filter((p) => p.categoria.toLowerCase() === cat.toLowerCase());
    }

    if (term !== '') {
      list = list.filter(
        (p) =>
          p.nombre.toLowerCase().includes(term) ||
          p.principioActivo.toLowerCase().includes(term) ||
          p.codigo.toLowerCase().includes(term) ||
          p.categoria.toLowerCase().includes(term)
      );
    }

    // Ordenados de más vendidos a menos vendidos
    list.sort((a, b) => b.ventas - a.ventas);

    return list;
  });

  // Receta médica adjunta en checkout (flujo vecino -> validación QF)
  recetaAdjuntaNombre = signal<string | null>(null);
  tieneProductoConReceta = computed(() =>
    this.carrito().some((item) => item.producto.requiereReceta)
  );

  adjuntarArchivoReceta(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      this.recetaAdjuntaNombre.set(input.files[0].name);
      this.mostrarToast(`Receta adjunta: ${input.files[0].name}`, 'exito');
    }
  }

  usarRecetaEjemplo() {
    this.recetaAdjuntaNombre.set('receta_cesfam_penalolen.pdf');
    this.mostrarToast('Receta médica de ejemplo adjuntada.', 'exito');
  }

  quitarRecetaAdjunta() {
    this.recetaAdjuntaNombre.set(null);
  }

  ngOnInit() {
    this.verificarBackend();
    this.cargarProductos();
    this.cargarLotes();
    this.consultarEntregasVecino('11.111.111-1');

    if (typeof window !== 'undefined') {
      // Auto-rotación del carrusel cada 5 segundos (si no está pausado por el cursor)
      setInterval(() => {
        if (!this.carruselPausado()) {
          this.siguienteSlide();
        }
      }, 5000);

      // Sincronización en vivo cada 3.5s para ver cambios de estado (En Ruta / Entregado) al instante
      setInterval(() => {
        const rut = this.usuarioAutenticado()?.rut || '11.111.111-1';
        this.consultarEntregasVecino(rut);
        if (this.entregaRastreada()?.folio) {
          this.refrescarEntregaRastreada(this.entregaRastreada().folio);
        }
      }, 3500);
    }
  }

  private async refrescarEntregaRastreada(folio: string) {
    try {
      const res = await fetch(`${this.apiUrl}/pedidos/${folio}`);
      if (res.ok) {
        const data = await res.json();
        this.entregaRastreada.set(data);
      }
    } catch {
      // Silencioso en polling
    }
  }

  // Navegación y cálculo de posiciones para el Carrusel de Tamaño Fijo con Tarjetas Visibles
  anteriorSlide() {
    this.slideActivo.update((curr) => (curr - 1 + this.carruselSlides.length) % this.carruselSlides.length);
  }

  siguienteSlide() {
    this.slideActivo.update((curr) => (curr + 1) % this.carruselSlides.length);
  }

  irASlide(index: number) {
    this.slideActivo.set(index);
  }

  getSlideDiff(index: number): number {
    const total = this.carruselSlides.length;
    let diff = (index - this.slideActivo()) % total;
    if (diff < -Math.floor(total / 2)) {
      diff += total;
    } else if (diff > Math.floor(total / 2)) {
      diff -= total;
    }
    return diff;
  }

  getSlideTransform(index: number): string {
    const diff = this.getSlideDiff(index);
    const scale = diff === 0 ? 1 : 0.92;
    return `translate(calc(-50% + ${diff * 105}%), 0) scale(${scale})`;
  }

  getSlideOpacity(index: number): number {
    const diff = Math.abs(this.getSlideDiff(index));
    if (diff === 0) return 1;
    if (diff === 1) return 0.65;
    return 0;
  }

  getSlideZIndex(index: number): number {
    const diff = Math.abs(this.getSlideDiff(index));
    if (diff === 0) return 20;
    if (diff === 1) return 10;
    return 0;
  }

  getSlidePointerEvents(index: number): string {
    return Math.abs(this.getSlideDiff(index)) <= 1 ? 'auto' : 'none';
  }

  onSlideClick(index: number) {
    const diff = this.getSlideDiff(index);
    if (diff < 0) {
      this.anteriorSlide();
    } else if (diff > 0) {
      this.siguienteSlide();
    }
  }

  ejecutarAccionSlide(slide: any, event?: Event) {
    if (event) event.stopPropagation();
    if (slide.accion === 'despacho') {
      if (this.usuarioAutenticado()) {
        this.irAPerfil('envio');
      } else {
        this.modalPerfilAbierto.set(true);
      }
    } else if (slide.accion === 'cronicos') {
      this.irACategorias('Crónicos');
    } else if (slide.accion === 'recetas') {
      if (this.usuarioAutenticado()) {
        this.irAPerfil('recetas');
      } else {
        this.modalPerfilAbierto.set(true);
      }
    } else {
      this.irACategorias('Todas');
    }
  }

  async verificarBackend() {
    try {
      const res = await fetch(`${this.apiUrl}/status`);
      if (res.ok) {
        const data = await res.json();
        this.backendConectado.set(true);
        this.modoPersistencia.set(data.modoPersistencia || 'Activo');
      }
    } catch {
      this.backendConectado.set(false);
      this.modoPersistencia.set('En memoria');
    }
  }

  async cargarProductos() {
    try {
      const res = await fetch(`${this.apiUrl}/productos`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          this.productos.set(data);
        }
      }
    } catch (err) {
      console.warn('Backend usando catálogo inicial local:', err);
    }
  }

  async cargarLotes() {
    try {
      const res = await fetch(`${this.apiUrl}/lotes`);
      if (res.ok) {
        const data = await res.json();
        this.lotes.set(data);
      }
    } catch (err) {
      console.warn('Lotes cargados desde memoria:', err);
    }
  }

  // Navegación
  irAHome() {
    this.vistaActual.set('home');
    this.productoSeleccionado.set(null);
    this.categoriaSeleccionada.set('Todas');
    this.terminoBusqueda.set('');
    this.menuCategoriasAbierto.set(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  verDetalleMedicamento(prod: Producto) {
    this.productoSeleccionado.set(prod);
    this.vistaActual.set('detalle');
    this.menuCategoriasAbierto.set(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  irACategorias(categoria: string = 'Todas') {
    this.categoriaSeleccionada.set(categoria);
    this.vistaActual.set('categorias');
    this.menuCategoriasAbierto.set(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  irAAdmin() {
    window.location.href = this.adminUrl;
  }

  // Configuración de Ubicación, Sector y Domicilio (Botón de Ubicación)
  seleccionarSector(id: string) {
    this.sectorDespacho.set(id);
  }

  establecerDomicilioRapido(dir: string, sector: string) {
    this.direccionDespacho.set(dir);
    this.sectorDespacho.set(sector);
    this.tipoEntrega.set('DESPACHO');
  }

  guardarUbicacion() {
    const dir = this.direccionDespacho().trim();
    if (!dir) {
      this.mostrarToast('Por favor ingresa una dirección de entrega válida.', 'error');
      return;
    }
    const user = this.usuarioAutenticado();
    if (user) {
      this.usuarioAutenticado.set({
        ...user,
        sector: this.sectorNombreLegible(),
        direccion: dir,
      });
    }
    this.modalLocacionAbierto.set(false);
    this.mostrarToast(
      `Ubicación guardada: ${dir} (${this.sectorNombreLegible()})`,
      'exito'
    );
  }

  // Nueva ventana de Perfil (Estructura de la Imagen 2)
  irAPerfil(seccion: 'datos' | 'envio' | 'carrito' | 'compras' | 'recetas' = 'datos') {
    if (!this.usuarioAutenticado()) {
      this.modalPerfilAbierto.set(true);
      return;
    }
    this.seccionPerfil.set(seccion);
    this.vistaActual.set('perfil');
    this.modalPerfilAbierto.set(false);
    this.menuCategoriasAbierto.set(false);
    if (seccion === 'envio') {
      this.consultarEntregasVecino(this.usuarioAutenticado()!.rut);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Vista de Entregas para el vecino desde la misma página
  irAMisEntregas(folio?: string) {
    this.irAPerfil('envio');
    if (folio) {
      this.consultarEntregaPorFolio(folio);
    }
  }

  // Autenticación con RUT y Contraseña (Diseño Cruz Verde adaptado a la paleta Peñalolén)
  ejecutarLogin() {
    const rutLimpio = this.loginRut().replace(/[\.\-]/g, '').trim();
    const pass = this.loginPassword().trim();

    if ((rutLimpio === '111111111' || this.loginRut().includes('11.111.111-1')) && pass === '1111') {
      this.usuarioAutenticado.set({
        rut: '11.111.111-1',
        nombre: 'Juan Pérez González',
        sector: 'Peñalolén Alto',
        direccion: 'Diagonal Las Torres 1234',
        telefono: '+56 9 8765 4321',
        estado: 'Vecino Inscrito y Vigente en Salud Comunal',
      });
      this.modalPerfilAbierto.set(false);
      this.loginError.set(null);
      this.mostrarToast('¡Bienvenido Juan Pérez! Sesión iniciada correctamente.', 'exito');
      this.consultarEntregasVecino('11.111.111-1');
      this.irAPerfil('datos');
    } else {
      this.loginError.set(
        'RUT o contraseña incorrectos. Para la prueba de la demo utiliza RUT: 11.111.111-1 y contraseña: 1111'
      );
    }
  }

  cerrarSesion() {
    this.usuarioAutenticado.set(null);
    this.modalPerfilAbierto.set(false);
    if (this.vistaActual() === 'perfil') {
      this.vistaActual.set('home');
    }
    this.mostrarToast('Has cerrado sesión en Farmacia Comunitaria.', 'info');
  }

  toggleMostrarPassword() {
    this.mostrarPassword.update((val) => !val);
  }

  inscribirVecino() {
    this.mostrarToast('Redirigiendo a formulario de inscripción de vecinos Peñalolén...', 'info');
  }

  recuperarPassword(e: Event) {
    e.preventDefault();
    this.mostrarToast('Se ha enviado un enlace de recuperación a tu correo registrado.', 'info');
  }

  // Consultar entrega por folio
  async consultarEntregaPorFolio(folio?: string) {
    const f = (folio || this.folioRastreo()).trim();
    if (!f) return;
    this.cargandoRastreo.set(true);
    this.errorRastreo.set(null);
    try {
      const res = await fetch(`${this.apiUrl}/pedidos/${f}`);
      if (res.ok) {
        const data = await res.json();
        this.entregaRastreada.set(data);
        this.folioRastreo.set(f);
      } else {
        this.errorRastreo.set(`No se encontró ningún despacho con el folio "${f}".`);
        this.entregaRastreada.set(null);
      }
    } catch {
      this.errorRastreo.set('No se pudo conectar con el servidor para consultar el despacho.');
    } finally {
      this.cargandoRastreo.set(false);
    }
  }

  // Consultar entregas asociadas al RUT del vecino
  async consultarEntregasVecino(rut: string) {
    try {
      const res = await fetch(`${this.apiUrl}/pedidos/rut/${rut}`);
      if (res.ok) {
        const data = await res.json();
        this.entregasVecino.set(data);
        if (data.length > 0) {
          this.entregaRastreada.set(data[0]);
          this.folioRastreo.set(data[0].folio);
        }
      }
    } catch (err) {
      console.warn('Error consultando entregas del vecino:', err);
    }
  }

  // HU-04: Repartidor y simulación de avance de despacho
  async cambiarEstadoDespacho(folio: string, nuevoEstado: 'EN_PREPARACION' | 'EN_RUTA' | 'ENTREGADO') {
    try {
      const res = await fetch(`${this.apiUrl}/pedidos/${folio}/estado`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estadoDespacho: nuevoEstado }),
      });
      if (res.ok) {
        const data = await res.json();
        this.entregaRastreada.set(data.pedido);
        this.mostrarToast(`Despacho ${folio} actualizado a ${nuevoEstado}`, 'exito');
        await this.consultarEntregasVecino('11.111.111-1');
      }
    } catch {
      this.mostrarToast('Error al actualizar estado del despacho.', 'error');
    }
  }

  onBuscarInput(event: Event) {
    const val = (event.target as HTMLInputElement).value;
    this.terminoBusqueda.set(val);
    if (val.trim().length > 0 && this.vistaActual() === 'home') {
      this.vistaActual.set('categorias');
    }
  }

  // Carrito de compras
  agregarAlCarrito(prod: Producto, e?: Event) {
    if (e) e.stopPropagation();

    if (prod.stockDisponible <= 0) {
      this.mostrarToast(`El producto "${prod.nombre}" se encuentra agotado.`, 'error');
      return;
    }

    const items = [...this.carrito()];
    const index = items.findIndex((i) => i.producto.id === prod.id);

    if (index >= 0) {
      if (items[index].cantidad + 1 > prod.stockDisponible) {
        this.mostrarToast(`Stock máximo alcanzado (${prod.stockDisponible} unidades disponibles).`, 'error');
        return;
      }
      items[index].cantidad += 1;
    } else {
      items.push({ producto: prod, cantidad: 1 });
    }

    this.carrito.set(items);
    this.modalCarritoAbierto.set(true);
    this.mostrarToast(`"${prod.nombre}" agregado al carrito.`, 'exito');
  }

  modificarCantidad(productoId: number, delta: number) {
    const items = [...this.carrito()];
    const index = items.findIndex((i) => i.producto.id === productoId);
    if (index === -1) return;

    const nuevaCant = items[index].cantidad + delta;
    if (nuevaCant <= 0) {
      items.splice(index, 1);
    } else {
      if (nuevaCant > items[index].producto.stockDisponible) {
        this.mostrarToast(`Supera el stock disponible (${items[index].producto.stockDisponible}).`, 'error');
        return;
      }
      items[index].cantidad = nuevaCant;
    }
    this.carrito.set(items);
  }

  eliminarDelCarrito(productoId: number) {
    this.carrito.set(this.carrito().filter((i) => i.producto.id !== productoId));
  }

  // HU-02: Confirmar pedido con simulación de pago
  async confirmarSimulacionPago() {
    if (this.carrito().length === 0) {
      this.mostrarToast('El carrito está vacío.', 'error');
      return;
    }

    this.procesandoPago.set(true);
    this.mensajeRechazo.set(null);

    const payload = {
      items: this.carrito().map((item) => ({
        productoId: item.producto.id,
        cantidad: item.cantidad,
      })),
      resultadoSimulado: this.resultadoSimulacion(),
      tipoEntrega: this.tipoEntrega(),
      datosDespacho:
        this.tipoEntrega() === 'DESPACHO'
          ? {
              direccion: this.direccionDespacho(),
              sector: this.sectorDespacho(),
              rut: this.usuarioAutenticado()?.rut || '11.111.111-1',
              nombre: this.usuarioAutenticado()?.nombre || 'Juan Pérez González',
            }
          : undefined,
      recetaAdjunta: this.recetaAdjuntaNombre()
        ? {
            nombreArchivo: this.recetaAdjuntaNombre()!,
            institucion: 'CESFAM Peñalolén • Receta adjunta por vecino',
          }
        : undefined,
    };

    try {
      const res = await fetch(`${this.apiUrl}/pedidos/simular`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok && data.exito) {
        this.pedidoConfirmado.set({
          folio: data.folio,
          fecha: data.fecha,
          total: data.total,
          estado: data.estado,
          mensaje: data.mensaje,
          deduccionesFEFO: data.deduccionesFEFO,
        });

        if (data.folio) {
          this.folioRastreo.set(data.folio);
          await this.consultarEntregasVecino(this.usuarioAutenticado()?.rut || '11.111.111-1');
        }

        // Actualizar stock localmente si está Producto A
        const updated = this.productos().map((p) => {
          if (p.id === 1) {
            return { ...p, stockDisponible: Math.max(0, p.stockDisponible - 1) };
          }
          return p;
        });
        this.productos.set(updated);

        this.carrito.set([]);
        this.recetaAdjuntaNombre.set(null);
        this.mostrarToast(`¡Compra exitosa! Folio: ${data.folio}`, 'exito');
        await this.cargarProductos();
        await this.cargarLotes();

        if (this.productoSeleccionado()) {
          const act = this.productos().find((p) => p.id === this.productoSeleccionado()!.id);
          if (act) this.productoSeleccionado.set(act);
        }
      } else {
        this.mensajeRechazo.set(
          data.mensaje || 'Pago simulado rechazado. El stock no fue modificado y se conserva tu carrito.'
        );
        this.mostrarToast('Pago rechazado por el banco de prueba.', 'error');
      }
    } catch {
      this.mensajeRechazo.set('Error de conexión con el backend al procesar la simulación.');
      this.mostrarToast('Error al conectar con el servidor.', 'error');
    } finally {
      this.procesandoPago.set(false);
    }
  }

  cerrarPedidoConfirmado() {
    this.pedidoConfirmado.set(null);
    this.modalCarritoAbierto.set(false);
  }

  async reiniciarDatosDemo() {
    try {
      const res = await fetch(`${this.apiUrl}/demo/reset`, { method: 'POST' });
      if (res.ok) {
        this.pedidoConfirmado.set(null);
        this.mensajeRechazo.set(null);
        this.carrito.set([]);
        await this.cargarProductos();
        await this.cargarLotes();
        this.mostrarToast('Datos reiniciados: Stock de Producto A restaurado a 10 unidades.', 'info');
      }
    } catch {
      this.productos.set(PRODUCTOS_INICIALES);
      this.mostrarToast('Stock reiniciado localmente a 10 unidades.', 'info');
    }
  }

  formatearPrecio(valor: number): string {
    return '$' + valor.toLocaleString('es-CL');
  }

  mostrarToast(texto: string, tipo: 'exito' | 'error' | 'info') {
    this.toastMensaje.set({ texto, tipo });
    setTimeout(() => {
      this.toastMensaje.set(null);
    }, 4500);
  }
}
