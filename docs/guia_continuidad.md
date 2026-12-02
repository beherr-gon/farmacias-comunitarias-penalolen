# Guía de Continuidad Operativa — Farmacias Comunitarias de Peñalolén (Cormup)

**Versión del producto:** MVP Release `v0.1.0`  
**Contraparte:** Corporación Municipal de Peñalolén (Cormup) — Dirección de Salud  
**Contexto académico:** Proyecto de Ingeniería de Software (`TICS331`), Universidad Adolfo Ibáñez (UAI)

Esta guía entrega al equipo de TI municipal y a futuros equipos de desarrollo las instrucciones verificadas para instalar, operar, probar, respaldar y evolucionar hacia piloto productivo el sistema **Farmacias Comunitarias de Peñalolén**.

---

## 1. Resumen del MVP (`v0.1.0`)

La versión `v0.1.0` reemplaza el flujo histórico desconectado basado en planillas estáticas y validación manual en Tesorería por una plataforma cliente-servidor desacoplada con cálculo transaccional en el servidor, control de inventario por lotes y seguimiento de reparto territorial.

### 1.1 Alcance Implementado

| Historia / Módulo | Prioridad | Estado en `v0.1.0` | Capacidades Implementadas y Verificadas |
| :--- | :--- | :--- | :--- |
| **HU-01 — Catálogo y Stock en Vivo** | Must Have | Implementada | Buscador por nombre comercial, principio activo, código o categoría (`GET /api/productos`), ordenamiento por rotación, detalle del fármaco, indicador de receta médica y marcado automático de productos con stock `0` como **`Agotado`** con bloqueo de compra. |
| **HU-02 — Compra Atómica con Pago Simulado** | Must Have | Implementada | Carrito ciudadano en `frontend-farmacia` (`:4200`) y confirmación en `POST /api/pedidos/simular` con recálculo de precios y stock exclusivamente en el backend, generación de folio único ante pago `APROBADO`, descuento FEFO y conservación intacta del stock/carrito ante pago `RECHAZADO`. |
| **HU-03 — Bodega FEFO, Dead Zone y Recetas** | Must Have | Implementada | Tablero de inventario por lotes (`GET /api/lotes`) ordenado por vencimiento próximo (**FEFO — First Expire, First Out**), exclusión automática de lotes vencidos, alerta y bloqueo de venta por caja en ***Dead Zone* (< 3 meses / 90 días)** con fraccionamiento (`PATCH /api/lotes/:id/fraccionar`), gestión CRUD e importación/exportación CSV de medicamentos (`/api/productos`, `/api/productos/importar-csv`) y validación de recetas médicas indicando médico prescriptor (`PATCH /api/recetas/:id/validar`). |
| **HU-04 — Despacho por Macrosectores con RBAC** | Should Have | Implementada | Portal operativo en `frontend-delivery` (`:4201`) con conmutador de rol (**Conductor Reparto** y **Químico Farmacéutico**), segmentación por macrosectores (**Peñalolén Alto**, **Peñalolén Nuevo**, **San Luis**), ordenamiento automático por prioridad médica (1 a 3 días hábiles), sector y fecha de compra, generación de ruta semanal, transición de estados `EN_PREPARACION -> EN_RUTA -> ENTREGADO` (`PATCH /api/pedidos/:folio/estado`) con recepción conforme y seguimiento en tiempo real para el vecino. |

### 1.2 Alcance Postergado (Fuera de `v0.1.0`)

- **HU-05 (Could Have — Chatbot WhatsApp):** Consulta automatizada de disponibilidad de stock y estado de despacho vía WhatsApp para vecinos. En el repositorio existe únicamente la carpeta reservada [`bot-whatsapp/`](../bot-whatsapp/) sin código implementado.
- **HU-06 (Post-MVP — Integraciones Externas y Reportería Avanzada):** Integración con sistemas clínicos/ERP externos de Cormup y módulo de analítica histórica extendida sobre base de datos productiva.

### 1.3 Vistas de Arquitectura Relacionadas

Para comprender el contexto funcional y el despliegue físico de los servicios de esta versión, revise ambos diagramas en Mermaid:

- [Diagrama de Contexto](./arquitectura/diagrama_contexto.md) — Actores (Vecino, Químico Farmacéutico, Conductor de Reparto), módulos de la plataforma y pasarela de pago simulada.
- [Diagrama de Despliegue](./arquitectura/diagrama_despliegue.md) — Topología real de contenedores Docker (`postgres_farmacia`), backend Node.js/Express y portales Angular 22.

---

## 2. Requisitos Previos e Instalación Paso a Paso

### 2.1 Requisitos Previos

| Herramienta | Versión Mínima Recomendada | Versión Verificada en Desarrollo | Uso |
| :--- | :--- | :--- | :--- |
| **Node.js** | `v20.17+` | `v24.21.0` | Ejecución del backend (`tsx`) y servidores Angular (`ng serve`) |
| **npm** | `v10+` | `v11.19.0` | Gestión de dependencias y scripts (`npm test`, `npm run dev`) |
| **Docker & Docker Compose** | Docker `24+` / Compose `v2+` | Docker `29.4.0` / Compose `v5.1.2` | Contenedor `postgres_farmacia` (`postgres:15`) |
| **Git** | `2.30+` | — | Control de versiones y despliegue de código |

> **Nota sobre `frontend-farmacia/node_modules`:** En el repositorio actual, `frontend-farmacia/node_modules` es un enlace simbólico (`symlink`) hacia `../frontend-delivery/node_modules`. Por lo tanto, al instalar dependencias primero en `frontend-delivery`, ambos frontends quedan listos en macOS/Linux. En sistemas Windows sin symlinks habilitados, elimine el enlace simbólico y ejecute `npm install` por separado dentro de `frontend-farmacia/`.

### 2.2 Configuración de Variables de Entorno (Valores de Ejemplo)

1. Copie la plantilla segura de variables de entorno en la raíz del proyecto:

```bash
cp .env.example .env
```

2. Edite `.env` manteniendo los valores de ejemplo para desarrollo local (o definiendo una contraseña local propia):

| Variable | Valor de Ejemplo | Descripción |
| :--- | :--- | :--- |
| `POSTGRES_USER` | `postgres` | Usuario de la base de datos en el contenedor `postgres_farmacia`. |
| `POSTGRES_PASSWORD` | `CAMBIAR_PASSWORD_SEGURA_LOCAL` | Contraseña de PostgreSQL usada por Docker Compose (`postgres:15`). |
| `POSTGRES_DB` | `farmacia_db` | Nombre de la base de datos relacional creada al iniciar el volumen `pgdata`. |
| `DB_HOST` | `localhost` | Host donde el backend busca PostgreSQL. |
| `DB_PORT` | `5432` | Puerto expuesto por el contenedor PostgreSQL. |
| `DB_USER` | `postgres` | Usuario usado por TypeORM en `backend/index.ts`. |
| `DB_PASSWORD` | `CAMBIAR_PASSWORD_SEGURA_LOCAL` | Contraseña usada por TypeORM (debe coincidir con `POSTGRES_PASSWORD`). |
| `DB_NAME` | `farmacia_db` | Base de datos usada por TypeORM. |
| `PORT` | `3000` | Puerto HTTP de referencia del backend (`backend/index.ts` escucha en `3000`). |
| `API_URL` | `http://localhost:3000/api` | URL base consumida por los frontends en desarrollo local. |

> **Importante:** En `docker-compose.yml`, si no existe `.env` o no se exportan variables, `POSTGRES_PASSWORD` toma el fallback local documentado para demo. Antes de cualquier ambiente compartido o piloto, defina valores propios en `.env` y **nunca suba `.env` a Git**.

### 2.3 Instalación y Arranque Paso a Paso

#### Paso 1 — Levantar la Base de Datos PostgreSQL (Docker Compose)

Desde la raíz del repositorio:

```bash
docker compose up -d
```

Verifique que el contenedor `postgres_farmacia` esté activo:

```bash
docker compose ps
```

> **Comportamiento sin Docker:** Si Docker está detenido o el puerto `5432` no responde en 2 segundos, el backend registra una advertencia en consola e inicia automáticamente en **Modo Demostración con almacenamiento en memoria**, manteniendo operativas todas las rutas API y datos sintéticos.

#### Paso 2 — Instalar Dependencias y Levantar el Backend API (`:3000`)

En una primera terminal:

```bash
cd backend
npm install
set -a && [ -f ../.env ] && source ../.env && set +a
npm run dev
```

*(En Windows PowerShell o si usa los valores locales por defecto, puede ejecutar simplemente `cd backend && npm install && npm run dev`.)*

Verifique la salud de la API:

```bash
curl -s http://localhost:3000/api/status
```

#### Paso 3 — Instalar Dependencias y Levantar el Portal Operativo (`:4201`)

En una segunda terminal:

```bash
cd frontend-delivery
npm install
npx ng serve --port 4201
```

Acceso: `http://localhost:4201`

#### Paso 4 — Levantar el Portal Ciudadano — Tienda Vecinos (`:4200`)

En una tercera terminal:

```bash
cd frontend-farmacia
# Solo si no usa el symlink hacia ../frontend-delivery/node_modules:
# npm install
npx ng serve --port 4200
```

Acceso: `http://localhost:4200`

### 2.4 Puertos Expuestos y Endpoints Principales

| Servicio / Contenedor | Puerto | URL / Conexión Local |
| :--- | :--- | :--- |
| **PostgreSQL 15 (`postgres_farmacia`)** | `5432` | `localhost:5432` (BD `farmacia_db`) |
| **Backend API (`muni-backend`)** | `3000` | `http://localhost:3000` / `http://localhost:3000/api/*` |
| **Portal Vecinos (`frontend-farmacia`)** | `4200` | `http://localhost:4200` |
| **Portal Operativo (`frontend-delivery`)** | `4201` | `http://localhost:4201` |

Endpoints clave expuestos en `backend/index.ts`:
- `GET /api/status` — Estado del servidor y modo de persistencia.
- `GET /api/productos` y `GET /api/productos/:id` — Búsqueda de catálogo y detalle (`HU-01`).
- `POST /api/productos`, `PUT /api/productos/:id`, `POST /api/productos/importar-csv` — Gestión de catálogo y carga masiva CSV para QF (`HU-03`).
- `GET /api/lotes` y `PATCH /api/lotes/:id/fraccionar` — Inventario FEFO, *Dead Zone* (< 90 días) y fraccionamiento (`HU-03`).
- `POST /api/pedidos/simular` — Simulación de pago (`APROBADO` / `RECHAZADO`) y rebaja atómica FEFO (`HU-02`).
- `GET /api/pedidos`, `GET /api/pedidos/rut/:rut`, `GET /api/pedidos/:folio` — Consulta de pedidos y seguimiento.
- `GET /api/despachos` y `PATCH /api/pedidos/:folio/estado` — Gestión de repartos (`EN_PREPARACION`, `EN_RUTA`, `ENTREGADO`) (`HU-04`).
- `GET /api/recetas` y `PATCH /api/recetas/:id/validar` — Revisión y validación de recetas médicas por QF.
- `POST /api/demo/reset` — Restaura los datos sintéticos iniciales.

---

## 3. Datos Sintéticos y Usuarios de Prueba

### 3.1 Poblado Automático y Reinicio de Datos Sintéticos

El sistema **no requiere scripts SQL externos para poblar la demostración**: al instanciarse `FarmaciaService` en `backend/src/services/FarmaciaService.ts`, el método `resetSeedData()` carga automáticamente datos 100% sintéticos:

- **9 medicamentos comunales** (`MED-001` a `MED-009`), incluyendo:
  - `MED-001` (*Producto de prueba A - Paracetamol 500mg*): 10 unidades elegibles (`6` en `LOTE-2026-A` con prioridad FEFO #1 y dentro de *Dead Zone*, `4` en `LOTE-2027-B` FEFO #2) más `5` unidades en un lote vencido (`LOTE-2025-V`, excluido de venta).
  - `MED-002` (*Ibuprofeno 400mg*): `0` unidades (`Agotado`).
  - Fármacos con receta obligatoria (`Amoxicilina 500mg`, `Salbutamol Aerosol 100mcg`) y crónicos (`Losartán 50mg`, `Metformina 850mg`, `Omeprazol 20mg`, `Loratadina 10mg`, `Paracetamol Infantil Jarabe`).
- **3 recetas médicas sintéticas** (`REC-2026-089`, `REC-2026-074`, `REC-2026-095`) con médico prescriptor e institución ficticia de Peñalolén.
- **1 despacho activo inicial** con folio **`DEMO-001`** asignado al macrosector `Peñalolén Alto` en estado `EN_RUTA`.

Para restaurar estos datos tras pruebas de compra o despacho:

```bash
curl -X POST http://localhost:3000/api/demo/reset
```

También puede presionarse el botón **Reiniciar Datos** en la barra superior de `http://localhost:4201`.

### 3.2 Credenciales y Accesos Ficticios de Prueba (3 Perfiles)

> **Advertencia:** Todas las identidades, RUT, direcciones y claves listadas son **ficticias** y exclusivas para pruebas funcionales del MVP `v0.1.0`.

| Perfil | Portal de Acceso | Método de Autenticación / Selección (v0.1.0) | Credenciales / Identidad Ficticia | Capacidades y Restricciones |
| :--- | :--- | :--- | :--- | :--- |
| **Vecino / Paciente Crónico** | `http://localhost:4200` (Botón *Ingresar*) | Inicio de sesión demo en cliente (`ejecutarLogin()`) | **RUT:** `11.111.111-1`<br>**Contraseña:** `1111`<br>*(Nombre: Juan Pérez González — Peñalolén Alto)* | Catálogo, carrito, simulación de pago, perfil, recetas y seguimiento por folio (`DEMO-001`). |
| **Químico Farmacéutico (QF)** | `http://localhost:4201` | Conmutador de rol superior → **Químico Farmacéutico** *(sin login en v0.1.0; ver Ticket #15)* | **Usuario simulado:** `Dra. Marcela Paz • QF Reg. 4821` | Acceso total a **Despacho**, **Bodega e Inventario** (FEFO, *Dead Zone*, fraccionamiento, crear/editar medicamento, CSV), **Validación de Recetas**, **Balances** y **Estadísticas**. |
| **Conductor de Reparto** | `http://localhost:4201` | Conmutador de rol superior → **Conductor Reparto** *(sin login en v0.1.0; ver Ticket #15)* | **Usuario simulado:** `Carlos Muñoz • Furgón Comunal #3` | Acceso a **Despacho** (ordenamiento por prioridad/sector/fecha, ruta semanal, cambio a `EN_RUTA`/`ENTREGADO` con recepción conforme) y **Bodega (Ubicaciones)** en modo solo lectura. Sin acceso a validación de recetas, balances ni estadísticas. |

---

## 4. Ejecución de Pruebas Automatizadas

El backend utiliza el corredor nativo de pruebas de Node.js (`node:test`) ejecutado vía `tsx` sobre `backend/test/farmacia.test.ts`.

### 4.1 Comando Exacto

```bash
cd backend
npm test
```

*(Ejecuta internamente `tsx --test test/**/*.test.ts`.)*

### 4.2 Casos Cubiertos (P-01 a P-05) y Resultado Esperado

| Caso | Historia | Escenario Verificado en `backend/test/farmacia.test.ts` | Resultado Esperado |
| :--- | :--- | :--- | :--- |
| **P-01** | HU-01 | Consulta producto con stock (`Paracetamol`, id `1`, precio `$2.500`, stock `10`) y variación con stock cero (`Ibuprofeno`, `agotado: true`). | Pasa (2 pruebas) |
| **P-02** | HU-02 | Carrito válido con stock `10` y pago simulado `APROBADO` por `1` unidad: genera folio `DEMO-XXX`, estado `CONFIRMADO` y rebaja stock a `9`. | Pasa |
| **P-03** | HU-02 | Carrito con stock `10` y pago simulado `RECHAZADO`: retorna `exito: false`, `folio: null` y conserva el stock en `10`. | Pasa |
| **P-04** | HU-03 | Inventario con lote vencido (`LOTE-2025-V`) y dos lotes elegibles (`LOTE-2026-A` y `LOTE-2027-B`): descuenta exclusivamente de `LOTE-2026-A` (FEFO) de `6` a `5` unidades y mantiene intactas las `5` del lote vencido. | Pasa |
| **P-05** | HU-04 | Actualiza despacho `DEMO-001` a `EN_RUTA` con trazabilidad de repartidor y luego a `ENTREGADO`. | Pasa |

**Salida esperada en consola:**

```text
ℹ tests 6
ℹ suites 5
ℹ pass 6
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

### 4.3 Verificación de Compilación de Frontends

Antes de generar un release o desplegar, verifique que ambos frontends Angular compilen sin errores:

```bash
cd frontend-delivery && npm run build
cd ../frontend-farmacia && npm run build
```

---

## 5. Operación Básica y Mantenimiento

### 5.1 Reinicio de Servicios

- **Reiniciar solo PostgreSQL:**

```bash
docker compose restart db
```

- **Reiniciar todo el entorno local:**
  1. Detener las terminales de `frontend-farmacia`, `frontend-delivery` y `backend` con `Ctrl + C`.
  2. Si el contenedor PostgreSQL estaba detenido: `docker compose up -d`.
  3. Levantar en orden: `backend` (`:3000`) -> `frontend-delivery` (`:4201`) -> `frontend-farmacia` (`:4200`).
- **Reiniciar datos de demostración sin bajar procesos:**

```bash
curl -X POST http://localhost:3000/api/demo/reset
```

### 5.2 Revisión de Logs y Salud del Sistema

- **Logs de PostgreSQL:**

```bash
docker compose logs -f --tail=100 db
```

- **Estado de la API Backend:**

```bash
curl -i http://localhost:3000/api/status
```

  - Si `modoPersistencia` devuelve `"PostgreSQL (TypeORM)"`, la conexión al puerto `5432` está activa.
  - Si devuelve `"En memoria (Demo Standalone)"`, el backend no alcanzó PostgreSQL en el arranque y está operando en memoria.

### 5.3 Respaldo y Restauración de Base de Datos

- **Generar respaldo lógico SQL (dump) desde el contenedor `postgres_farmacia`:**

```bash
mkdir -p backups
docker exec -t postgres_farmacia pg_dump -U postgres -d farmacia_db > "backups/farmacia_db_$(date +%Y%m%d_%H%M%S).sql"
```

- **Restaurar un respaldo existente:**

```bash
cat backups/ARCHIVO_RESPALDO.sql | docker exec -i postgres_farmacia psql -U postgres -d farmacia_db
```

> Guarde los respaldos fuera del repositorio Git y bajo cifrado cuando contengan datos reales.

### 5.4 Solución de Problemas Frecuentes

| Síntoma | Causa Probable | Resolución |
| :--- | :--- | :--- |
| Backend inicia en `"En memoria (Demo Standalone)"` | Docker apagado o contenedor `postgres_farmacia` detenido. | Ejecute `docker compose up -d`, espere ~5s a que `:5432` escuche y reinicie `backend`. |
| Error `EADDRINUSE` en puerto `3000`, `4200` o `4201` | Proceso Node/Angular previo quedó ejecutándose en segundo plano. | Revise procesos con `lsof -i :3000 -i :4200 -i :4201` y detenga el PID correspondiente antes de volver a levantar. |
| Error de módulos faltantes en `frontend-farmacia` (Windows) | Los enlaces simbólicos de Unix no se resolvieron al clonar en Windows. | Elimine el archivo/symlink `frontend-farmacia/node_modules` y ejecute `cd frontend-farmacia && npm install`. |
| Error de CORS en navegador al hacer `PATCH` | Solicitudes `PATCH` enviadas desde un origen bloqueado o middleware CORS incompleto. | Verifique en `backend/index.ts` que `Access-Control-Allow-Methods` incluya `GET, POST, PUT, PATCH, DELETE, OPTIONS` al desplegar cambios con `PATCH` entre orígenes distintos. |
| Producto de prueba aparece con stock `0` tras compras repetidas | Se agotaron las 10 unidades sintéticas de `MED-001` en memoria. | Ejecute `curl -X POST http://localhost:3000/api/demo/reset` o presione **Reiniciar Datos** en `:4201`. |

---

## 6. Seguridad, Riesgos Conocidos y Paso a Piloto Productivo

### 6.1 Controles Implementados en `v0.1.0`

- **OWASP A01 — Broken Access Control (Mitigación parcial en servidor):** El cálculo de montos totales, precios unitarios y validación de stock elegible ocurre íntegramente en `FarmaciaService.simularPedido()` (`backend`), sin confiar en precios enviados por el cliente.
- **OWASP A04 — Insecure Design (Separación visual de roles):** En `frontend-delivery` (`:4201`), el rol **Conductor Reparto** queda bloqueado visualmente para acceder a **Validación de Recetas**, **Balances** y **Estadísticas**, y consulta **Bodega** solo para ubicaciones físicas.
- **Datos sintéticos:** No existen datos personales reales ni secretos productivos en el repositorio.

### 6.2 Requisitos Obligatorios Antes del Piloto Productivo

Antes de conectar el sistema a vecinos reales o red municipal de Cormup, se deben cumplir los siguientes requisitos no negociables:

1. **Pasarela de pago oficial con TLS y reintentos:** Reemplazar `SIMULADO_APROBADO`/`SIMULADO_RECHAZADO` por integración oficial (Webpay Plus / pasarela municipal) bajo **HTTPS/TLS**, validación de firma/token de retorno, llaves de idempotencia ante doble clic y cola de reintentos ante fallos transitorios de red.
2. **Autenticación real y autorización RBAC en el servidor:** Actualmente el login de vecino (`11.111.111-1` / `1111`) y el cambio de rol en `:4201` son controles de demostración en el cliente; los endpoints del backend no validan JWT ni sesiones. En piloto debe exigirse autenticación robusta (JWT/OAuth2/ClaveÚnica o SSO Cormup) y validación estricta de roles en middleware de Express para cada ruta.
3. **Respaldos diarios automatizados y rotación de credenciales:** Configurar cron/job de respaldo diario cifrado con prueba periódica de restauración, eliminar credenciales por defecto en `docker-compose.yml`/`backend/index.ts`, rotar contraseñas de BD y gestionar secretos mediante gestor institucional o variables inyectadas en despliegue.
4. **Endurecimiento de base de datos y CORS:** Desactivar `synchronize: true` en TypeORM usando migraciones versionadas, conectar todas las operaciones de `FarmaciaService` directamente a repositorios transaccionales PostgreSQL (`QueryRunner` con bloqueos pesimistas ante compras concurrentes) y restringir `Access-Control-Allow-Origin` a los dominios oficiales de Peñalolén, habilitando explícitamente el método `PATCH`.
5. **Validación humana obligatoria de recetas médicas:** Ningún medicamento sujeto a control o receta médica (ej. antibióticos, inhaladores broncodilatadores o psicotrópicos) puede liberarse a preparación o despacho sin revisión y aprobación explícita de un **Químico Farmacéutico** titulado y registrado.
6. **Cumplimiento normativo (Ley N° 19.628 e ISP):**
   - **Ley N° 19.628 (Protección de la Vida Privada, Chile):** Los datos de salud, recetas, diagnósticos presuntivos, RUT y domicilios son **datos sensibles**; requieren consentimiento informado del paciente, cifrado en tránsito y en reposo, mínimo privilegio en consultas y registro de auditoría (*audit log*) de accesos.
   - **Instituto de Salud Pública (ISP) / Código Sanitario:** Trazabilidad completa por número de lote y fecha de vencimiento, cuarentena auditable de lotes vencidos, fraccionamiento restringido a dosis unitarias autorizadas por QF y control de cadena de almacenamiento.

### 6.3 Tickets Pendientes de Cierre para Piloto Productivo

El avance hacia ambiente productivo queda formalmente trazado en los siguientes tickets pendientes del tablero del proyecto:

| Ticket | Título / Brecha Identificada | Prioridad | Detalle de Remediación Requerida |
| :--- | :--- | :--- | :--- |
| **#12** | **Integración de Pasarela de Pago Oficial y Transaccionalidad ACID** | Crítica | Reemplazar simulación en `/api/pedidos/simular` por pasarela oficial bajo TLS, firma criptográfica de webhook/callback, idempotencia por intento de pago, manejo de reintentos y bloqueo transaccional en PostgreSQL para compras concurrentes. |
| **#15** | **Autenticación Real y Enforcement RBAC en Backend (Vecino, QF, Repartidor)** | Crítica | Reemplazar login mock del cliente y conmutador libre de roles en `:4201` por emisión de tokens firmados (JWT/SSO), hash de contraseñas (`bcrypt`/`argon2`), middleware RBAC en rutas críticas (`/api/productos`, `/api/lotes/*/fraccionar`, `/api/recetas/*/validar`, `/api/pedidos/*/estado`) y auditoría de acciones por usuario. |
| **#18** | **Endurecimiento Productivo, Respaldos Diarios y Cumplimiento Ley N° 19.628 / ISP** | Alta | Configurar `Dockerfile` productivos con HTTPS/TLS, reemplazar `synchronize: true` por migraciones TypeORM, automatizar respaldos diarios cifrados de `farmacia_db`, establecer rotación periódica de secretos, restringir CORS y formalizar bitácora auditable de validación humana QF sobre recetas médicas. |
