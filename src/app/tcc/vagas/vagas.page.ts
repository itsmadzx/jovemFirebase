import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { Router } from '@angular/router';

import { FavoritosService } from '../../services/favoritos.service';
import { ItemCatalogo } from '../../services/item';
import { CATEGORIAS, MODALIDADES, VagasService } from '../../services/vagas.service';

function semAcento(valor: string): string {
  return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

@Component({
  selector: 'app-vagas',
  templateUrl: './vagas.page.html',
  styleUrls: ['../../compartilhado/paginas.scss'],
  standalone: false,
})
export class VagasPage {

  favoritos = inject(FavoritosService);
  servico = inject(VagasService);
  private router = inject(Router);

  readonly categorias = Object.entries(CATEGORIAS);
  readonly modalidades = Object.entries(MODALIDADES);

  readonly plataformas = [
    { nome: 'CIEE', descricao: 'Estágio e jovem aprendiz.', link: 'https://portal.ciee.org.br/' },
    { nome: 'Nube', descricao: 'Estágio, aprendizagem e trainee.', link: 'https://www.nube.com.br/' },
    { nome: 'Catho', descricao: 'Empregos e estágios em várias áreas.', link: 'https://www.catho.com.br/' },
    { nome: 'Gupy', descricao: 'Processos seletivos de várias empresas.', link: 'https://portal.gupy.io/' }
  ];

  readonly pesquisa = signal('');
  readonly categoria = signal('');
  readonly modalidade = signal('');
  readonly estado = signal('');
  readonly ordem = signal('recentes');
  readonly soFavoritos = signal(false);
  readonly aberto = signal<ItemCatalogo | null>(null);
  readonly procurado = signal<string | null>(null);

  readonly salvas = computed(() => this.favoritos.lista().filter(f => f.item.tipo === 'vaga'));
  readonly candidaturas = computed(() => this.salvas().filter(f => f.status === 'andamento').length);

  readonly estados = computed(() =>
    [...new Set(this.servico.vagas().map(v => v.estado ?? '').filter(Boolean))]
      .sort((a, b) => a.localeCompare(b, 'pt-BR'))
  );

  readonly filtradas = computed(() => {
    const texto = semAcento(this.pesquisa().trim());

    // "Só favoritos" usa as cópias salvas no banco, mesmo se a vaga saiu da busca
    const base = this.soFavoritos() ? this.salvas().map(f => f.item) : this.servico.vagas();

    const lista = base.filter(vaga =>
      (!texto || semAcento(`${vaga.titulo} ${vaga.organizacao} ${vaga.cidade} ${vaga.estado}`).includes(texto))
        && (!this.categoria() || vaga.categoria === this.categoria())
        && (!this.modalidade() || vaga.modalidade === this.modalidade())
        && (!this.estado() || vaga.estado === this.estado())
    );

    const ordem = this.ordem();
    return [...lista].sort((a, b) =>
      ordem === 'nome' ? a.titulo.localeCompare(b.titulo, 'pt-BR')
        : ordem === 'empresa' ? a.organizacao.localeCompare(b.organizacao, 'pt-BR')
        : (b.publicadaEm ?? '').localeCompare(a.publicadaEm ?? '')
    );
  });

  constructor() {
    // A vaga pedida por uma notificação pode chegar depois (busca ou favoritos)
    effect(() => {
      const id = this.procurado();
      if (!id) {
        return;
      }
      const vaga = this.servico.vagas().find(v => v.id === id)
        ?? this.salvas().find(f => f.item.id === id)?.item;

      if (vaga) {
        untracked(() => {
          this.aberto.set(vaga);
          this.procurado.set(null);
        });
      }
    });
  }

  ionViewWillEnter(): void {
    const parametros = this.router.parseUrl(this.router.url).queryParamMap;
    const busca = parametros.get('busca')?.trim();
    if (busca) {
      this.pesquisa.set('');
      this.soFavoritos.set(false);
      this.servico.buscarTermo(busca);
    } else {
      this.servico.carregarSePreciso();
    }
    this.aberto.set(null);
    this.procurado.set(parametros.get('item'));
  }

  ionViewWillLeave(): void {
    this.aberto.set(null);
    this.procurado.set(null);
  }

  fechar(): void {
    this.aberto.set(null);
    if (this.router.url.includes('?')) {
      this.router.navigate(['/vagas'], { replaceUrl: true });
    }
  }

  buscarNoPortal(): void {
    const termo = this.pesquisa().trim();
    this.pesquisa.set('');
    this.estado.set('');
    this.soFavoritos.set(false);
    this.servico.buscarTermo(termo);
  }

  limpar(): void {
    this.pesquisa.set('');
    this.categoria.set('');
    this.modalidade.set('');
    this.estado.set('');
    this.ordem.set('recentes');
    this.soFavoritos.set(false);
    if (this.servico.termo()) {
      this.servico.buscarTermo('');
    }
  }

}
