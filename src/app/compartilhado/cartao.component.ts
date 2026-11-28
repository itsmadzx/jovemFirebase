import { Component, EventEmitter, Input, Output, inject } from '@angular/core';

import { FavoritosService, NOMES_STATUS } from '../services/favoritos.service';
import { ItemCatalogo } from '../services/item';

@Component({
  selector: 'app-cartao',
  templateUrl: './cartao.component.html',
  styleUrls: ['./cartao.component.scss'],
  standalone: false,
})
export class CartaoComponent {

  favoritos = inject(FavoritosService);

  @Input({ required: true }) item!: ItemCatalogo;
  @Input() ordem = 0;
  @Output() abrir = new EventEmitter<ItemCatalogo>();

  readonly nomes = NOMES_STATUS;

  atraso(): number {
    return Math.min(this.ordem, 12) * 50;
  }
}
