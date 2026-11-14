import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from "typeorm";
import { Pedido } from "./Pedido";
import { Producto } from "./Producto";

@Entity("pedido_items")
export class PedidoItem {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Pedido, (pedido) => pedido.items, { onDelete: "CASCADE" })
  @JoinColumn({ name: "pedidoId" })
  pedido!: Pedido;

  @Column({ type: "int", nullable: true })
  pedidoId!: number;

  @ManyToOne(() => Producto, { eager: true })
  @JoinColumn({ name: "productoId" })
  producto!: Producto;

  @Column({ type: "int" })
  productoId!: number;

  @Column({ type: "int" })
  cantidad!: number;

  @Column({ type: "int" })
  precioUnitario!: number;

  @Column({ type: "varchar", nullable: true })
  loteAsignadoCodigo!: string;
}
