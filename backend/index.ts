import "reflect-metadata";
import { DataSource } from "typeorm";
import { Producto } from "./src/entities/Producto";
import { Lote } from "./src/entities/Lote";
import { Pedido } from "./src/entities/Pedido";
import { PedidoItem } from "./src/entities/PedidoItem";
import app, { setLocalTypeOrmConnected } from "./app";

const port = parseInt(process.env.PORT || "3000", 10);

// Configuración DataSource TypeORM para PostgreSQL local
export const AppDataSource = new DataSource({
  type: "postgres",
  host: process.env.DB_HOST || "localhost",
  port: parseInt(process.env.DB_PORT || "5432", 10),
  username: process.env.DB_USER || "postgres",
  password: process.env.DB_PASSWORD || "admin",
  database: process.env.DB_NAME || "farmacia_db",
  synchronize: true,
  logging: false,
  entities: [Producto, Lote, Pedido, PedidoItem],
  connectTimeoutMS: 2000,
});

// Intentar conexión a PostgreSQL con timeout de 2s. Si no está disponible, continuar en modo in-memory
async function startServer() {
  try {
    const connectPromise = AppDataSource.initialize();
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Timeout conectando a PostgreSQL")), 2000)
    );
    await Promise.race([connectPromise, timeoutPromise]);
    setLocalTypeOrmConnected(true);
    console.log("✅ Conexión a PostgreSQL establecida con éxito.");
  } catch (err: any) {
    console.warn("⚠️ No se pudo conectar a PostgreSQL (Docker apagado o puerto 5432 inaccesible).");
    console.log("ℹ️ Iniciando en MODO DEMOSTRACIÓN con almacenamiento en memoria.");
  }

  app.listen(port, () => {
    console.log(`🚀 Servidor backend corriendo en http://localhost:${port}`);
    console.log(`📡 Endpoints disponibles en http://localhost:${port}/api/productos y /api/lotes`);
  });
}

startServer();
