# Farmacias Comunitarias de Peñalolén (Cormup) — MVP `v0.1.0`

Plataforma digital cliente-servidor para la gestión de inventario farmacéutico, compra comunitaria con stock en tiempo real y logística de despacho territorial de las **Farmacias Comunitarias de la Corporación Municipal de Peñalolén (Cormup)**.  
Proyecto desarrollado para la asignatura **Ingeniería de Software (`TICS331`)** — Universidad Adolfo Ibáñez (UAI).

---

## Resumen de la Release `v0.1.0`

El MVP (`v0.1.0`) integra cuatro historias centrales de operación y deja preparado el repositorio para continuidad TI:

- **HU-01 (Catálogo y Stock en Vivo):** Búsqueda de medicamentos por nombre, principio activo, código o categoría en `frontend-farmacia` (`:4200`) con estado `Agotado` automático cuando el stock elegible es cero.
- **HU-02 (Compra Atómica con Pago Simulado):** Recálculo de montos y validación de stock exclusivamente en el servidor (`POST /api/pedidos/simular`), generación de folio ante pago aprobado y resguardo íntegro del stock ante pago rechazado.
- **HU-03 (Bodega FEFO, Dead Zone y Recetas):** Control por lotes bajo criterio **FEFO** (*First Expire, First Out*), exclusión de lotes vencidos, bloqueo de venta por caja en ***Dead Zone* (< 3 meses)** con fraccionamiento, gestión CRUD/CSV de medicamentos y validación humana de recetas médicas por Químico Farmacéutico.
- **HU-04 (Despacho por Macrosectores con RBAC):** Portal operativo `frontend-delivery` (`:4201`) con alternador entre **Conductor de Reparto** y **Químico Farmacéutico**, segmentación por macrosectores (*Peñalolén Alto*, *Peñalolén Nuevo*, *San Luis*), priorización de 1 a 3 días hábiles, ruta semanal y trazabilidad `EN_PREPARACION -> EN_RUTA -> ENTREGADO`.
- **Alcance Postergado:** **HU-05** (Chatbot WhatsApp, carpeta reservada [`bot-whatsapp/`](./bot-whatsapp/)) y **HU-06** (reportería e integraciones externas avanzadas).

---

## Stack Tecnológico

| Capa | Tecnología Real en el Repositorio | Puerto |
| :--- | :--- | :--- |
| **Portal Vecinos** | Angular 22 + Tailwind CSS v4 (`frontend-farmacia/`) | `4200` |
| **Portal Operativo (QF / Reparto)** | Angular 22 + Tailwind CSS v4 (`frontend-delivery/`) | `4201` |
| **API Backend & Reglas de Negocio** | Node.js + Express 5 + TypeScript (`tsx`) + TypeORM (`backend/`) | `3000` |
| **Base de Datos Relacional** | PostgreSQL 15 en Docker (`docker-compose.yml` -> `postgres_farmacia`) | `5432` |
| **Pruebas Automatizadas** | `node:test` + `node:assert/strict` vía `tsx` (`backend/test/farmacia.test.ts`) | — |

---

## Inicio Rápido (Quick Start)

### 1. Configurar variables de entorno y levantar PostgreSQL con Docker

```bash
cp .env.example .env
docker compose up -d
```

> Si Docker no está disponible, el backend inicia igualmente en modo demostración con almacenamiento en memoria y datos sintéticos cargados automáticamente.

### 2. Levantar Backend API (`:3000`) y ejecutar pruebas

```bash
cd backend
npm install
npm test
npm run dev
```

### 3. Levantar los Portales Web (`:4201` y `:4200`)

En dos terminales adicionales desde la raíz del proyecto:

```bash
# Terminal 2: Portal Químico Farmacéutico y Conductor de Reparto
cd frontend-delivery && npm install && npx ng serve --port 4201

# Terminal 3: Portal Ciudadano (Tienda Vecinos)
cd frontend-farmacia && npx ng serve --port 4200
```

> **Nota (Windows):** `frontend-farmacia/node_modules` apunta por symlink a `../frontend-delivery/node_modules`. Si trabaja en Windows sin symlinks, elimine ese enlace y ejecute `npm install` dentro de `frontend-farmacia/`.

---

## Documentación del Proyecto

| Documento / Carpeta | Descripción | Enlace Directo |
| :--- | :--- | :--- |
| **Guía de Continuidad Operativa** | Instalación, variables de entorno, datos y usuarios sintéticos, pruebas (`P-01` a `P-05`), respaldos, operación y requisitos de paso a piloto productivo (`#12`, `#15`, `#18`). | [`docs/guia_continuidad.md`](./docs/guia_continuidad.md) |
| **Diagrama de Contexto** | Diagrama Mermaid de actores (Vecino, QF, Repartidor), módulos de la plataforma y pasarela de pago simulada. | [`docs/arquitectura/diagrama_contexto.md`](./docs/arquitectura/diagrama_contexto.md) |
| **Diagrama de Despliegue** | Diagrama Mermaid basado en `docker-compose.yml` con contenedores, procesos, puertos y flujos reales. | [`docs/arquitectura/diagrama_despliegue.md`](./docs/arquitectura/diagrama_despliegue.md) |
| **Carpeta de Arquitectura** | Diagramas técnicos de contexto y despliegue del sistema. | [`docs/arquitectura/`](./docs/arquitectura/) |
| **Carpeta de Informes** | Repositorio destinado a los PDFs oficiales de las Entregas 1 y 2. | [`docs/informes/`](./docs/informes/) |
| **Plantilla de Entorno** | Variables de entorno de ejemplo (sin secretos reales). | [`.env.example`](./.env.example) |
