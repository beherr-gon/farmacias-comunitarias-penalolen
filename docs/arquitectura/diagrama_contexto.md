# Diagrama de Contexto — Farmacias Comunitarias de Peñalolén (v0.1.0)

Este documento describe el contexto del sistema para el **MVP Release `v0.1.0`** de la plataforma digital de **Farmacias Comunitarias de Peñalolén (Cormup)**, mostrando los actores que interactúan con ella, los módulos que componen la solución y la integración con la pasarela de pago simulada.

## Diagrama de Contexto (Mermaid)

```mermaid
flowchart LR
  vecino["Vecino / Paciente Crónico"]
  qf["Químico Farmacéutico"]
  repartidor["Conductor de Reparto"]

  subgraph sistema["Plataforma Farmacias Comunitarias de Peñalolén - Cormup (v0.1.0)"]
    portal_vecino["Portal Ciudadano - Tienda Vecinos<br/>(frontend-farmacia :4200)"]
    portal_ops["Portal Operativo Interno - RBAC<br/>(frontend-delivery :4201)"]
    api["API REST Backend Node.js / Express<br/>(backend :3000)"]
    bd[("Base de Datos Relacional<br/>PostgreSQL 15 (:5432)")]
  end

  pasarela["Pasarela de Pago Simulada<br/>(Módulo de Simulación APROBADO/RECHAZADO)"]

  vecino -->|"Consulta catálogo, precio social,<br/>carrito, compra y seguimiento por folio"| portal_vecino
  qf -->|"Gestiona catálogo y CSV, lotes FEFO,<br/>Dead Zone y valida recetas médicas"| portal_ops
  repartidor -->|"Visualiza pedidos por macrosector,<br/>ruta semanal y actualiza estado de entrega"| portal_ops

  portal_vecino -->|"HTTP REST / JSON"| api
  portal_ops -->|"HTTP REST / JSON"| api
  api <-->|"TypeORM / SQL<br/>(o fallback en memoria)"| bd
  api <-->|"Simulación de autorización<br/>(POST /api/pedidos/simular)"| pasarela
```

## Actores y Responsabilidades

| Actor | Interfaz de Acceso | Operaciones Principales en la v0.1.0 |
| :--- | :--- | :--- |
| **Vecino / Paciente Crónico** | Portal Ciudadano (`http://localhost:4200`) | Buscar medicamentos y verificar stock en vivo (`HU-01`), simular compra con cálculo de precio en servidor (`HU-02`), iniciar sesión demo (`11.111.111-1`), revisar historial y seguir despacho por folio (`DEMO-001`). |
| **Químico Farmacéutico (QF)** | Portal Operativo (`http://localhost:4201`, rol *Químico Farmacéutico*) | Consultar y gestionar inventario por lotes bajo criterio FEFO (`HU-03`), bloquear venta por caja y fraccionar lotes en *Dead Zone* (< 90 días), crear/editar productos e importar/exportar planillas CSV, validar o rechazar recetas médicas prescritas, revisar balances y estadísticas. |
| **Conductor de Reparto** | Portal Operativo (`http://localhost:4201`, rol *Conductor Reparto*) | Visualizar únicamente pedidos confirmados para despacho, filtrar y ordenar automáticamente por prioridad médica (1 a 3 días hábiles), sector (Peñalolén Alto, Nuevo, San Luis) y fecha (`HU-04`), armar ruta semanal, actualizar estado `EN_PREPARACION -> EN_RUTA -> ENTREGADO` con recepción conforme y consultar ubicaciones físicas en bodega en modo solo lectura. |
| **Pasarela de Pago Simulada** | Integrada en `POST /api/pedidos/simular` | Emula respuesta `APROBADO` (genera folio y rebaja stock FEFO) o `RECHAZADO` (conserva stock intacto sin folio) para validar transacciones sin cobro real. |

## Alcance Externo y Evolución Post-MVP

- **Pasarela de pago oficial:** En piloto productivo, la pasarela simulada será reemplazada por una pasarela bancaria/municipal oficial con comunicación **TLS**, verificación criptográfica de callbacks y manejo de reintentos idempotentes (ver **Ticket #12** en [`docs/guia_continuidad.md`](../guia_continuidad.md)).
- **Canales diferidos:** La carpeta `bot-whatsapp/` queda reservada en el repositorio para implementar la historia **HU-05** (asistente de consultas en WhatsApp) en iteraciones posteriores.
