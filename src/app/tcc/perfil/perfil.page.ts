import { ChangeDetectorRef, Component, inject } from '@angular/core';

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

  favoritos = inject(FavoritosService);

  readonly nomes = NOMES_STATUS;
  readonly situacoes: StatusFavorito[] = ['interesse', 'andamento', 'concluido'];

  selectedTab: string = 'cursos';
  status: StatusFavorito | '' = '';
  aberto: ItemCatalogo | null = null;
  nome = '';
  email = '';
  avatar: AvatarConfig | null = null;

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
    this.avatar = this.usuarioService.avatarAtual();
    this.cdr.detectChanges();
  }

}
