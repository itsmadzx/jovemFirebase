import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastController } from '@ionic/angular/lazy';

import { AREAS_CURSOS, CURSOS, Curso } from '../../services/catalogo';
import { FavoritosService, ItemFavoritavel } from '../../services/favoritos.service';
import { NotificacoesService } from '../../services/notificacoes.service';

type Ordem = 'relevancia' | 'alfabetica';

// Pesquisa sem diferenciar maiúsculas nem acentos
function normalizar(texto: string): string {
  return texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

@Component({
  selector: 'app-cursos',
  templateUrl: './cursos.page.html',
  styleUrls: ['./cursos.page.scss'],
  standalone: false,
})
export class CursosPage {

  readonly favoritos = inject(FavoritosService);
  readonly notificacoes = inject(NotificacoesService);

  private toastController = inject(ToastController);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  readonly cursos = CURSOS;
  readonly areas = AREAS_CURSOS;
  readonly totalGratuitos = CURSOS.filter(curso => curso.custo === 'Gratuito').length;

  // Filtros
  readonly pesquisa = signal('');
  readonly area = signal('todas');
  readonly somenteGratuitos = signal(false);
  readonly somenteFavoritos = signal(false);
  readonly ordem = signal<Ordem>('relevancia');
  readonly filtrosAbertos = signal(false);

  // Pop-up de detalhes
  readonly detalhe = signal<Curso | null>(null);
  readonly modalAberto = signal(false);

  readonly contagemPorArea = computed(() => {
    const contagem: Record<string, number> = {};
    this.cursos.forEach(curso => contagem[curso.area] = (contagem[curso.area] ?? 0) + 1);
    return contagem;
  });

  readonly filtrosAtivos = computed(() =>
    (this.somenteGratuitos() ? 1 : 0) + (this.somenteFavoritos() ? 1 : 0)
  );

  readonly temFiltro = computed(() =>
    this.filtrosAtivos() > 0 || this.area() !== 'todas' || this.pesquisa().trim() !== ''
  );

  readonly filtrados = computed(() => {
    const texto = normalizar(this.pesquisa().trim());
    const area = this.area();

    const lista = this.cursos.filter(curso => {
      if (area !== 'todas' && curso.area !== area) {
        return false;
      }
      if (this.somenteGratuitos() && curso.custo !== 'Gratuito') {
        return false;
      }
      if (this.somenteFavoritos() && !this.favoritos.ehFavorito('curso', curso.id)) {
        return false;
      }
      if (!texto) {
        return true;
      }

      const palavras = normalizar(`${curso.titulo} ${curso.instituicao} ${curso.area} ${curso.descricao}`);
      return texto.split(/\s+/).every(parte => palavras.includes(parte));
    });

    return this.ordem() === 'alfabetica'
      ? [...lista].sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'))
      : lista;
  });

  constructor() {
    // Vindo de uma notificação ou do perfil: abre direto o pop-up do curso
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(params => {
      const id = params.get('abrir');
      if (!id) {
        return;
      }

      const curso = this.cursos.find(item => item.id === id);
      if (curso) {
        setTimeout(() => this.abrir(curso), 350);
      }

      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { abrir: null },
        queryParamsHandling: 'merge',
        replaceUrl: true
      });
    });
  }

  ehFavorito(curso: Curso): boolean {
    return this.favoritos.ehFavorito('curso', curso.id);
  }

  abrir(curso: Curso): void {
    this.detalhe.set(curso);
    this.modalAberto.set(true);
  }

  fechar(): void {
    this.modalAberto.set(false);
  }

  limparFiltros(): void {
    this.pesquisa.set('');
    this.area.set('todas');
    this.somenteGratuitos.set(false);
    this.somenteFavoritos.set(false);
  }

  async alternarFavorito(curso: Curso): Promise<void> {
    const anterior = this.favoritos.buscar('curso', curso.id);

    try {
      const { favoritado, concluido } = this.favoritos.alternar(this.paraFavorito(curso));

      concluido.catch(erro => {
        console.error('Erro ao salvar favorito:', erro);
        this.avisar('Não foi possível salvar nos favoritos. Tente de novo.', 'danger');
      });

      if (favoritado) {
        await this.avisar('Curso salvo nos seus favoritos.', 'success', 'heart');
      } else if (anterior) {
        await this.avisarComDesfazer('Curso removido dos favoritos.', () => this.favoritos.restaurar(anterior));
      }
    } catch (erro) {
      console.error('Erro ao favoritar:', erro);
      await this.avisar('Entre na sua conta para salvar favoritos.', 'warning');
    }
  }

  saibaMais(curso: Curso): void {
    window.open(curso.link, '_blank', 'noopener,noreferrer');

    this.notificacoes.registrar({
      tipo: 'acesso',
      icone: 'open-outline',
      titulo: 'Você abriu um curso',
      mensagem: `Você acessou "${curso.titulo}" em ${curso.instituicao}.`,
      rota: '/cursos',
      params: { abrir: curso.id }
    });
  }

  private paraFavorito(curso: Curso): ItemFavoritavel {
    return {
      tipo: 'curso',
      itemId: curso.id,
      titulo: curso.titulo,
      organizacao: curso.instituicao,
      categoria: curso.area,
      local: curso.formato,
      link: curso.link,
      origem: 'catalogo'
    };
  }

  private async avisar(message: string, color: string, icon?: string): Promise<void> {
    const toast = await this.toastController.create({ message, color, icon, duration: 2200, position: 'bottom' });
    await toast.present();
  }

  private async avisarComDesfazer(message: string, desfazer: () => void): Promise<void> {
    const toast = await this.toastController.create({
      message,
      color: 'dark',
      duration: 4500,
      position: 'bottom',
      buttons: [{ text: 'Desfazer', handler: desfazer }]
    });
    await toast.present();
  }
}
