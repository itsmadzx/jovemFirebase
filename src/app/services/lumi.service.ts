import { Injectable, computed, inject, signal } from '@angular/core';
import { Auth, authState } from '@angular/fire/auth';
import { Firestore, doc, getDoc, setDoc } from '@angular/fire/firestore';

import { Turno, perguntarIa } from './ia-api';
import { OfensivaService } from './ofensiva.service';
import { PremiumService } from './premium.service';

export interface Mensagem {
  de: 'lumi' | 'pessoa';
  texto: string;
  hora: number;
  offline?: boolean;    // respostas antigas, de antes da IA nova
}

export interface Conversa {
  id: string;
  titulo: string;
  mensagens: Mensagem[];
}

export interface Problema {
  explicacao: string;
  detalhe: string;
}

export const LIMITE_GRATIS = 10;
export const LIMITE_PREMIUM = 100;

// A chave fica só neste aparelho: nunca vai para o código nem para o GitHub
const CHAVE_IA = 'impulso-ia-chave';

const PERSONALIDADE = `Você é o Lumi, mascote e assistente de inteligência artificial do aplicativo Impulso Jovem,
que ajuda jovens brasileiros a entrar no mercado de trabalho.
Tom: formal, gentil, inteligente e proativo. Responda em português do Brasil.
Escopo: empregabilidade (currículo, entrevistas, estágio, jovem aprendiz, primeiro emprego, cursos, carreira,
comportamento profissional, direitos básicos do trabalho). Cumprimentos e conversa breve são bem-vindos.
Se pedirem algo fora do escopo, recuse com gentileza e ofereça ajuda dentro dele.
Não invente vagas, empresas, leis ou números; quando não tiver certeza, diga isso e indique a fonte oficial.
Não peça CPF, RG, senhas ou dados bancários. Alerte sobre vagas que cobram pagamento.
O app tem as telas Cursos, Vagas, Teste Vocacional, Currículo e Perfil.
Escreva em texto simples, sem markdown, em no máximo 180 palavras, e termine sugerindo um próximo passo.`;

@Injectable({ providedIn: 'root' })
export class LumiService {

  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private premium = inject(PremiumService);
  private ofensiva = inject(OfensivaService);
  private conversa = 0;
  private contexto = '';

  readonly chave = signal(lerChave());
  readonly conversas = signal<Conversa[]>([]);      // a mais recente primeiro
  readonly atual = signal('');                       // vazio = conversa nova
  readonly mensagens = computed(() => this.conversas().find(c => c.id === this.atual())?.mensagens ?? []);
  readonly pensando = signal(false);
  readonly usadas = signal(0);
  readonly aviso = signal('');
  readonly problema = signal<Problema | null>(null);

  readonly limite = computed(() => this.premium.ativo() ? LIMITE_PREMIUM : LIMITE_GRATIS);
  readonly restantes = computed(() => Math.max(0, this.limite() - this.usadas()));

  constructor() {
    authState(this.auth).subscribe(usuario => {
      this.conversa++;
      this.pensando.set(false);
      this.aviso.set('');
      this.problema.set(null);
      this.usadas.set(0);
      this.conversas.set(usuario ? this.ler(usuario.uid) : []);
      this.atual.set(this.conversas()[0]?.id ?? '');

      if (usuario) {
        getDoc(doc(this.firestore, `usuarios/${usuario.uid}`))
          .then(registro => {
            const uso = registro.data()?.['chat'];
            if (uso?.dia === this.hoje()) {
              this.usadas.update(atual => Math.max(atual, Number(uso.total) || 0));
            }
          })
          .catch(erro => console.error('Erro ao ler o uso do chat:', erro));
      }
    });
  }

  definirChave(chave: string): boolean {
    const limpa = chave.replace(/\s|["']/g, '');
    if (limpa.length < 20) {
      return false;
    }
    this.chave.set(limpa);
    this.problema.set(null);
    try {
      localStorage.setItem(CHAVE_IA, limpa);
    } catch {
      // sem armazenamento: a chave vale só enquanto o app estiver aberto
    }
    return true;
  }

  removerChave(): void {
    this.chave.set('');
    this.problema.set(null);
    try {
      localStorage.removeItem(CHAVE_IA);
    } catch {
      // nada guardado
    }
  }

  // "contexto" vai para a IA, mas não aparece no balão
  async enviar(texto: string, contexto = ''): Promise<void> {
    const uid = this.auth.currentUser?.uid;
    const limpo = texto.trim().slice(0, 1500);

    if (!uid || !limpo || !this.chave() || this.pensando()) {
      return;
    }
    if (!this.restantes()) {
      this.aviso.set('Você usou todas as mensagens de hoje.');
      return;
    }

    this.contexto = contexto;
    this.ofensiva.marcar();
    this.adicionar(uid, { de: 'pessoa', texto: limpo, hora: Date.now() });
    await this.responder(uid);
  }

  // Reenvia a última pergunta que ficou sem resposta
  async tentarDeNovo(): Promise<void> {
    const uid = this.auth.currentUser?.uid;
    if (uid && this.chave() && !this.pensando() && this.mensagens().at(-1)?.de === 'pessoa') {
      await this.responder(uid);
    }
  }

  nova(): void {
    this.abrir('');
  }

  abrir(id: string): void {
    if (this.pensando()) {
      return;
    }
    this.atual.set(id);
    this.contexto = '';
    this.aviso.set('');
    this.problema.set(null);
  }

  apagar(id: string): void {
    const uid = this.auth.currentUser?.uid;
    if (!uid || this.pensando()) {
      return;
    }
    this.conversas.update(lista => lista.filter(c => c.id !== id));
    if (this.atual() === id) {
      this.abrir('');
    }
    this.guardar(uid);
  }

  private async responder(uid: string): Promise<void> {
    const conversa = this.conversa;
    const turnos: Turno[] = this.mensagens().filter(m => !m.offline).slice(-12)
      .map(m => ({ de: m.de === 'pessoa' ? 'pessoa' as const : 'ia' as const, texto: m.texto }));
    const ultimo = turnos.at(-1);
    if (ultimo && this.contexto) {
      ultimo.texto = `${ultimo.texto}\n\n${this.contexto}`;
    }

    this.aviso.set('');
    this.problema.set(null);
    this.pensando.set(true);

    try {
      const resposta = await perguntarIa(this.chave(), PERSONALIDADE, turnos);
      if (conversa !== this.conversa) { return; }
      this.contexto = '';
      this.adicionar(uid, { de: 'lumi', texto: resposta, hora: Date.now() });
      this.contar(uid);
    } catch (erro) {
      console.error('IA indisponível:', erro);
      if (conversa !== this.conversa) { return; }
      this.problema.set(erro as Problema);
    } finally {
      if (conversa === this.conversa) {
        this.pensando.set(false);
      }
    }
  }

  private contar(uid: string): void {
    this.usadas.update(total => total + 1);
    setDoc(doc(this.firestore, `usuarios/${uid}`),
      { chat: { dia: this.hoje(), total: this.usadas() } }, { merge: true })
      .catch(erro => console.error('Erro ao salvar o uso do chat:', erro));
  }

  private hoje(): string {
    return new Date().toLocaleDateString('pt-BR');
  }

  private adicionar(uid: string, mensagem: Mensagem): void {
    const antiga = this.conversas().find(c => c.id === this.atual());
    const conversa: Conversa = antiga
      ? { ...antiga, mensagens: [...antiga.mensagens, mensagem].slice(-60) }
      : { id: Date.now().toString(36), titulo: mensagem.texto.slice(0, 45), mensagens: [mensagem] };

    this.atual.set(conversa.id);
    this.conversas.update(lista => [conversa, ...lista.filter(c => c.id !== conversa.id)].slice(0, 30));
    this.guardar(uid);
  }

  private guardar(uid: string): void {
    try {
      localStorage.setItem(`impulso-conversas-${uid}`, JSON.stringify(this.conversas()));
      localStorage.removeItem(`impulso-lumi-${uid}`);
    } catch {
      // sem armazenamento: as conversas ficam só enquanto o app estiver aberto
    }
  }

  private ler(uid: string): Conversa[] {
    try {
      const salvas = localStorage.getItem(`impulso-conversas-${uid}`);
      if (salvas) {
        const lista = JSON.parse(salvas);
        return Array.isArray(lista) ? lista : [];
      }
      // A conversa única da versão anterior vira a primeira da lista
      const antigas: Mensagem[] = JSON.parse(localStorage.getItem(`impulso-lumi-${uid}`) ?? '[]')
        .filter((m: Mensagem) => !m.offline);
      return antigas.length
        ? [{ id: 'primeira', titulo: antigas[0].texto.slice(0, 45), mensagens: antigas }]
        : [];
    } catch {
      return [];
    }
  }
}

function lerChave(): string {
  try {
    return localStorage.getItem(CHAVE_IA) ?? '';
  } catch {
    return '';
  }
}
