import { Component, OnDestroy, OnInit, ChangeDetectorRef, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Atividade, AtividadeService } from '../../services/atividade.service';
import { PreferenciasService } from '../../services/preferencias.service';
import { UsuarioService } from '../../services/usuario.service';
import { AvatarConfig } from '../../shared/avatar/avatar-config';

@Component({
  selector: 'app-inicio',
  templateUrl: './inicio.page.html',
  styleUrls: ['./inicio.page.scss', './inicio.page.avatar.scss'],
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

  nomeUsuario = '';
  avatar: AvatarConfig | null = null;

  atividades = inject(AtividadeService);
  private preferencias = inject(PreferenciasService);
  private router = inject(Router);

  constructor(private cdr: ChangeDetectorRef) {}

  ionViewWillLeave() {
    this.notificacoesAberta = false;
  }

  abrirAtividade(atividade: Atividade) {
    this.atividades.marcarComoLidas([atividade.id]);
    this.fecharNotificacoes();

    if (atividade.parametros?.['acessibilidade']) {
      this.preferencias.painelAberto.set(true);
    } else if (atividade.rota !== '/inicio') {
      this.router.navigate([atividade.rota], { queryParams: atividade.parametros });
    }
  }

  marcarTodas() {
    this.atividades.marcarComoLidas(
      this.atividades.lista().filter(item => !item.lida).map(item => item.id)
    );
  }

  quando(momento: number): string {
    return new Date(momento).toLocaleString('pt-BR', {
      day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
    });
  }

  ionViewWillEnter() {
    this.nomeUsuario = this.usuarioService.dadosBasicos().nome.split(' ')[0];
    this.avatar = this.usuarioService.avatarAtual();
    this.cdr.detectChanges();

    this.usuarioService.carregarAvatar()
      .then(avatar => {
        this.avatar = avatar;
        this.cdr.detectChanges();
      })
      .catch(erro => console.error('Erro ao carregar avatar:', erro));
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
    
}
