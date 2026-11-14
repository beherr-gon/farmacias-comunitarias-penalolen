import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, OneToMany } from "typeorm";
import { PedidoItem } from "./PedidoItem";

@Entity("pedidos")
export class Pedido {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "varchar", unique: true })
  folio!: string;

  @CreateDateColumn()
  fecha!: Date;

  @Column({ type: "int" })
  total!: number;

  @Column({ type: "varchar", default: "CONFIRMADO" })
  estado!: string; // 'CONFIRMADO' | 'RECHAZADO' | 'PENDIENTE'

  @Column({ type: "varchar", default: "PAGO_SIMULADO" })
  metodoPago!: string;

  @Column({ type: "varchar", default: "RETIRO" })
  tipoEntrega!: string; // 'RETIRO' | 'DESPACHO'

  @Column({ type: "json", nullable: true })
  datosDespacho!: any;

  @OneToMany(() => PedidoItem, (item) => item.pedido, { cascade: true, eager: true })
  items!: PedidoItem[];
}
