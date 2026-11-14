import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from "typeorm";
import { Producto } from "./Producto";

@Entity("lotes")
export class Lote {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "varchar" })
  codigoLote!: string;

  @Column({ type: "int" })
  cantidad!: number;

  @Column({ type: "date" })
  fechaVencimiento!: string;

  @ManyToOne(() => Producto, (producto) => producto.lotes, { onDelete: "CASCADE" })
  @JoinColumn({ name: "productoId" })
  producto!: Producto;

  @Column({ type: "int", nullable: true })
  productoId!: number;
}
