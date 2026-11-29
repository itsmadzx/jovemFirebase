import { Injectable, inject, signal } from '@angular/core';
import {
  Auth,
  authState,
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  reauthenticateWithCredential,
  updatePassword,
  verifyBeforeUpdateEmail,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile
} from '@angular/fire/auth';
import { Firestore, doc, getDoc, serverTimestamp, setDoc } from '@angular/fire/firestore';

import { AvatarConfig, sanitizarAvatar } from '../shared/avatar/avatar-config';
import { AtividadeService } from './atividade.service';

// Dados cadastrais salvos em usuarios/{uid}. A senha fica só no Firebase Authentication.
export interface Usuario {
  nome: string;
  nomeUsuario: string;
  email: string;
  telefone: string;
  cidade: string;
  estado: string;
  dataNascimento: string;
}

const TEMPO_LIMITE = 10000;

// Evita que a tela fique carregando para sempre se o Firestore não responder
function comTempoLimite<T>(promessa: Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const relogio = setTimeout(() => reject(new Error('tempo-esgotado')), TEMPO_LIMITE);
    promessa.then(resolve, reject).finally(() => clearTimeout(relogio));
  });
}

@Injectable({
  providedIn: 'root'
})
export class UsuarioService {

  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private atividades = inject(AtividadeService);

  // Avatar da pessoa conectada: home, perfil e editor leem daqui e mudam juntos
  readonly avatar = signal<AvatarConfig | null>(null);
  readonly avisoAvatar = signal('');

  private versaoAvatar = 0;
  private esperaAvatar?: ReturnType<typeof setTimeout>;

  constructor() {
    authState(this.auth).subscribe(user => {
      this.versaoAvatar++;
      this.avisoAvatar.set('');
      this.avatar.set(user ? this.lerAvatarDoAparelho(user.uid) : null);

      if (user) {
        this.carregarAvatar().catch(erro => console.error('Erro ao carregar avatar:', erro));
      }
    });
  }

  // Devolve null se tudo deu certo, ou o código do erro se a conta
  // foi criada mas o perfil não foi salvo no Firestore.
  async cadastrar(nome: string, email: string, senha: string): Promise<string | null> {
    const { user } = await createUserWithEmailAndPassword(this.auth, email, senha);

    // A conta já existe neste ponto. Se o perfil falhar, a pessoa
    // pode salvá-lo depois na tela "Dados pessoais".
    try {
      await updateProfile(user, { displayName: nome });
      await comTempoLimite(setDoc(doc(this.firestore, `usuarios/${user.uid}`), {
        nome,
        email,
        criadoEm: serverTimestamp()
      }));
      this.atividades.registrar({
        titulo: 'Conta criada',
        texto: 'Boas-vindas! Complete seus dados no perfil.',
        icone: 'pessoa',
        rota: '/dados-pessoais'
      });
      return null;
    } catch (erro: any) {
      console.error('Conta criada, mas o perfil não foi salvo:', erro);
      return erro?.code ?? erro?.message ?? 'erro-desconhecido';
    }
  }

  async entrar(email: string, senha: string): Promise<void> {
    await signInWithEmailAndPassword(this.auth, email, senha);
    this.atividades.registrar({
      titulo: 'Acesso à conta',
      texto: 'Você entrou na sua conta.',
      icone: 'pessoa',
      rota: '/perfil'
    });
  }

  async recuperarSenha(email: string): Promise<void> {
    await sendPasswordResetEmail(this.auth, email);

    // Só registra se a pessoa estiver conectada
    this.atividades.registrar({
      titulo: 'Troca de senha solicitada',
      texto: 'Enviamos o link para o seu e-mail.',
      icone: 'ajustes',
      rota: '/config'
    });
  }

  sair(): Promise<void> {
    return signOut(this.auth);
  }

  // Dados que o próprio login já conhece (não depende do Firestore)
  dadosBasicos(): Usuario {
    const user = this.auth.currentUser;

    return {
      nome: user?.displayName ?? '',
      nomeUsuario: '',
      email: user?.email ?? '',
      telefone: '',
      cidade: '',
      estado: '',
      dataNascimento: ''
    };
  }

  async obterPerfil(): Promise<Usuario> {
    await this.auth.authStateReady();

    const user = this.auth.currentUser;
    if (!user) {
      throw new Error('sem-login');
    }

    const registro = await comTempoLimite(getDoc(doc(this.firestore, `usuarios/${user.uid}`)));
    const basicos = this.dadosBasicos();

    return {
      ...basicos,
      ...(registro.data() as Partial<Usuario> | undefined),
      email: basicos.email
    };
  }

  async salvarPerfil(dados: Usuario): Promise<void> {
    const user = this.auth.currentUser;
    if (!user) {
      throw new Error('sem-login');
    }

    await comTempoLimite(setDoc(
      doc(this.firestore, `usuarios/${user.uid}`),
      {
        nome: dados.nome.trim(),
        nomeUsuario: dados.nomeUsuario.trim(),
        email: user.email ?? '',
        telefone: dados.telefone.trim(),
        cidade: dados.cidade.trim(),
        estado: dados.estado.trim().toUpperCase(),
        dataNascimento: dados.dataNascimento,
        atualizadoEm: serverTimestamp()
      },
      { merge: true }
    ));

    await updateProfile(user, { displayName: dados.nome.trim() });

    this.atividades.registrar({
      titulo: 'Perfil atualizado',
      texto: 'Você alterou seus dados pessoais.',
      icone: 'pessoa',
      rota: '/dados-pessoais'
    });
  }

  // ---------- Conta ----------

  async alterarNomeUsuario(nomeUsuario: string): Promise<void> {
    const user = this.auth.currentUser;
    if (!user) {
      throw new Error('sem-login');
    }
    await comTempoLimite(setDoc(doc(this.firestore, `usuarios/${user.uid}`),
      { nomeUsuario: nomeUsuario.trim(), atualizadoEm: serverTimestamp() }, { merge: true }));
    this.registrarConta('Nome de usuário alterado', 'Seu nome de usuário foi atualizado.');
  }

  // O e-mail só muda depois que a pessoa confirmar o link enviado para o novo endereço
  async alterarEmail(novo: string, senhaAtual: string): Promise<void> {
    await verifyBeforeUpdateEmail(await this.confirmarSenha(senhaAtual), novo.trim());
    this.registrarConta('Troca de e-mail solicitada', 'Confirme o link enviado ao novo endereço.');
  }

  async alterarSenha(senhaAtual: string, nova: string): Promise<void> {
    await updatePassword(await this.confirmarSenha(senhaAtual), nova);
    this.registrarConta('Senha alterada', 'Sua senha foi atualizada.');
  }

  private async confirmarSenha(senha: string) {
    const user = this.auth.currentUser;
    if (!user?.email) {
      throw new Error('sem-login');
    }
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, senha));
    return user;
  }

  private registrarConta(titulo: string, texto: string): void {
    this.atividades.registrar({ titulo, texto, icone: 'ajustes', rota: '/perfil' });
  }

  // ---------- Avatar ----------

  async carregarAvatar(): Promise<void> {
    await this.auth.authStateReady();

    const user = this.auth.currentUser;
    if (!user) {
      return;
    }

    const versao = this.versaoAvatar;
    const registro = await comTempoLimite(getDoc(doc(this.firestore, `usuarios/${user.uid}`)));
    const salvo = registro.data()?.['avatar'];

    // Não desfaz uma escolha feita enquanto a leitura acontecia
    if (salvo && versao === this.versaoAvatar) {
      this.avatar.set(sanitizarAvatar(salvo));
      this.guardarNoAparelho(user.uid, this.avatar()!);
    }
  }

  // Aplica na hora em todas as telas e grava na conta logo depois
  definirAvatar(avatar: AvatarConfig): void {
    const user = this.auth.currentUser;
    if (!user) {
      return;
    }

    const limpo = sanitizarAvatar(avatar);
    const versao = ++this.versaoAvatar;

    this.avatar.set(limpo);
    this.guardarNoAparelho(user.uid, limpo);
    this.avisoAvatar.set('Salvando...');

    clearTimeout(this.esperaAvatar);
    this.esperaAvatar = setTimeout(async () => {
      try {
        // O merge mantém os outros dados do perfil como estão
        await comTempoLimite(setDoc(
          doc(this.firestore, `usuarios/${user.uid}`),
          { avatar: limpo, atualizadoEm: serverTimestamp() },
          { merge: true }
        ));
        this.atividades.registrar({
          titulo: 'Avatar atualizado',
          texto: 'Você mudou o seu avatar.',
          icone: 'pessoa',
          rota: '/editar-avatar'
        }, 'avatar');
        if (versao === this.versaoAvatar) {
          this.avisoAvatar.set('Salvo na sua conta');
        }
      } catch (erro) {
        console.error('Erro ao salvar avatar:', erro);
        if (versao === this.versaoAvatar) {
          this.avisoAvatar.set('Salvo só neste aparelho. Confira a conexão e as regras do banco.');
        }
      }
    }, 600);
  }

  private guardarNoAparelho(uid: string, avatar: AvatarConfig): void {
    try {
      localStorage.setItem(`impulso-avatar-${uid}`, JSON.stringify(avatar));
    } catch {
      // armazenamento indisponível: segue só com a conta
    }
  }

  private lerAvatarDoAparelho(uid: string): AvatarConfig | null {
    try {
      const texto = localStorage.getItem(`impulso-avatar-${uid}`);
      return texto ? sanitizarAvatar(JSON.parse(texto)) : null;
    } catch {
      return null;
    }
  }
}
