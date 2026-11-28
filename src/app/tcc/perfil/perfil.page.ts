import { ChangeDetectorRef, Component, inject, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Router } from '@angular/router';

import { LARGURA, ALTURA, montarPaginas, paginaEmSvg } from '../../curriculo-pdf/layout';
import { Certificado, Curriculo, CurriculoService, baixarArquivo, reduzirImagem } from '../../services/curriculo.service';
import { FavoritosService, NOMES_STATUS, StatusFavorito } from '../../services/favoritos.service';
import { ItemCatalogo, TipoItem } from '../../services/item';
import { PremiumService } from '../../services/premium.service';
import { UsuarioService } from '../../services/usuario.service';
import { AvatarConfig } from '../../shared/avatar/avatar-config';

// O banco aceita documentos de até 1 MB
const LIMITE_ARQUIVO = 700 * 1024;

function certificadoVazio() {
  return { nome: '', instituicao: '', conclusao: '', horas: '', arquivo: '', nomeArquivo: '' };
}

@Component({
  selector: 'app-perfil',
  templateUrl: './perfil.page.html',
  styleUrls: ['./perfil.page.scss'],
  standalone: false,
})
export class PerfilPage {

  private usuarioService = inject(UsuarioService);
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);
  private sanitizer = inject(DomSanitizer);

  favoritos = inject(FavoritosService);
  documentos = inject(CurriculoService);
  premium = inject(PremiumService);

  readonly nomes = NOMES_STATUS;
  readonly situacoes: StatusFavorito[] = ['interesse', 'andamento', 'concluido'];
  readonly proporcao = `${LARGURA} / ${ALTURA}`;

  selectedTab: 'cursos' | 'vagas' = 'cursos';
  status: StatusFavorito | '' = '';
  aberto: ItemCatalogo | null = null;
  nome = '';
  email = '';

  readonly configuracoes = signal(false);
  readonly previa = signal<{ curriculo: Curriculo; paginas: SafeHtml[] } | null>(null);
  readonly vendo = signal<Certificado | null>(null);
  readonly novo = signal(false);
  readonly aviso = signal('');
  readonly ocupado = signal(false);
  certificado = certificadoVazio();

  get avatar(): AvatarConfig | null {
    return this.usuarioService.avatar();
  }

  ir(rota: string): void {
    this.router.navigate([rota]);
  }

  // ---------- Currículos ----------

  ver(curriculo: Curriculo): void {
    const paginas = montarPaginas(curriculo.base, curriculo.selecao)
      .map(pagina => this.sanitizer.bypassSecurityTrustHtml(paginaEmSvg(pagina)));
    this.previa.set({ curriculo, paginas });
  }

  async excluir(curriculo: Curriculo): Promise<void> {
    if (!confirm(`Excluir o currículo "${curriculo.selecao.titulo}"?`)) {
      return;
    }
    try {
      await this.documentos.excluir(curriculo);
    } catch (erro) {
      console.error('Erro ao excluir currículo:', erro);
      this.documentos.erro.set('Não foi possível excluir o currículo.');
    }
  }

  // ---------- Certificados ----------

  concluidos() {
    const guardados = new Set(this.documentos.certificados().map(c => c.nome));
    return this.favoritos.lista().filter(f =>
      f.item.tipo === 'curso' && f.status === 'concluido' && !guardados.has(f.item.titulo));
  }

  abrirNovo(nome = '', instituicao = ''): void {
    this.certificado = { ...certificadoVazio(), nome, instituicao };
    this.aviso.set('');
    this.novo.set(true);
  }

  async anexar(evento: Event): Promise<void> {
    const campo = evento.target as HTMLInputElement;
    const arquivo = campo.files?.[0];
    if (!arquivo) {
      return;
    }
    this.aviso.set('');

    try {
      let dados = '';
      let nome = arquivo.name;

      if (arquivo.type.startsWith('image/')) {
        dados = await reduzirImagem(arquivo, 1400);
        nome = nome.replace(/\.\w+$/, '') + '.jpg';
      } else if (arquivo.type === 'application/pdf' && arquivo.size <= LIMITE_ARQUIVO) {
        dados = await new Promise<string>((ok, falha) => {
          const leitor = new FileReader();
          leitor.onload = () => ok(String(leitor.result));
          leitor.onerror = () => falha(leitor.error);
          leitor.readAsDataURL(arquivo);
        });
      }

      if (!dados || dados.length > LIMITE_ARQUIVO * 1.37) {
        throw new Error('grande');
      }
      this.certificado.arquivo = dados;
      this.certificado.nomeArquivo = nome;
    } catch {
      campo.value = '';
      this.certificado.arquivo = this.certificado.nomeArquivo = '';
      this.aviso.set('Use uma imagem ou um PDF de até 700 KB.');
    }
    this.cdr.detectChanges();
  }

  async salvarCertificado(): Promise<void> {
    if (!this.certificado.nome.trim()) {
      this.aviso.set('Informe o nome do curso.');
      return;
    }
    if (this.ocupado()) {
      return;
    }
    this.ocupado.set(true);

    try {
      await this.documentos.adicionarCertificado({ ...this.certificado, nome: this.certificado.nome.trim() });
      this.novo.set(false);
    } catch (erro) {
      console.error('Erro ao guardar certificado:', erro);
      this.aviso.set('Não foi possível guardar. Confira a conexão e as regras do banco.');
    } finally {
      this.ocupado.set(false);
    }
  }

  baixarCertificado(c: Certificado): void {
    baixarArquivo(c.arquivo, c.nomeArquivo || 'certificado');
  }

  async excluirCertificado(c: Certificado): Promise<void> {
    if (!confirm(`Excluir o certificado "${c.nome}"?`)) {
      return;
    }
    try {
      await this.documentos.excluirCertificado(c);
    } catch (erro) {
      console.error('Erro ao excluir certificado:', erro);
      this.documentos.erro.set('Não foi possível excluir o certificado.');
    }
  }

  ehImagem(c: Certificado): boolean {
    return c.arquivo.startsWith('data:image/');
  }

  // ---------- Interesses ----------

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
    this.configuracoes.set(false);
    this.previa.set(null);
    this.vendo.set(null);
    this.novo.set(false);
  }

  async ionViewWillEnter() {
    this.mostrar(this.usuarioService.dadosBasicos());

    try {
      this.mostrar(await this.usuarioService.obterPerfil());
    } catch (erro) {
      console.error('Erro ao carregar perfil:', erro);
    }
  }

  fecharConfiguracoes(): void {
    this.configuracoes.set(false);
    this.mostrar(this.usuarioService.dadosBasicos());
  }

  private mostrar(dados: { nome: string; email: string }) {
    this.nome = dados.nome;
    this.email = dados.email;
    this.cdr.detectChanges();
  }

}
