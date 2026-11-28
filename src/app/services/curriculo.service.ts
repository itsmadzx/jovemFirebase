import { Injectable, inject, signal } from '@angular/core';
import { Auth, authState } from '@angular/fire/auth';
import {
  Firestore, addDoc, collection, deleteDoc, doc, getDoc, onSnapshot, setDoc
} from '@angular/fire/firestore';

import { montarPaginas } from '../curriculo-pdf/layout';
import { Base, Selecao, baseVazia } from '../curriculo-pdf/modelo';
import { gerarPdf } from '../curriculo-pdf/pdf';
import { AtividadeService } from './atividade.service';

// Cada currículo guarda uma cópia dos dados do momento em que foi gerado
export interface Curriculo {
  id: string;
  criadoEm: number;
  base: Base;
  selecao: Selecao;
}

export interface Certificado {
  id: string;
  nome: string;
  instituicao: string;
  conclusao: string;
  horas: string;
  arquivo: string;        // data URL (imagem ou PDF), opcional
  nomeArquivo: string;
  criadoEm: number;
}

export function baixarArquivo(url: string, nome: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = nome;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

// Reduz uma imagem para caber no banco. proporcao = largura / altura (corta o excesso)
export async function reduzirImagem(arquivo: File, maximo: number, proporcao?: number): Promise<string> {
  const imagem = await createImageBitmap(arquivo);
  let sw = imagem.width;
  let sh = imagem.height;

  if (proporcao) {
    if (sw / sh > proporcao) { sw = sh * proporcao; } else { sh = sw / proporcao; }
  }

  const escala = Math.min(1, maximo / Math.max(sw, sh));
  const tela = document.createElement('canvas');
  tela.width = Math.round(sw * escala);
  tela.height = Math.round(sh * escala);

  const contexto = tela.getContext('2d')!;
  contexto.fillStyle = '#ffffff';
  contexto.fillRect(0, 0, tela.width, tela.height);
  contexto.drawImage(imagem, (imagem.width - sw) / 2, (imagem.height - sh) / 2, sw, sh, 0, 0, tela.width, tela.height);

  return tela.toDataURL('image/jpeg', 0.82);
}

@Injectable({ providedIn: 'root' })
export class CurriculoService {

  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private atividades = inject(AtividadeService);
  private paradas: (() => void)[] = [];
  private espera?: ReturnType<typeof setTimeout>;
  private editado = false;

  readonly base = signal<Base>(baseVazia());
  readonly pronto = signal(false);
  readonly estado = signal('');
  readonly lista = signal<Curriculo[]>([]);
  readonly certificados = signal<Certificado[]>([]);
  readonly erro = signal('');

  constructor() {
    authState(this.auth).subscribe(usuario => {
      this.paradas.forEach(parar => parar());
      this.paradas = [];
      clearTimeout(this.espera);
      this.editado = false;
      this.pronto.set(false);
      this.base.set(baseVazia());
      this.lista.set([]);
      this.certificados.set([]);
      this.estado.set('');
      this.erro.set('');

      if (!usuario) {
        return;
      }

      const raiz = `usuarios/${usuario.uid}`;
      this.carregar(usuario.uid);

      const falha = (erro: unknown) => {
        console.error('Erro ao ler Meu Espaço:', erro);
        this.erro.set('Não foi possível carregar seus arquivos. Confira a conexão e as regras do banco.');
      };

      this.paradas.push(
        onSnapshot(collection(this.firestore, `${raiz}/curriculos`), r => this.lista.set(
          r.docs.map(d => ({ ...(d.data() as Omit<Curriculo, 'id'>), id: d.id }))
            .sort((a, b) => b.criadoEm - a.criadoEm)), falha),
        onSnapshot(collection(this.firestore, `${raiz}/certificados`), r => this.certificados.set(
          r.docs.map(d => ({ ...(d.data() as Omit<Certificado, 'id'>), id: d.id }))
            .sort((a, b) => b.criadoEm - a.criadoEm)), falha)
      );
    });
  }

  async carregar(uid = this.auth.currentUser?.uid): Promise<void> {
    if (!uid) {
      return;
    }
    this.erro.set('');

    try {
      const registro = await getDoc(doc(this.firestore, `usuarios/${uid}/curriculo/base`));
      if (!this.editado) {
        const salvo = registro.data() as Partial<Base> | undefined;
        const base = { ...baseVazia(), ...salvo };
        if (!salvo) {
          base.pessoais = {
            nome: this.auth.currentUser?.displayName ?? '',
            email: this.auth.currentUser?.email ?? ''
          };
        }
        this.base.set(base);
      }
      this.pronto.set(true);
    } catch (erro) {
      console.error('Erro ao carregar dados do currículo:', erro);
      // Sem leitura não há edição, para não apagar o que já está salvo
      this.erro.set('Não foi possível carregar seus dados. Tente novamente.');
    }
  }

  // Salva automaticamente alguns instantes depois da última mudança
  atualizar(base: Base): void {
    const uid = this.auth.currentUser?.uid;
    if (!uid || !this.pronto()) {
      return;
    }
    this.editado = true;
    this.base.set(base);
    this.estado.set('Salvando...');

    clearTimeout(this.espera);
    this.espera = setTimeout(() => {
      setDoc(doc(this.firestore, `usuarios/${uid}/curriculo/base`), base)
        .then(() => {
          this.estado.set('Tudo salvo na sua conta');
          this.atividades.registrar({
            titulo: 'Dados do currículo salvos',
            texto: 'Suas informações profissionais foram atualizadas.',
            icone: 'documento',
            rota: '/curriculo'
          }, 'curriculo-base');
        })
        .catch(erro => {
          console.error('Erro ao salvar dados do currículo:', erro);
          this.estado.set('Não foi possível salvar. Confira a conexão e as regras do banco.');
        });
    }, 900);
  }

  async gerar(selecao: Selecao): Promise<void> {
    const raiz = this.raiz();
    const copia = JSON.parse(JSON.stringify({ base: this.base(), selecao })) as { base: Base; selecao: Selecao };

    // A cópia leva somente o que foi escolhido
    copia.base.pessoais = Object.fromEntries(
      Object.entries(copia.base.pessoais).filter(([k]) => selecao.campos.includes(k)));
    for (const lista of ['escolaridade', 'experiencias', 'cursos'] as const) {
      copia.base[lista] = copia.base[lista].filter(item => selecao[lista].includes(item['id']));
    }
    if (!selecao.foto) {
      copia.base.foto = '';
    }

    await addDoc(collection(this.firestore, `${raiz}/curriculos`), { ...copia, criadoEm: Date.now() });
    this.atividades.registrar({
      titulo: 'Currículo gerado',
      texto: `"${selecao.titulo}" está em Meu Espaço.`,
      icone: 'documento',
      rota: '/perfil'
    });
  }

  baixar(curriculo: Curriculo): void {
    const dados = gerarPdf(montarPaginas(curriculo.base, curriculo.selecao));
    const url = URL.createObjectURL(new Blob([dados], { type: 'application/pdf' }));
    const nome = curriculo.selecao.titulo.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'curriculo';
    baixarArquivo(url, `${nome}.pdf`);
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  async excluir(curriculo: Curriculo): Promise<void> {
    await deleteDoc(doc(this.firestore, `${this.raiz()}/curriculos/${curriculo.id}`));
    this.atividades.registrar({
      titulo: 'Currículo excluído',
      texto: `Você excluiu "${curriculo.selecao.titulo}".`,
      icone: 'documento',
      rota: '/perfil'
    });
  }

  async adicionarCertificado(dados: Omit<Certificado, 'id' | 'criadoEm'>): Promise<void> {
    await addDoc(collection(this.firestore, `${this.raiz()}/certificados`), { ...dados, criadoEm: Date.now() });
    this.atividades.registrar({
      titulo: 'Certificado guardado',
      texto: `"${dados.nome}" está em Meu Espaço.`,
      icone: 'certificado',
      rota: '/perfil'
    });
  }

  async excluirCertificado(certificado: Certificado): Promise<void> {
    await deleteDoc(doc(this.firestore, `${this.raiz()}/certificados/${certificado.id}`));
    this.atividades.registrar({
      titulo: 'Certificado excluído',
      texto: `Você excluiu "${certificado.nome}".`,
      icone: 'certificado',
      rota: '/perfil'
    });
  }

  private raiz(): string {
    const uid = this.auth.currentUser?.uid;
    if (!uid) {
      throw new Error('sem-login');
    }
    return `usuarios/${uid}`;
  }
}
