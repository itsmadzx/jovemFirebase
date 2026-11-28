import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { NavController, ToastController } from '@ionic/angular/lazy';

import { FavoritosService, NOMES_STATUS, StatusFavorito } from '../../services/favoritos.service';
import { ItemCatalogo, TipoItem } from '../../services/item';
import { UsuarioService } from '../../services/usuario.service';
import { AvatarConfig } from '../../shared/avatar/avatar-config';

@Component({
  selector: 'app-perfil',
  templateUrl: './perfil.page.html',
  styleUrls: ['./perfil.page.scss', './perfil.page.avatar.scss'],
  standalone: false,
})
export class PerfilPage {

  private usuarioService = inject(UsuarioService);
  private cdr = inject(ChangeDetectorRef);
  private nav = inject(NavController);
  private toasts = inject(ToastController);

  favoritos = inject(FavoritosService);

  readonly nomes = NOMES_STATUS;
  readonly situacoes: StatusFavorito[] = ['interesse', 'andamento', 'concluido'];

  selectedTab: string = 'cursos';
  status: StatusFavorito | '' = '';
  aberto: ItemCatalogo | null = null;
  nome = '';
  email = '';
  get avatar(): AvatarConfig | null {
    return this.usuarioService.avatar();
  }

  async sair() {
    try {
      await this.usuarioService.sair();
      await this.nav.navigateRoot('/login');
    } catch (erro) {
      console.error('Erro ao sair:', erro);
      const toast = await this.toasts.create({
        message: 'Não foi possível sair. Tente novamente.', color: 'danger', duration: 2500
      });
      await toast.present();
    }
  }

  tipo(): TipoItem {
    return this.selectedTab === 'vagas' ? 'vaga' : 'curso';
  }

  doTipo() {
    return this.favoritos.lista().filter(favorito => favorito.item.tipo === this.tipo());
  }

  contar(status: StatusFavorito): number {
    return this.doTipo().filter(favorito => favorito.status === status).length;
  }

  visiveis() {
    return this.doTipo().filter(favorito => !this.status || favorito.status === this.status);
  }

  ionViewWillLeave() {
    this.aberto = null;
  }

  async ionViewWillEnter() {
    this.mostrar(this.usuarioService.dadosBasicos());

    try {
      this.mostrar(await this.usuarioService.obterPerfil());
    } catch (erro) {
      console.error('Erro ao carregar perfil:', erro);
    }
  }

  private mostrar(dados: { nome: string; email: string }) {
    this.nome = dados.nome;
    this.email = dados.email;
    this.cdr.detectChanges();
  }

}
