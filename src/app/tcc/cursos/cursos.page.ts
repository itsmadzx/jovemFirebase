import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { AREAS, CURSOS } from '../../services/cursos';
import { FavoritosService } from '../../services/favoritos.service';
import { ItemCatalogo } from '../../services/item';

type Duracao = '' | 'curta' | 'media' | 'longa' | 'catalogo';

function semAcento(valor: string): string {
  return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

@Component({
  selector: 'app-cursos',
  templateUrl: './cursos.page.html',
  styleUrls: ['../../compartilhado/paginas.scss'],
  standalone: false,
})
export class CursosPage {

  favoritos = inject(FavoritosService);
  private router = inject(Router);

  readonly areas = Object.entries(AREAS);
  readonly destaque = CURSOS.find(curso => curso.id === 'curso-emprego')!;

  readonly pesquisa = signal('');
  readonly area = signal('');
  readonly duracao = signal<Duracao>('');
  readonly ordem = signal('destaque');
  readonly soFavoritos = signal(false);
  readonly aberto = signal<ItemCatalogo | null>(null);
  readonly naoAchou = signal(false);

  readonly salvos = computed(() => this.favoritos.lista().filter(f => f.item.tipo === 'curso'));
  readonly concluidos = computed(() => this.salvos().filter(f => f.status === 'concluido').length);

  readonly filtrados = computed(() => {
    const texto = semAcento(this.pesquisa().trim());
    const ids = new Set(this.salvos().map(f => f.item.id));

    const lista = CURSOS.filter(curso => {
      const horas = curso.horas ?? 0;
      const duracao: Duracao = !horas ? 'catalogo' : horas <= 4 ? 'curta' : horas <= 12 ? 'media' : 'longa';

      return (!texto || semAcento(`${curso.titulo} ${curso.organizacao} ${curso.descricao}`).includes(texto))
        && (!this.area() || curso.area === this.area())
        && (!this.duracao() || duracao === this.duracao())
        && (!this.soFavoritos() || ids.has(curso.id));
    });

    if (this.ordem() === 'nome') {
      lista.sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'));
    } else if (this.ordem() === 'horas') {
      lista.sort((a, b) => (a.horas || 999) - (b.horas || 999));
    }
    return lista;
  });

  // Abre o pop-up quando a pessoa chega por uma notificação
  ionViewWillEnter(): void {
    const parametros = this.router.parseUrl(this.router.url).queryParamMap;
    const id = parametros.get('item');
    const busca = parametros.get('busca');
    if (busca !== null) {
      this.limpar();
      this.pesquisa.set(busca);
    }
    const item = CURSOS.find(curso => curso.id === id) ?? null;
    this.aberto.set(item);
    this.naoAchou.set(!!id && !item);
  }

  ionViewWillLeave(): void {
    this.aberto.set(null);
  }

  fechar(): void {
    this.aberto.set(null);
    if (this.router.url.includes('?')) {
      this.router.navigate(['/cursos'], { replaceUrl: true });
    }
  }

  limpar(): void {
    this.pesquisa.set('');
    this.area.set('');
    this.duracao.set('');
    this.ordem.set('destaque');
    this.soFavoritos.set(false);
  }

}
