import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { CURSOS } from '../../services/cursos';
import { ItemCatalogo } from '../../services/item';
import { VagasService } from '../../services/vagas.service';

function semAcento(valor: string): string {
  return valor.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

@Component({
  selector: 'app-inicio',
  templateUrl: './inicio.page.html',
  styleUrls: ['./inicio.page.scss'],
  standalone: false,
})
export class InicioPage {

  vagas = inject(VagasService);
  private router = inject(Router);

  readonly slides = [
    { titulo: 'Dê um impulso no seu futuro', descricao: 'Aqui você encontra o apoio certo para construir a carreira que deseja.', botao: 'Começar agora', rota: '/curriculo', imagem: 'feliz' },
    { titulo: 'Aprenda algo novo', descricao: 'Encontre cursos gratuitos e desenvolva novas habilidades.', botao: 'Ver cursos', rota: '/cursos', imagem: 'trabalhando' },
    { titulo: 'Encontre seu primeiro emprego', descricao: 'Descubra oportunidades de estágio e jovem aprendiz.', botao: 'Ver vagas', rota: '/vagas', imagem: 'piscando' },
    { titulo: 'Descubra seu potencial', descricao: 'Conheça suas habilidades e encontre caminhos para o seu futuro.', botao: 'Fazer teste', rota: '/vocacional', imagem: 'confuso' }
  ];

  readonly atalhos = [
    { nome: 'Cursos', icone: 'curso', rota: '/cursos' },
    { nome: 'Currículo', icone: 'documento', rota: '/curriculo' },
    { nome: 'Primeiro emprego', icone: 'maleta', rota: '/vagas' },
    { nome: 'Teste vocacional', icone: 'bussola', rota: '/vocacional' }
  ];

  readonly cursos = CURSOS.slice(0, 3);
  readonly recentes = computed(() => this.vagas.vagas().slice(0, 3));

  readonly slide = signal(0);
  readonly busca = signal('');
  readonly aberto = signal<ItemCatalogo | null>(null);

  readonly achados = computed(() => {
    const texto = semAcento(this.busca().trim());
    return texto
      ? [...CURSOS, ...this.vagas.vagas()]
        .filter(item => semAcento(`${item.titulo} ${item.organizacao}`).includes(texto))
        .slice(0, 6)
      : [];
  });

  private intervalo?: ReturnType<typeof setInterval>;

  ionViewWillEnter(): void {
    this.vagas.carregarSePreciso();
    this.girar();
  }

  ionViewWillLeave(): void {
    clearInterval(this.intervalo);
    this.aberto.set(null);
  }

  irParaSlide(indice: number): void {
    this.slide.set(indice);
    this.girar();
  }

  ir(rota: string): void {
    this.router.navigate([rota]);
  }

  procurar(rota: '/cursos' | '/vagas'): void {
    this.router.navigate([rota], { queryParams: { busca: this.busca().trim() } });
  }

  private girar(): void {
    clearInterval(this.intervalo);
    this.intervalo = setInterval(() => this.slide.update(i => (i + 1) % this.slides.length), 5000);
  }
}
