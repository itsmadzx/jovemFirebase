import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { NavController, ToastController } from '@ionic/angular/lazy';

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

  private usuarioService = inject(UsuarioService);
  private toastController = inject(ToastController);
  private navController = inject(NavController);
  private cdr = inject(ChangeDetectorRef);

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
  avatar: AvatarConfig = { ...AVATAR_PADRAO };
  salvando = false;

  // Se a pessoa já mexeu no avatar, o que chegar do Firestore não pode sobrescrever
  private editado = false;

  async ionViewWillEnter() {
    this.editado = false;

    const atual = this.usuarioService.avatarAtual();
    if (atual) {
      this.avatar = { ...atual };
      this.escolherAba(true);
    }
    this.cdr.detectChanges();

    try {
      const salvo = await this.usuarioService.carregarAvatar();
      if (salvo && !this.editado) {
        this.avatar = { ...salvo };
        this.escolherAba(true);
        this.cdr.detectChanges();
      }
    } catch (erro) {
      console.error('Erro ao carregar avatar:', erro);
    }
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
    this.avatar = { ...pronto.config };
    this.editado = true;
  }

  definir(campo: keyof AvatarConfig, id: string) {
    this.avatar = { ...this.avatar, [campo]: id };
    this.editado = true;
  }

  sortear() {
    const sorteia = (lista: Opcao[]) => lista[Math.floor(Math.random() * lista.length)].id;

    this.avatar = {
      pele: sorteia(PELES),
      cabelo: sorteia(CABELOS),
      corCabelo: sorteia(CORES_CABELO),
      olhos: sorteia(OLHOS),
      expressao: sorteia(EXPRESSOES),
      roupa: sorteia(ROUPAS),
      corRoupa: sorteia(CORES_ROUPA),
      acessorio: sorteia(ACESSORIOS),
    };
    this.editado = true;
  }

  async salvar() {
    if (this.salvando) {
      return;
    }

    this.salvando = true;

    try {
      await this.usuarioService.salvarAvatar(this.avatar);
      await this.avisar('Avatar salvo!', 'success');
      this.navController.navigateBack('/perfil');
    } catch (erro) {
      console.error('Erro ao salvar avatar:', erro);
      await this.avisar('Não foi possível salvar o avatar. Tente novamente.', 'danger');
    } finally {
      this.salvando = false;
      this.cdr.detectChanges();
    }
  }

  private async avisar(message: string, color: string) {
    const toast = await this.toastController.create({ message, color, duration: 2500 });
    await toast.present();
  }

}
