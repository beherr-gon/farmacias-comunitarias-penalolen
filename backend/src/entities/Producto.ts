import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from "typeorm";
import { Lote } from "./Lote";

@Entity("productos")
export class Producto {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ type: "varchar", unique: true })
  codigo!: string;

  @Column({ type: "varchar" })
  nombre!: string;

  @Column({ type: "varchar" })
  principioActivo!: string;

  @Column({ type: "varchar" })
  presentacion!: string;

  @Column({ type: "int" })
  precio!: number;

  @Column({ type: "boolean", default: false })
  requiereReceta!: boolean;

  @OneToMany(() => Lote, (lote) => lote.producto, { cascade: true, eager: true })
  lotes!: Lote[];
}
