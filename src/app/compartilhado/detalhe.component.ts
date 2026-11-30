import { Component, EventEmitter, HostListener, Input, OnChanges, Output, inject } from '@angular/core';

import { AtividadeService } from '../services/atividade.service';
import { FavoritosService, NOMES_STATUS, SITUACOES } from '../services/favoritos.service';
import { ItemCatalogo } from '../services/item';
import { OfensivaService } from '../services/ofensiva.service';

// Pop-up com a explicação do curso ou da vaga
@Component({
  selector: 'app-detalhe',
  templateUrl: './detalhe.component.html',
  styleUrls: ['./detalhe.component.scss'],
  standalone: false,
})
export class DetalheComponent implements OnChanges {

  favoritos = inject(FavoritosService);
  private atividades = inject(AtividadeService);
  private ofensiva = inject(OfensivaService);

  @Input() item: ItemCatalogo | null = null;
  @Output() fechar = new EventEmitter<void>();

  readonly nomes = NOMES_STATUS;
  readonly situacoes = SITUACOES;

  rascunho: string | null = null;

  ngOnChanges(): void {
    if (this.item) {
      this.ofensiva.marcar();
    }
    this.rascunho = null;
  }

  salvar(item: ItemCatalogo, nota: string): void {
    this.favoritos.salvarNota(item, nota);
    this.rascunho = null;
  }

  abriuPagina(item: ItemCatalogo): void {
    this.atividades.registrar({
      titulo: item.tipo === 'curso' ? 'Curso acessado' : 'Vaga acessada',
      texto: `Você abriu a página oficial de "${item.titulo}".`,
      icone: item.tipo === 'curso' ? 'curso' : 'maleta',
      rota: item.tipo === 'curso' ? '/cursos' : '/vagas',
      parametros: { item: item.id }
    });
  }

  @HostListener('document:keydown.escape')
  aoApertarEsc(): void {
    if (this.item) {
      this.fechar.emit();
    }
  }

  data(valor?: string): string {
    const data = valor ? new Date(valor) : null;
    return data && !isNaN(data.getTime()) ? data.toLocaleDateString('pt-BR') : '';
  }
}
