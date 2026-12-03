import { Component, OnInit, OnDestroy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface DespachoAdmin {
  id: number;
  folio: string;
  fecha: string;
  total: number;
  estado: string;
  estadoDespacho?: 'EN_PREPARACION' | 'EN_RUTA' | 'ENTREGADO';
  repartidor?: string;
  horaEstimada?: string;
  rutCliente?: string;
  nombreCliente?: string;
  tipoEntrega: string;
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

export interface LoteAdmin {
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
  enDeadZone?: boolean;
  bloqueadoVentaCaja?: boolean;
  fraccionado?: boolean;
  lugarGuardado?: string;
  prioridadFefo: string;
  elegibleParaVenta: boolean;
}

export interface RecetaAdmin {
  id: number;
  folio: string;
  pacienteNombre: string;
  pacienteRut: string;
  medicamento: string;
  principioActivo: string;
  dosis: string;
  medicoPrescriptor: string;
  institucion: string;
  fechaEmision: string;
  estado: 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';
  quimicoRevisor?: string;
  fechaRevision?: string;
  observaciones?: string;
}

export interface ItemRutaSemanal {
  dia: string;
  fecha: string;
  macrosector: string;
  movil: string;
  kmEstimados: string;
  pedidos: DespachoAdmin[];
  plazoMaximo: string;
  estadoRuta: string;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit, OnDestroy {
  private readonly vercelApiUrl = 'https://farmacias-comunitarias-penalolen.vercel.app/api';
  readonly tiendaUrl = this.esLocal()
    ? 'http://localhost:4200'
    : 'https://farmacias-comunitarias-penalolen.vercel.app';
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
  private intervaloSync: any = null;

  // ROL DE USUARIO: 'repartidor' (Conductor de Reparto) | 'quimico' (Químico Farmacéutico)
  rolActivo = signal<'repartidor' | 'quimico'>('repartidor');

  // Pestaña activa principal: 'despacho' | 'bodega' | 'recetas' | 'balances' | 'estadisticas' | 'nuevo-despacho'
  tabActiva = signal<'despacho' | 'bodega' | 'recetas' | 'balances' | 'estadisticas' | 'nuevo-despacho'>('despacho');

  // Subvista para el rol de Repartidor dentro de Despacho: 'lista' | 'calendario' | 'mapa'
  subVistaReparto = signal<'lista' | 'calendario' | 'mapa'>('lista');

  // Criterio de ordenamiento automático de despachos
  criterioOrden = signal<'prioridad_fecha' | 'folio'>('prioridad_fecha');

  // Ruta semanal optimizada y actualizable
  mostrarRutaSemanal = signal<boolean>(false);
  rutaSemanal = signal<ItemRutaSemanal[]>([]);

  // Datos de Despacho y Reparto
  despachos = signal<DespachoAdmin[]>([]);
  filtroSector = signal<string>('todos');
  filtroEstado = signal<string>('todos');
  cargandoDespachos = signal<boolean>(false);

  // Datos de Bodega e Inventario
  lotes = signal<LoteAdmin[]>([]);
  cargandoLotes = signal<boolean>(false);

  // Datos de Recetas Médicas
  recetas = signal<RecetaAdmin[]>([]);
  cargandoRecetas = signal<boolean>(false);

  // Modal de Agregar / Editar Medicamento en Bodega (Químico Farmacéutico)
  modalMedicamentoAbierto = signal<boolean>(false);
  modoEdicion = signal<boolean>(false);
  medIdEditando = signal<number | null>(null);

  medNombre = signal<string>('');
  medPrincipioActivo = signal<string>('');
  medPresentacion = signal<string>('');
  medPrecio = signal<number>(2500);
  medCategoria = signal<string>('General');
  medRequiereReceta = signal<boolean>(false);
  medCodigo = signal<string>('');
  medCodigoLote = signal<string>('');
  medCantidad = signal<number>(10);
  medFechaVencimiento = signal<string>('2027-12-31');
  medLugarGuardado = signal<string>('Estante General • Bodega Central');

  // Modal de Recepción Conforme de Entrega
  modalEntregaAbierto = signal<boolean>(false);
  despachoParaEntregar = signal<DespachoAdmin | null>(null);
  nombreReceptor = signal<string>('');
  rutReceptor = signal<string>('');
  firmaDigitalRegistrada = signal<boolean>(false);

  // Formulario de Nuevo Despacho Manual
  nuevoFolio = signal<string>('DEMO-001');
  nuevaDireccion = signal<string>('');
  nuevoSector = signal<string>('alto');
  nuevasIndicaciones = signal<string>('');
  nuevoNombre = signal<string>('Juan Pérez González');
  nuevoRut = signal<string>('11.111.111-1');
  despachoGuardado = signal<boolean>(false);

  // Notificaciones Toast
  toast = signal<{ texto: string; tipo: 'exito' | 'error' | 'info' } | null>(null);

  // =========================================================================
  // COMPUTEDS
  // =========================================================================

  // Métricas de Despacho
  totalDespachos = computed(() => this.despachos().length);
  despachosEnPreparacion = computed(() => this.despachos().filter(d => d.estadoDespacho === 'EN_PREPARACION').length);
  despachosEnRuta = computed(() => this.despachos().filter(d => d.estadoDespacho === 'EN_RUTA').length);
  despachosEntregados = computed(() => this.despachos().filter(d => d.estadoDespacho === 'ENTREGADO').length);

  // Despachos con filtro territorial y ordenamiento automático por plazo de entrega (1 a 3 días hábiles)
  despachosFiltrados = computed(() => {
    let list = [...this.despachos()];
    const sec = this.filtroSector();
    const est = this.filtroEstado();

    if (sec !== 'todos') {
      list = list.filter(d => (d.datosDespacho?.sector || 'alto').toLowerCase() === sec.toLowerCase());
    }
    if (est !== 'todos') {
      list = list.filter(d => (d.estadoDespacho || 'EN_PREPARACION') === est);
    }

    // Ordenamiento Automático según Plazo (1 a 3 días hábiles), Sector y Fecha de Compra
    if (this.criterioOrden() === 'prioridad_fecha') {
      list.sort((a, b) => {
        // 1. Plazo de entrega según criticidad del fármaco (1 día > 2 días > 3 días)
        const plazoA = this.obtenerPlazoEntrega(a).dias;
        const plazoB = this.obtenerPlazoEntrega(b).dias;
        if (plazoA !== plazoB) return plazoA - plazoB;

        // 2. Agrupación por sector
        const sectorA = (a.datosDespacho?.sector || 'alto').toLowerCase();
        const sectorB = (b.datosDespacho?.sector || 'alto').toLowerCase();
        if (sectorA !== sectorB) return sectorA.localeCompare(sectorB);

        // 3. Fecha de compra (más antiguos primero para no vencer el plazo)
        return new Date(a.fecha).getTime() - new Date(b.fecha).getTime();
      });
    }

    return list;
  });

  // Métricas de Bodega
  totalLotes = computed(() => this.lotes().length);
  lotesVencidos = computed(() => this.lotes().filter(l => l.vencido).length);
  lotesEnDeadZone = computed(() => this.lotes().filter(l => l.enDeadZone && !l.vencido));
  totalUnidadesStock = computed(() => this.lotes().reduce((sum, l) => sum + (l.vencido ? 0 : l.cantidad), 0));

  // Métricas de Recetas
  totalRecetasPendientes = computed(() => this.recetas().filter(r => r.estado === 'PENDIENTE').length);
  totalRecetasAprobadas = computed(() => this.recetas().filter(r => r.estado === 'APROBADA').length);

  // Verificación de Permiso
  esQuimico = computed(() => this.rolActivo() === 'quimico');

  // =========================================================================
  // CICLO DE VIDA Y CARGA DE DATOS
  // =========================================================================

  ngOnInit() {
    this.cargarDatos(false);

    // Polling de sincronización continua en segundo plano cada 3.5s
    this.intervaloSync = setInterval(() => {
      this.cargarDatos(true);
    }, 3500);
  }

  ngOnDestroy() {
    if (this.intervaloSync) {
      clearInterval(this.intervaloSync);
    }
  }

  async cargarDatos(silencioso = false) {
    if (!silencioso) {
      this.cargandoDespachos.set(true);
      this.cargandoLotes.set(true);
      this.cargandoRecetas.set(true);
    }

    try {
      await Promise.all([
        this.cargarDespachos(),
        this.cargarLotes(),
        this.cargarRecetas(),
      ]);
    } finally {
      if (!silencioso) {
        this.cargandoDespachos.set(false);
        this.cargandoLotes.set(false);
        this.cargandoRecetas.set(false);
      }
    }
  }

  async cargarDespachos() {
    try {
      const res = await fetch(`${this.apiUrl}/despachos`);
      if (res.ok) {
        const data = await res.json();
        this.despachos.set(data);
      }
    } catch (err) {
      console.warn('Error al consultar despachos:', err);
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
      console.warn('Error al consultar inventario:', err);
    }
  }

  async cargarRecetas() {
    try {
      const res = await fetch(`${this.apiUrl}/recetas`);
      if (res.ok) {
        const data = await res.json();
        this.recetas.set(data);
      }
    } catch (err) {
      console.warn('Error al consultar recetas:', err);
    }
  }

  // =========================================================================
  // CAMBIO DE ROL
  // =========================================================================

  seleccionarRol(rol: 'repartidor' | 'quimico') {
    this.rolActivo.set(rol);
    if (rol === 'repartidor') {
      this.mostrarToast('Modo de trabajo: Conductor de Reparto', 'info');
      if (this.tabActiva() === 'recetas' || this.tabActiva() === 'balances' || this.tabActiva() === 'estadisticas') {
        this.tabActiva.set('despacho');
      }
    } else {
      this.mostrarToast('Modo de trabajo: Químico Farmacéutico (Administración)', 'info');
    }
  }

  intentarNavegar(tab: any) {
    this.tabActiva.set(tab);
  }

  // =========================================================================
  // GESTIÓN DE DESPACHO Y RECEPCIÓN CONFORME
  // =========================================================================

  // Calcula plazo estimado de 1 a 3 días hábiles según la relevancia médica del producto
  obtenerPlazoEntrega(item: DespachoAdmin): { dias: number; etiqueta: string; urgencia: 'alta' | 'media' | 'normal'; badgeClass: string } {
    const nombres = (item.items || []).map(i => (i.nombre || '').toLowerCase()).join(' ');

    // 1 DÍA HÁBIL (Alta Urgencia): Crisis asmática/respiratoria, antibióticos agudos, antihipertensivos
    if (nombres.includes('salbutamol') || nombres.includes('amoxicilina') || nombres.includes('losart')) {
      return {
        dias: 1,
        etiqueta: '1 día hábil (Alta Urgencia)',
        urgencia: 'alta',
        badgeClass: 'bg-rose-100 text-rose-800 border-rose-300',
      };
    }

    // 2 DÍAS HÁBILES (Prioridad Media): Patologías crónicas metabólicas y digestivas
    if (nombres.includes('metformina') || nombres.includes('omeprazol')) {
      return {
        dias: 2,
        etiqueta: '2 días hábiles (Prioridad Media)',
        urgencia: 'media',
        badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
      };
    }

    // 3 DÍAS HÁBILES (Prioridad Estándar): Analgésicos generales, antihistamínicos, sintomáticos
    return {
      dias: 3,
      etiqueta: '3 días hábiles (Prioridad Regular)',
      urgencia: 'normal',
      badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
    };
  }

  // Armar Ruta Semanal Optimizada Actualizable (Lunes a Viernes agrupada por macrosector)
  armarRutaSemanal() {
    const todos = this.despachos();

    this.rutaSemanal.set([
      {
        dia: 'Lunes',
        fecha: '17 de Noviembre',
        macrosector: 'Peñalolén Alto (Sector Cordillera)',
        movil: 'Furgón Comunal #3 (Carlos Muñoz)',
        kmEstimados: '14.2 km',
        pedidos: todos.filter(d => (d.datosDespacho?.sector || 'alto').toLowerCase() === 'alto'),
        plazoMaximo: '24 hrs (Medicamentos de urgencia 1 día hábil)',
        estadoRuta: 'Planificada y Lista para Carga',
      },
      {
        dia: 'Martes',
        fecha: '18 de Noviembre',
        macrosector: 'Peñalolén Nuevo (Sector Central)',
        movil: 'Furgón Comunal #2 (Romina Valenzuela)',
        kmEstimados: '18.5 km',
        pedidos: todos.filter(d => (d.datosDespacho?.sector || 'alto').toLowerCase() === 'nuevo'),
        plazoMaximo: '48 hrs (Tratamientos crónicos 2 días hábiles)',
        estadoRuta: 'En Programación',
      },
      {
        dia: 'Miércoles',
        fecha: '19 de Noviembre',
        macrosector: 'San Luis (Sector Poniente)',
        movil: 'Furgón Comunal #1 (Jorge Herrera)',
        kmEstimados: '12.8 km',
        pedidos: todos.filter(d => (d.datosDespacho?.sector || 'alto').toLowerCase() === 'san_luis'),
        plazoMaximo: '48 hrs (Crónicos y antibióticos Cesfam)',
        estadoRuta: 'En Programación',
      },
      {
        dia: 'Jueves',
        fecha: '20 de Noviembre',
        macrosector: 'Peñalolén Alto (Segunda Ronda Cordillera)',
        movil: 'Furgón Comunal #3 (Carlos Muñoz)',
        kmEstimados: '15.0 km',
        pedidos: todos.filter(d => (d.datosDespacho?.sector || 'alto').toLowerCase() === 'alto'),
        plazoMaximo: '72 hrs (Analgésicos y pedidos estándar 3 días hábiles)',
        estadoRuta: 'Pendiente de Asignación',
      },
      {
        dia: 'Viernes',
        fecha: '21 de Noviembre',
        macrosector: 'Cobertura Integral Comunal (Ruta Mixta)',
        movil: 'Furgón #1, #2 y #3 en apoyo conjunto',
        kmEstimados: '22.0 km',
        pedidos: todos,
        plazoMaximo: 'Cierre semanal de pedidos pendientes',
        estadoRuta: 'Pendiente de Asignación',
      },
    ]);

    this.mostrarRutaSemanal.set(true);
    this.mostrarToast('Ruta semanal armada y actualizada según plazos de 1 a 3 días hábiles.', 'exito');
  }

  async cambiarEstadoDespacho(folio: string, nuevoEstado: 'EN_PREPARACION' | 'EN_RUTA' | 'ENTREGADO') {
    if (nuevoEstado === 'ENTREGADO') {
      const item = this.despachos().find(d => d.folio === folio);
      if (item) {
        this.despachoParaEntregar.set(item);
        this.nombreReceptor.set(item.nombreCliente || 'Juan Pérez González');
        this.rutReceptor.set(item.rutCliente || '11.111.111-1');
        this.firmaDigitalRegistrada.set(false);
        this.modalEntregaAbierto.set(true);
        return;
      }
    }

    await this.ejecutarCambioEstado(folio, nuevoEstado);
  }

  async ejecutarCambioEstado(folio: string, nuevoEstado: 'EN_PREPARACION' | 'EN_RUTA' | 'ENTREGADO', receptorInfo?: string) {
    try {
      const repartidor = nuevoEstado === 'EN_RUTA' 
        ? 'Carlos Muñoz • Furgón Comunal #3' 
        : nuevoEstado === 'ENTREGADO' 
          ? `Carlos Muñoz • Recepción Conforme (${receptorInfo || 'Titular'})` 
          : 'Equipo Farmacia Central';

      const res = await fetch(`${this.apiUrl}/pedidos/${folio}/estado`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estadoDespacho: nuevoEstado, repartidor }),
      });

      if (res.ok) {
        this.mostrarToast(`Despacho ${folio} actualizado a "${nuevoEstado}".`, 'exito');
        await this.cargarDespachos();
      } else {
        this.mostrarToast('No se pudo actualizar el estado del despacho.', 'error');
      }
    } catch {
      this.mostrarToast('Error de conexión con el servicio de despacho.', 'error');
    }
  }

  confirmarEntregaModal() {
    const item = this.despachoParaEntregar();
    if (!item) return;

    const receptor = `${this.nombreReceptor()} (${this.rutReceptor()})`;
    this.ejecutarCambioEstado(item.folio, 'ENTREGADO', receptor);
    this.modalEntregaAbierto.set(false);
    this.despachoParaEntregar.set(null);
  }

  // =========================================================================
  // BODEGA: AGREGAR / EDITAR MEDICAMENTO (QUÍMICO FARMACÉUTICO)
  // =========================================================================

  abrirModalNuevoMedicamento() {
    this.modoEdicion.set(false);
    this.medIdEditando.set(null);
    this.medNombre.set('');
    this.medPrincipioActivo.set('');
    this.medPresentacion.set('');
    this.medPrecio.set(2000);
    this.medCategoria.set('General');
    this.medRequiereReceta.set(false);
    this.medCodigo.set('');
    this.medCodigoLote.set('');
    this.medCantidad.set(10);
    this.medFechaVencimiento.set('2027-12-31');
    this.medLugarGuardado.set('Estante General • Bodega Central');
    this.modalMedicamentoAbierto.set(true);
  }

  abrirModalEditarMedicamento(lote: LoteAdmin) {
    this.modoEdicion.set(true);
    this.medIdEditando.set(lote.productoId);
    this.medNombre.set(lote.productoNombre);
    this.medPrincipioActivo.set(lote.principioActivo);
    this.medPresentacion.set('Caja unitaria');
    this.medPrecio.set(2500);
    this.medCategoria.set(lote.categoria);
    this.medRequiereReceta.set(false);
    this.medCodigo.set(`MED-${String(lote.productoId).padStart(3, '0')}`);
    this.medCodigoLote.set(lote.codigoLote);
    this.medCantidad.set(lote.cantidad);
    this.medFechaVencimiento.set(lote.fechaVencimiento);
    this.medLugarGuardado.set(lote.lugarGuardado || 'Estante General • Bodega Central');
    this.modalMedicamentoAbierto.set(true);
  }

  async guardarMedicamento() {
    if (!this.medNombre().trim() || !this.medPrincipioActivo().trim()) {
      alert('Por favor ingrese el nombre y principio activo del medicamento.');
      return;
    }

    try {
      if (this.modoEdicion() && this.medIdEditando()) {
        const res = await fetch(`${this.apiUrl}/productos/${this.medIdEditando()}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            nombre: this.medNombre(),
            principioActivo: this.medPrincipioActivo(),
            presentacion: this.medPresentacion(),
            precio: this.medPrecio(),
            categoria: this.medCategoria(),
            requiereReceta: this.medRequiereReceta(),
            codigoLote: this.medCodigoLote(),
            cantidad: this.medCantidad(),
            fechaVencimiento: this.medFechaVencimiento(),
            lugarGuardado: this.medLugarGuardado(),
          }),
        });
        if (res.ok) {
          this.mostrarToast(`Medicamento "${this.medNombre()}" actualizado con éxito.`, 'exito');
        }
      } else {
        const res = await fetch(`${this.apiUrl}/productos`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            nombre: this.medNombre(),
            principioActivo: this.medPrincipioActivo(),
            presentacion: this.medPresentacion(),
            precio: this.medPrecio(),
            categoria: this.medCategoria(),
            requiereReceta: this.medRequiereReceta(),
            codigo: this.medCodigo(),
            codigoLote: this.medCodigoLote(),
            cantidad: this.medCantidad(),
            fechaVencimiento: this.medFechaVencimiento(),
            lugarGuardado: this.medLugarGuardado(),
          }),
        });
        if (res.ok) {
          this.mostrarToast(`Nuevo medicamento "${this.medNombre()}" incorporado al catálogo.`, 'exito');
        }
      }
      await this.cargarLotes();
      this.modalMedicamentoAbierto.set(false);
    } catch {
      this.mostrarToast('Error al guardar medicamento en la base de datos.', 'error');
    }
  }

  // =========================================================================
  // BODEGA: DESCARGAR Y SUBIR PLANILLA CSV
  // =========================================================================

  descargarPlanillaCSV() {
    const headers = [
      'codigo',
      'nombre',
      'principioActivo',
      'presentacion',
      'precio',
      'categoria',
      'requiereReceta',
      'codigoLote',
      'cantidad',
      'fechaVencimiento',
      'lugarGuardado',
    ];

    const rows = this.lotes().map(l => [
      `MED-${String(l.productoId).padStart(3, '0')}`,
      `"${(l.productoNombre || '').replace(/"/g, '""')}"`,
      `"${(l.principioActivo || '').replace(/"/g, '""')}"`,
      `"Caja unitaria"`,
      '2500',
      `"${(l.categoria || '').replace(/"/g, '""')}"`,
      'false',
      `"${(l.codigoLote || '').replace(/"/g, '""')}"`,
      l.cantidad,
      `"${l.fechaVencimiento || '2027-12-31'}"`,
      `"${(l.lugarGuardado || 'Bodega Central').replace(/"/g, '""')}"`,
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `planilla_inventario_peñalolen_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    this.mostrarToast('Planilla CSV descargada con formato municipal oficial.', 'info');
  }

  async importarPlanillaCSV(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const text = (e.target?.result as string) || '';
        const lines = text.split(/\r\n|\n/).filter(line => line.trim().length > 0);
        if (lines.length < 2) {
          alert('El archivo CSV está vacío o no contiene filas de medicamentos.');
          return;
        }

        const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
        const registros: any[] = [];

        for (let i = 1; i < lines.length; i++) {
          const values = lines[i].split(',').map(v => v.trim().replace(/^"|"$/g, ''));
          if (values.length < 2) continue;
          const obj: any = {};
          headers.forEach((h, idx) => {
            obj[h] = values[idx] || '';
          });
          registros.push(obj);
        }

        const res = await fetch(`${this.apiUrl}/productos/importar-csv`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ registros }),
        });

        if (res.ok) {
          const data = await res.json();
          this.mostrarToast(data.mensaje || 'Planilla CSV importada exitosamente.', 'exito');
          await this.cargarLotes();
        } else {
          this.mostrarToast('Error al procesar la planilla en el servidor.', 'error');
        }
      } catch {
        this.mostrarToast('Error al leer el archivo CSV seleccionado.', 'error');
      } finally {
        input.value = '';
      }
    };
    reader.readAsText(file);
  }

  // =========================================================================
  // GESTIÓN DE RECETAS MÉDICAS (INDICA CLARAMENTE QUÉ DOCTOR FUE)
  // =========================================================================

  async validarReceta(id: number, estado: 'APROBADA' | 'RECHAZADA' | 'PENDIENTE') {
    const r = this.recetas().find(rec => rec.id === id);
    const doctor = r?.medicoPrescriptor || 'Dr. Médico Prescriptor';
    const centro = r?.institucion || 'Centro de Salud Comunal';

    try {
      const res = await fetch(`${this.apiUrl}/recetas/${id}/validar`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          estado,
          quimico: 'Dra. Marcela Paz • QF Reg. ISP #4821',
          observaciones: estado === 'APROBADA' 
            ? `Receta autorizada. Prescrita por: ${doctor} (${centro}). Liberada para preparación y despacho.` 
            : estado === 'RECHAZADA'
              ? `Rechazada: Prescripción médica emitida por ${doctor} no vigente o posología discordante.`
              : 'Reabierta para revisión técnica.',
        }),
      });

      if (res.ok) {
        if (estado === 'APROBADA') {
          this.mostrarToast(`✓ Receta aprobada. Prescrita por: ${doctor} (${centro}).`, 'exito');
        } else if (estado === 'RECHAZADA') {
          this.mostrarToast(`Receta emitida por ${doctor} rechazada.`, 'error');
        } else {
          this.mostrarToast('Receta reabierta para revisión.', 'info');
        }
        await this.cargarRecetas();
      } else {
        this.mostrarToast('No se pudo validar la receta.', 'error');
      }
    } catch {
      this.mostrarToast('Error de conexión con el servicio de recetas.', 'error');
    }
  }

  // =========================================================================
  // FRACCIONAMIENTO DE LOTE EN DEAD ZONE
  // =========================================================================

  async fraccionarLote(loteId: number) {
    try {
      const res = await fetch(`${this.apiUrl}/lotes/${loteId}/fraccionar`, {
        method: 'PATCH',
      });

      if (res.ok) {
        this.mostrarToast('Lote transferido a fraccionamiento municipal. Venta en caja sellada bloqueada.', 'exito');
        await this.cargarLotes();
      } else {
        this.mostrarToast('Error al procesar el fraccionamiento.', 'error');
      }
    } catch {
      this.mostrarToast('Error de conexión con el servicio de inventario.', 'error');
    }
  }

  // =========================================================================
  // REINICIAR DATOS DE PRUEBA
  // =========================================================================

  async reiniciarDatosDemo() {
    try {
      const res = await fetch(`${this.apiUrl}/demo/reset`, { method: 'POST' });
      if (res.ok) {
        await this.cargarDatos(false);
        this.mostrarToast('Datos de prueba reiniciados: Stock inicial restaurado.', 'info');
      }
    } catch {
      this.mostrarToast('Error al reiniciar datos.', 'error');
    }
  }

  // =========================================================================
  // NUEVO DESPACHO MANUAL
  // =========================================================================

  registrarNuevoDespacho(e: Event) {
    e.preventDefault();
    if (!this.nuevaDireccion().trim()) {
      alert('Por favor ingresa una dirección de entrega válida.');
      return;
    }

    const nuevo: DespachoAdmin = {
      id: Date.now(),
      folio: this.nuevoFolio() || `DEMO-${Math.floor(100 + Math.random() * 900)}`,
      fecha: new Date().toISOString(),
      total: 2500,
      estado: 'CONFIRMADO',
      estadoDespacho: 'EN_PREPARACION',
      repartidor: 'Equipo Logística Peñalolén',
      horaEstimada: 'Hoy entre 15:00 y 18:00 hrs',
      rutCliente: this.nuevoRut(),
      nombreCliente: this.nuevoNombre(),
      tipoEntrega: 'DESPACHO',
      datosDespacho: {
        direccion: this.nuevaDireccion(),
        sector: this.nuevoSector(),
        indicaciones: this.nuevasIndicaciones(),
        rut: this.nuevoRut(),
        nombre: this.nuevoNombre(),
      },
      items: [
        {
          productoId: 1,
          nombre: 'Producto de prueba A (Paracetamol 500mg)',
          cantidad: 1,
          precioUnitario: 2500,
          subtotal: 2500,
        },
      ],
    };

    const actualizados = [nuevo, ...this.despachos()];
    this.despachos.set(actualizados);
    this.despachoGuardado.set(true);
    this.mostrarToast(`Despacho registrado para ${this.nuevoNombre()} (${nuevo.folio})`, 'exito');
  }

  limpiarFormulario() {
    this.despachoGuardado.set(false);
    this.nuevaDireccion.set('');
    this.nuevasIndicaciones.set('');
  }

  formatearPrecio(v: number): string {
    return '$' + v.toLocaleString('es-CL');
  }

  mostrarToast(texto: string, tipo: 'exito' | 'error' | 'info') {
    this.toast.set({ texto, tipo });
    setTimeout(() => {
      this.toast.set(null);
    }, 4000);
  }
}
