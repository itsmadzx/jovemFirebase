import { Component, OnDestroy, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Notificacao, NotificacoesService, tempoRelativo } from '../../services/notificacoes.service';
import { UsuarioService } from '../../services/usuario.service';

@Component({
  selector: 'app-inicio',
  templateUrl: './inicio.page.html',
  styleUrls: ['./inicio.page.scss'],
  standalone: false,
})
export class InicioPage implements OnInit, OnDestroy {

  slideAtual = 0;

  slides = [
    {
      titulo: 'Dê um impulso<br>no seu futuro',
      descricao: 'Aqui você encontra o apoio certo para construir a carreira que deseja.',
      botao: 'Começar agora'
    },
    {
      titulo: 'Aprenda algo<br>novo',
      descricao: 'Encontre cursos gratuitos e desenvolva novas habilidades.',
      botao: 'Ver cursos'
    },
    {
      titulo: 'Encontre seu<br>primeiro emprego',
      descricao: 'Descubra oportunidades de estágio e jovem aprendiz.',
      botao: 'Ver vagas'
    },
    {
      titulo: 'Descubra seu<br>potencial',
      descricao: 'Conheça suas habilidades e encontre caminhos para o seu futuro.',
      botao: 'Fazer teste'
    }
  ];

  private intervalo: any;

  private usuarioService = inject(UsuarioService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  readonly central = inject(NotificacoesService);
  readonly tempo = tempoRelativo;

  nomeUsuario = '';

  constructor(private cdr: ChangeDetectorRef) {}

  ionViewWillEnter() {
    this.nomeUsuario = this.usuarioService.dadosBasicos().nome.split(' ')[0];

    // Vindo do sino de outra tela: abre o painel de notificações
    if (this.route.snapshot.queryParamMap.get('notificacoes')) {
      this.notificacoesAberta = true;
      this.router.navigate([], { relativeTo: this.route, queryParams: { notificacoes: null }, replaceUrl: true });
    }

    this.cdr.detectChanges();
  }

  ngOnInit() {
    this.iniciarCarrossel();
  }

  iniciarCarrossel() {
    this.intervalo = setInterval(() => {

      this.slideAtual++;

      if (this.slideAtual >= this.slides.length) {
        this.slideAtual = 0;
      }

      this.cdr.detectChanges();

    }, 4000);
  }

  irParaSlide(index: number) {

    this.slideAtual = index;

    this.cdr.detectChanges();

    clearInterval(this.intervalo);

    this.iniciarCarrossel();
  }

  ngOnDestroy() {
    clearInterval(this.intervalo);
  }

  abrirCurso1() {
    window.open(
      'https://www.ev.org.br/cursos/AI900Azure',
      '_blank'
    );
  }

  abrirCIEE() {
    window.open(
      'https://portal.ciee.org.br/',
      '_blank'
    );
  }

  notificacoesAberta = false;

    abrirNotificacoes() {
      this.notificacoesAberta = true;
    }

    fecharNotificacoes() {
      this.notificacoesAberta = false;
    }

    // Marca como lida e leva a pessoa para a tela onde a alteração aconteceu
    abrirNotificacao(notificacao: Notificacao) {
      if (!notificacao.lida) {
        this.central.marcarLida(notificacao.id);
      }

      this.notificacoesAberta = false;
      this.router.navigate([notificacao.rota], { queryParams: notificacao.params ?? {} });
    }

    // Texto para leitores de tela
    descreverNotificacao(notificacao: Notificacao): string {
      const estado = notificacao.lida ? '' : 'Nova. ';
      return `${estado}${notificacao.titulo}. ${notificacao.mensagem} Toque para ver.`;
    }

}