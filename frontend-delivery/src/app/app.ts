import { Component, OnInit, signal, computed } from '@angular/core';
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
  prioridadFefo: number;
  elegibleParaVenta: boolean;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  private apiUrl = 'http://localhost:3000/api';

  // Pestaña activa: 'delivery' | 'bodega' | 'balances' | 'estadisticas' | 'nuevo-despacho'
  tabActiva = signal<'delivery' | 'bodega' | 'balances' | 'estadisticas' | 'nuevo-despacho'>('delivery');

  // Datos de Despacho y Reparto (HU-04)
  despachos = signal<DespachoAdmin[]>([]);
  filtroSector = signal<string>('todos');
  filtroEstado = signal<string>('todos');
  cargandoDespachos = signal<boolean>(false);

  // Datos de Bodega e Inventario FEFO (HU-03)
  lotes = signal<LoteAdmin[]>([]);
  cargandoLotes = signal<boolean>(false);

  // Formulario de Nuevo Despacho
  nuevoFolio = signal<string>('DEMO-001');
  nuevaDireccion = signal<string>('');
  nuevoSector = signal<string>('alto');
  nuevasIndicaciones = signal<string>('');
  nuevoNombre = signal<string>('Juan Pérez González');
  nuevoRut = signal<string>('11.111.111-1');
  despachoGuardado = signal<boolean>(false);

  // Notificaciones Toast
  toast = signal<{ texto: string; tipo: 'exito' | 'error' | 'info' } | null>(null);

  // Computeds para métricas de Delivery
  totalDespachos = computed(() => this.despachos().length);
  despachosEnPreparacion = computed(() => this.despachos().filter(d => d.estadoDespacho === 'EN_PREPARACION').length);
  despachosEnRuta = computed(() => this.despachos().filter(d => d.estadoDespacho === 'EN_RUTA').length);
  despachosEntregados = computed(() => this.despachos().filter(d => d.estadoDespacho === 'ENTREGADO').length);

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
    return list;
  });

  // Computeds para Bodega FEFO
  totalLotes = computed(() => this.lotes().length);
  lotesVencidos = computed(() => this.lotes().filter(l => l.vencido).length);
  totalUnidadesStock = computed(() => this.lotes().reduce((sum, l) => sum + (l.vencido ? 0 : l.cantidad), 0));

  ngOnInit() {
    this.cargarDespachos();
    this.cargarLotes();
  }

  async cargarDespachos() {
    this.cargandoDespachos.set(true);
    try {
      const res = await fetch(`${this.apiUrl}/despachos`);
      if (res.ok) {
        const data = await res.json();
        this.despachos.set(data);
      }
    } catch (err) {
      console.warn('Error cargando despachos:', err);
    } finally {
      this.cargandoDespachos.set(false);
    }
  }

  async cargarLotes() {
    this.cargandoLotes.set(true);
    try {
      const res = await fetch(`${this.apiUrl}/lotes`);
      if (res.ok) {
        const data = await res.json();
        this.lotes.set(data);
      }
    } catch (err) {
      console.warn('Error cargando lotes:', err);
    } finally {
      this.cargandoLotes.set(false);
    }
  }

  // HU-04: Cambio de estado de despacho para repartidores
  async cambiarEstadoDespacho(folio: string, nuevoEstado: 'EN_PREPARACION' | 'EN_RUTA' | 'ENTREGADO') {
    try {
      const repartidor = nuevoEstado === 'EN_RUTA' 
        ? 'Carlos Muñoz • Furgón Comunal Peñalolén #3' 
        : nuevoEstado === 'ENTREGADO' 
          ? 'Carlos Muñoz • Recepción Conforme' 
          : 'Equipo Farmacia Central';

      const res = await fetch(`${this.apiUrl}/pedidos/${folio}/estado`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ estadoDespacho: nuevoEstado, repartidor }),
      });

      if (res.ok) {
        this.mostrarToast(`Estado de pedido ${folio} actualizado a ${nuevoEstado}.`, 'exito');
        await this.cargarDespachos();
      } else {
        this.mostrarToast('No se pudo actualizar el estado en el servidor.', 'error');
      }
    } catch {
      this.mostrarToast('Error al conectar con la API de despacho.', 'error');
    }
  }

  // Reiniciar datos de demo (P-01 a P-04)
  async reiniciarDatosDemo() {
    try {
      const res = await fetch(`${this.apiUrl}/demo/reset`, { method: 'POST' });
      if (res.ok) {
        await this.cargarDespachos();
        await this.cargarLotes();
        this.mostrarToast('Datos de prueba reiniciados: Stock restaurado a 10 unidades.', 'info');
      }
    } catch {
      this.mostrarToast('Error al reiniciar datos.', 'error');
    }
  }

  // Registrar nueva orden manual de despacho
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
