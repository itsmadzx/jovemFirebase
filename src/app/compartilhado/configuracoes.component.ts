import { Component, EventEmitter, OnInit, Output, inject, signal } from '@angular/core';
import { NavController } from '@ionic/angular/lazy';

import { AtividadeService } from '../services/atividade.service';
import { PreferenciasService, Tema } from '../services/preferencias.service';
import { UsuarioService } from '../services/usuario.service';

// Documento do grupo na pasta Usabilidade do Drive
const TERMOS = 'https://drive.google.com/file/d/12gQ0AjDOd3b2EOM3w62hgvD719vhk8jG/view';
const AJUDA = 'https://mail.google.com/mail/?view=cm&fs=1&to=impulso.jovem4200@gmail.com'
  + '&su=' + encodeURIComponent('Ajuda e suporte - Impulso Jovem')
  + '&body=' + encodeURIComponent('Olá, equipe Impulso Jovem!\n\nPreciso de ajuda com:\n');

type Secao = '' | 'conta' | 'notificacoes' | 'aparencia' | 'privacidade' | 'nome' | 'email' | 'senha';

@Component({
  selector: 'app-configuracoes',
  templateUrl: './configuracoes.component.html',
  styleUrls: ['./configuracoes.component.scss'],
  standalone: false,
})
export class ConfiguracoesComponent implements OnInit {

  @Output() fechar = new EventEmitter<void>();

  private usuarios = inject(UsuarioService);
  private nav = inject(NavController);
  preferencias = inject(PreferenciasService);
  atividades = inject(AtividadeService);

  readonly temas: { valor: Tema; nome: string }[] = [
    { valor: 'claro', nome: 'Claro' },
    { valor: 'penumbra', nome: 'Penumbra' },
    { valor: 'escuro', nome: 'Escuro' }
  ];

  readonly termos = TERMOS;
  readonly ajuda = AJUDA;
  readonly emailAtual = this.usuarios.dadosBasicos().email;

  readonly secao = signal<Secao>('');
  readonly aviso = signal('');
  readonly falhou = signal(false);
  readonly ocupado = signal(false);
  readonly nomeUsuario = signal('');

  novoEmail = '';
  senhaAtual = '';
  novaSenha = '';
  repetir = '';

  ngOnInit(): void {
    this.usuarios.obterPerfil()
      .then(perfil => this.nomeUsuario.set(perfil.nomeUsuario ?? ''))
      .catch(erro => console.error('Erro ao ler a conta:', erro));
  }

  abrir(secao: Secao): void {
    const dentroDaConta = ['nome', 'email', 'senha'].includes(secao);
    this.secao.set(this.secao() === secao ? (dentroDaConta ? 'conta' : '') : secao);
    this.aviso.set('');
    this.senhaAtual = this.novaSenha = this.repetir = '';
  }

  salvarNome(): void {
    const nome = this.nomeUsuario().trim();
    if (nome.length < 3) {
      return this.mostrar('Use pelo menos 3 caracteres.', true);
    }
    this.executar(() => this.usuarios.alterarNomeUsuario(nome), 'Nome de usuário salvo.');
  }

  salvarEmail(): void {
    if (!/^\S+@\S+\.\S+$/.test(this.novoEmail.trim()) || !this.senhaAtual) {
      return this.mostrar('Informe o novo e-mail e a senha atual.', true);
    }
    this.executar(() => this.usuarios.alterarEmail(this.novoEmail, this.senhaAtual),
      'Enviamos um link ao novo e-mail. A troca vale depois que você confirmar.');
  }

  salvarSenha(): void {
    if (this.novaSenha.length < 6 || this.novaSenha !== this.repetir || !this.senhaAtual) {
      return this.mostrar('Informe a senha atual e repita uma nova senha com 6 ou mais caracteres.', true);
    }
    this.executar(() => this.usuarios.alterarSenha(this.senhaAtual, this.novaSenha), 'Senha alterada.');
  }

  contaAberta(): boolean {
    return ['conta', 'nome', 'email', 'senha'].includes(this.secao());
  }

  alternarConta(): void {
    const fechar = this.contaAberta();
    this.abrir('conta');
    if (fechar) {
      this.secao.set('');
    }
  }

  lerTodas(): void {
    this.atividades.marcarComoLidas(this.atividades.lista().filter(a => !a.lida).map(a => a.id));
  }

  acessibilidade(): void {
    this.fechar.emit();
    this.preferencias.painelAberto.set(true);
  }

  async sair(): Promise<void> {
    try {
      await this.usuarios.sair();
      this.fechar.emit();
      await this.nav.navigateRoot('/login');
    } catch (erro) {
      console.error('Erro ao sair:', erro);
      this.mostrar('Não foi possível sair. Tente novamente.', true);
    }
  }

  private async executar(acao: () => Promise<void>, sucesso: string): Promise<void> {
    if (this.ocupado()) {
      return;
    }
    this.ocupado.set(true);
    this.aviso.set('');

    try {
      await acao();
      this.senhaAtual = this.novaSenha = this.repetir = '';
      this.mostrar(sucesso, false);
    } catch (erro: any) {
      console.error('Erro na conta:', erro);
      const mensagens: Record<string, string> = {
        'auth/wrong-password': 'A senha atual está incorreta.',
        'auth/invalid-credential': 'A senha atual está incorreta.',
        'auth/email-already-in-use': 'Esse e-mail já está em uso.',
        'auth/weak-password': 'A nova senha é muito fraca.',
        'auth/too-many-requests': 'Muitas tentativas. Aguarde alguns minutos.'
      };
      this.mostrar(mensagens[erro?.code] ?? 'Não foi possível salvar. Tente novamente.', true);
    } finally {
      this.ocupado.set(false);
    }
  }

  private mostrar(texto: string, erro: boolean): void {
    this.falhou.set(erro);
    this.aviso.set(texto);
  }
}
