import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-formulario-despacho',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './formulario-despacho.html',
  styleUrl: './formulario-despacho.css',
})
export class FormularioDespacho {
  folio = signal<string>('DEMO-001');
  direccion = signal<string>('');
  sector = signal<string>('alto');
  indicaciones = signal<string>('');
  
  despachoConfirmado = signal<boolean>(false);
  cargando = signal<boolean>(false);
  mensajeInfo = signal<string | null>(null);

  sectores = [
    { id: 'alto', nombre: 'Peñalolén Alto (Sector Cordillera)', descripcion: 'Ruta 1 - Despacho prioritario' },
    { id: 'nuevo', nombre: 'Peñalolén Nuevo (Sector Central)', descripcion: 'Ruta 2 - Distribución general' },
    { id: 'san_luis', nombre: 'San Luis (Sector Poniente)', descripcion: 'Ruta 3 - Cobertura comunitaria' },
  ];

  confirmarDespacho(e: Event) {
    e.preventDefault();
    if (!this.direccion().trim()) {
      alert('Por favor ingresa una dirección de entrega válida.');
      return;
    }

    this.cargando.set(true);
    setTimeout(() => {
      this.despachoConfirmado.set(true);
      this.cargando.set(false);
    }, 600);
  }

  nuevoDespacho() {
    this.despachoConfirmado.set(false);
    this.direccion.set('');
    this.indicaciones.set('');
  }
}
