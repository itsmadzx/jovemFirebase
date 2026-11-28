import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { NavController } from '@ionic/angular/lazy';

import { PremiumService } from '../../services/premium.service';
import { UsuarioService } from '../../services/usuario.service';
import {
  ACESSORIOS,
  AVATARES_PRONTOS,
  AVATAR_PADRAO,
  AvatarConfig,
  AvatarPronto,
  CABELOS,
  CORES_CABELO,
  CORES_ROUPA,
  EXPRESSOES,
  OLHOS,
  Opcao,
  PELES,
  ROUPAS,
  mesmoAvatar,
} from '../../shared/avatar/avatar-config';

@Component({
  selector: 'app-editar-avatar',
  templateUrl: './editar-avatar.page.html',
  styleUrls: ['./editar-avatar.page.scss'],
  standalone: false,
})
export class EditarAvatarPage {

  usuarioService = inject(UsuarioService);
  private navController = inject(NavController);
  private cdr = inject(ChangeDetectorRef);
  premium = inject(PremiumService);

  readonly prontos = AVATARES_PRONTOS;
  readonly peles = PELES;
  readonly cabelos = CABELOS;
  readonly coresCabelo = CORES_CABELO;
  readonly olhos = OLHOS;
  readonly expressoes = EXPRESSOES;
  readonly roupas = ROUPAS;
  readonly coresRoupa = CORES_ROUPA;
  readonly acessorios = ACESSORIOS;

  aba: 'prontos' | 'criar' = 'prontos';

  get avatar(): AvatarConfig {
    return this.usuarioService.avatar() ?? AVATAR_PADRAO;
  }

  ionViewWillEnter() {
    this.usuarioService.avisoAvatar.set('');
    this.escolherAba(!!this.usuarioService.avatar());
    this.cdr.detectChanges();
  }

  // Quem já tem um avatar personalizado abre direto em "Criar o meu"
  private escolherAba(temAvatarSalvo: boolean) {
    const ehPronto = this.prontos.some(p => mesmoAvatar(p.config, this.avatar));
    this.aba = temAvatarSalvo && !ehPronto ? 'criar' : 'prontos';
  }

  selecionado(pronto: AvatarPronto): boolean {
    return mesmoAvatar(pronto.config, this.avatar);
  }

  escolherPronto(pronto: AvatarPronto) {
    this.usuarioService.definirAvatar(pronto.config);
  }

  abrirPremium() {
    this.navController.navigateForward('/premium');
  }

  definir(campo: keyof AvatarConfig, id: string) {
    if (!this.premium.ativo()) {
      return;
    }
    this.usuarioService.definirAvatar({ ...this.avatar, [campo]: id });
  }

  sortear() {
    const sorteia = (lista: Opcao[]) => lista[Math.floor(Math.random() * lista.length)].id;

    // No plano gratuito o sorteio fica entre os avatares prontos
    if (!this.premium.ativo()) {
      const opcoes = this.prontos.filter(p => !this.selecionado(p));
      this.escolherPronto(opcoes[Math.floor(Math.random() * opcoes.length)]);
      return;
    }

    this.usuarioService.definirAvatar({
      pele: sorteia(PELES),
      cabelo: sorteia(CABELOS),
      corCabelo: sorteia(CORES_CABELO),
      olhos: sorteia(OLHOS),
      expressao: sorteia(EXPRESSOES),
      roupa: sorteia(ROUPAS),
      corRoupa: sorteia(CORES_ROUPA),
      acessorio: sorteia(ACESSORIOS),
    });
  }

  concluir() {
    // Garante que a opção exibida vire a foto, mesmo sem nenhum toque
    if (!this.usuarioService.avatar()) {
      this.usuarioService.definirAvatar(this.avatar);
    }
    this.navController.navigateBack('/perfil');
  }
}
