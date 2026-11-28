import { Injectable, inject } from '@angular/core';
import {
  Auth,
  createUserWithEmailAndPassword,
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

  // Avatar já carregado nesta sessão, para a bolinha da home e do perfil não piscarem.
  // Guardamos de quem ele é para nunca mostrar o avatar de outra conta.
  private avatarEmCache: AvatarConfig | null = null;
  private avatarDoUid: string | null = null;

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
    this.avatarEmCache = null;
    this.avatarDoUid = null;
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

    this.guardarAvatar(user.uid, registro.data());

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

  // ---------- Avatar ----------

  // Avatar desta pessoa que já foi carregado (ou null se ainda não carregou / não escolheu um)
  avatarAtual(): AvatarConfig | null {
    return this.avatarDoUid && this.avatarDoUid === this.auth.currentUser?.uid
      ? this.avatarEmCache
      : null;
  }

  async carregarAvatar(): Promise<AvatarConfig | null> {
    await this.auth.authStateReady();

    const user = this.auth.currentUser;
    if (!user) {
      throw new Error('sem-login');
    }

    const registro = await comTempoLimite(getDoc(doc(this.firestore, `usuarios/${user.uid}`)));
    this.guardarAvatar(user.uid, registro.data());

    return this.avatarAtual();
  }

  // O merge mantém os outros dados do perfil como estão
  async salvarAvatar(avatar: AvatarConfig): Promise<void> {
    const user = this.auth.currentUser;
    if (!user) {
      throw new Error('sem-login');
    }

    const limpo = sanitizarAvatar(avatar);

    await comTempoLimite(setDoc(
      doc(this.firestore, `usuarios/${user.uid}`),
      { avatar: limpo, atualizadoEm: serverTimestamp() },
      { merge: true }
    ));

    this.avatarEmCache = limpo;
    this.avatarDoUid = user.uid;

    this.atividades.registrar({
      titulo: 'Avatar atualizado',
      texto: 'Você mudou o seu avatar.',
      icone: 'pessoa',
      rota: '/perfil'
    });
  }

  private guardarAvatar(uid: string, dados: any) {
    this.avatarEmCache = dados?.avatar ? sanitizarAvatar(dados.avatar) : null;
    this.avatarDoUid = uid;
  }
}
