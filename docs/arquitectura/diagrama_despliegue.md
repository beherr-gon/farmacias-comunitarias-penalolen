# Diagrama de Despliegue — Farmacias Comunitarias de Peñalolén (v0.1.0)

Este diagrama refleja la topología real de despliegue del **MVP Release `v0.1.0`**, basada en el archivo [`docker-compose.yml`](../../docker-compose.yml) y los tres servicios Node.js/Angular ejecutados en el entorno de desarrollo/operación local.

## Diagrama de Despliegue (Mermaid)

```mermaid
flowchart TB
  navegador["Cliente Web<br/>(Navegador del Vecino / QF / Repartidor)"]

  subgraph host["Host Local / Servidor de Aplicaciones (Node.js v20+ / Angular 22)"]
    fe_tienda["Servicio SPA Portal Vecinos<br/>frontend-farmacia<br/>Angular 22 + Tailwind CSS v4<br/>Puerto HTTP: 4200"]
    fe_delivery["Servicio SPA Portal Operativo (RBAC)<br/>frontend-delivery<br/>Angular 22 + Tailwind CSS v4<br/>Puerto HTTP: 4201"]
    be_api["Servicio API Backend<br/>backend (Node.js + Express 5 + TypeORM)<br/>FarmaciaService + Simulador de Pago<br/>Puerto HTTP: 3000"]
  end

  subgraph docker_env["Docker Engine (docker-compose.yml)"]
    pg_container["Contenedor: postgres_farmacia<br/>Imagen: postgres:15<br/>Base de datos: farmacia_db<br/>Puerto TCP: 5432:5432"]
    pg_vol[("Volumen persistente Docker<br/>pgdata:/var/lib/postgresql/data")]
  end

  navegador -->|"HTTP (:4200)"| fe_tienda
  navegador -->|"HTTP (:4201)"| fe_delivery
  fe_tienda -->|"API REST JSON<br/>http://localhost:3000/api/*"| be_api
  fe_delivery -->|"API REST JSON<br/>http://localhost:3000/api/*"| be_api
  be_api -->|"TCP / TypeORM (pg)<br/>localhost:5432<br/>(Fallback automático en memoria si :5432 no responde)"| pg_container
  pg_container --- pg_vol
```

## Inventario Real de Nodos y Contenedores

| Componente | Tipo de Ejecución (v0.1.0) | Puerto | Tecnología / Imagen | Rol en el Sistema |
| :--- | :--- | :--- | :--- | :--- |
| **`postgres_farmacia`** (`db`) | Contenedor Docker (`docker-compose.yml`) | `5432` | `postgres:15` | Base de datos relacional para entidades `productos`, `lotes`, `pedidos` y `pedido_items` con volumen persistente `pgdata`. |
| **`backend`** | Proceso Node.js (`tsx index.ts`) | `3000` | Node.js, Express 5, TypeORM, `pg` | Expone `/api/*`, centraliza el cálculo de totales, reglas FEFO / *Dead Zone*, simulación de pago, recetas y despachos. Si `:5432` está inaccesible tras 2s, continúa en modo demostración en memoria. |
| **`frontend-farmacia`** | Dev/SSR Server Angular (`ng serve`) | `4200` | Angular 22, Tailwind CSS v4 | Portal público de vecinos (catálogo, buscador, carrito, simulación de compra, perfil y seguimiento). |
| **`frontend-delivery`** | Dev/SSR Server Angular (`ng serve`) | `4201` | Angular 22, Tailwind CSS v4 | Portal operativo interno con alternador de roles (*Conductor Reparto* y *Químico Farmacéutico*). |

## Notas de Evolución a Piloto Productivo

1. **Contenedorización completa:** En la `v0.1.0`, `docker-compose.yml` orquesta exclusivamente `postgres_farmacia` (`postgres:15`). Para despliegue municipal productivo se recomienda incorporar `Dockerfile` para `backend`, `frontend-farmacia` y `frontend-delivery` detrás de un proxy reverso (Nginx/Caddy) con terminación **HTTPS/TLS**.
2. **Migraciones de esquema:** Actualmente `AppDataSource` en [`backend/index.ts`](../../backend/index.ts) usa `synchronize: true`. Antes de operar datos reales en producción debe desactivarse y reemplazarse por migraciones versionadas de TypeORM.
3. **Resiliencia ante desconexión de BD:** El arranque con fallback a almacenamiento en memoria facilita demos sin Docker, pero en producción debe configurarse política *fail-fast* para impedir transacciones sin persistencia ACID en PostgreSQL.
