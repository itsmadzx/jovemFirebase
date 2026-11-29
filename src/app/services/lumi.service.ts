import { Injectable, computed, inject, signal } from '@angular/core';
import { Auth, authState } from '@angular/fire/auth';
import { Firestore, doc, getDoc, setDoc } from '@angular/fire/firestore';
import { GoogleAIBackend, getAI, getGenerativeModel } from 'firebase/ai';

import { PremiumService } from './premium.service';
import { codigoDeTeste, ligarProtecao } from './protecao';

export interface Mensagem {
  de: 'lumi' | 'pessoa';
  texto: string;
  hora: number;
  offline?: boolean;
}

export interface Problema {
  explicacao: string;
  detalhe: string;
  codigo: string;       // código de teste do App Check (só no computador de quem programa)
}

// Traduz o erro do Firebase em uma instrução
function explicar(erro: unknown): string {
  const e = erro as { code?: string; message?: string };
  const texto = `${e?.code ?? ''} ${e?.message ?? ''}`.toLowerCase();

  if (/api-not-enabled|has not been used|is disabled|service_disabled/.test(texto)) {
    return 'O AI Logic não está ativado. No console do Firebase, abra AI Logic, clique em "Começar" e escolha "Gemini Developer API".';
  }
  if (/app.?check|401|403|unauthenticated|permission/.test(texto)) {
    return 'O Firebase recusou o pedido. Cadastre o código abaixo no App Check (veja os passos) e recarregue a página.';
  }
  if (/429|quota|resource.?exhausted/.test(texto)) {
    return 'O limite gratuito de pedidos foi atingido. Aguarde alguns minutos.';
  }
  if (/404|not.?found/.test(texto)) {
    return 'O modelo de IA não foi encontrado neste projeto.';
  }
  if (/fetch|network|tempo-esgotado/.test(texto)) {
    return 'Não houve resposta. Confira a internet.';
  }
  return 'A IA respondeu com um erro inesperado.';
}

export const LIMITE_GRATIS = 10;
export const LIMITE_PREMIUM = 100;

// Modelos sem cobrança listados pelo Firebase; se um falhar, tenta o próximo
const MODELOS = ['gemini-4-hydrogen', 'gemini-3.8-flash', 'gemini-3.5-flash-lite'];

const PERSONALIDADE = `Você é o Lumi, mascote e assistente de inteligência artificial do aplicativo Impulso Jovem,
que ajuda jovens brasileiros a entrar no mercado de trabalho.
Tom: formal, gentil, inteligente e proativo. Responda em português do Brasil.
Escopo: empregabilidade (currículo, entrevistas, estágio, jovem aprendiz, primeiro emprego, cursos, carreira,
comportamento profissional, direitos básicos do trabalho). Se pedirem algo fora disso, recuse com gentileza
e ofereça ajuda dentro do escopo. Não invente vagas, empresas, leis ou números; quando não tiver certeza, diga isso
e indique a fonte oficial. Não peça CPF, RG, senhas ou dados bancários. Alerte sobre vagas que cobram pagamento.
O app tem as telas Cursos, Vagas, Teste Vocacional, Currículo e Perfil.
Escreva em texto simples, sem markdown, em no máximo 180 palavras, e termine sugerindo um próximo passo.`;

// Respostas prontas para quando a IA não estiver disponível
const OFFLINE: [RegExp, string][] = [
  [/curr[ií]culo|cv\b/i, 'Um bom currículo para quem está começando cabe em uma página: contato, objetivo claro, formação, cursos, habilidades e atividades como voluntariado ou projetos escolares. Revise a ortografia e adapte o objetivo a cada vaga. Próximo passo: monte o seu na tela Currículo.'],
  [/entrevista/i, 'Antes da entrevista, pesquise a empresa, prepare uma apresentação de um minuto e pense em exemplos reais de quando você resolveu um problema ou trabalhou em equipe. Chegue com antecedência e leve perguntas sobre a vaga. Próximo passo: escreva sua apresentação e treine em voz alta.'],
  [/aprendiz|est[aá]gio|vaga|emprego/i, 'Jovem aprendiz combina trabalho e formação profissional; o estágio é ligado ao curso que você faz. Leia os requisitos, o prazo e a descrição com atenção, e desconfie de qualquer cobrança. Próximo passo: abra a tela Vagas e favorite as que combinam com você.'],
  [/curso|aprender|estudar/i, 'Cursos curtos fortalecem o currículo. Comunicação, planilhas e noções de tecnologia são úteis em muitas áreas. Próximo passo: veja a tela Cursos e marque um como "Estou fazendo".'],
  [/carreira|[aá]rea|profiss|vocac/i, 'Observe as atividades que você faz com interesse e as que outras pessoas elogiam em você. Os testes vocacionais ajudam a organizar essas pistas, sem decidir por você. Próximo passo: faça um teste na tela Teste Vocacional.'],
  [/./, 'Posso ajudar com currículo, entrevistas, vagas, cursos e escolha de carreira. Conte em qual desses temas você está e o que já tentou, para eu orientar o próximo passo.']
];

@Injectable({ providedIn: 'root' })
export class LumiService {

  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private premium = inject(PremiumService);
  private conversa = 0;

  readonly mensagens = signal<Mensagem[]>([]);
  readonly pensando = signal(false);
  readonly usadas = signal(0);
  readonly aviso = signal('');
  // Preenchido quando a IA falha: diz o que ajustar no Firebase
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
      this.mensagens.set(usuario ? this.ler(usuario.uid) : []);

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

  // "contexto" vai para a IA, mas não aparece no balão
  async enviar(texto: string, contexto = ''): Promise<void> {
    const uid = this.auth.currentUser?.uid;
    const limpo = texto.trim().slice(0, 1500);

    if (!uid || !limpo || this.pensando()) {
      return;
    }
    if (!this.restantes()) {
      this.aviso.set('Você usou todas as mensagens de hoje.');
      return;
    }

    const conversa = this.conversa;
    const anteriores = this.mensagens().filter(m => !m.offline).slice(-12);
    this.aviso.set('');
    this.problema.set(null);
    this.adicionar(uid, { de: 'pessoa', texto: limpo, hora: Date.now() });
    this.pensando.set(true);

    try {
      const resposta = await this.perguntar(anteriores, contexto ? `${limpo}\n\n${contexto}` : limpo);
      if (conversa !== this.conversa) { return; }
      this.adicionar(uid, { de: 'lumi', texto: resposta, hora: Date.now() });
      this.contar(uid);
    } catch (erro) {
      console.error('IA indisponível:', erro);
      if (conversa !== this.conversa) { return; }
      const pronta = OFFLINE.find(([padrao]) => padrao.test(limpo))![1];
      this.adicionar(uid, { de: 'lumi', texto: pronta, hora: Date.now(), offline: true });
      this.problema.set({
        explicacao: explicar(erro),
        detalhe: String((erro as Error)?.message ?? erro).slice(0, 300),
        codigo: codigoDeTeste()
      });
    } finally {
      if (conversa === this.conversa) {
        this.pensando.set(false);
      }
    }
  }

  limpar(): void {
    const uid = this.auth.currentUser?.uid;
    if (!uid) {
      return;
    }
    this.conversa++;
    this.pensando.set(false);
    this.aviso.set('');
    this.problema.set(null);
    this.mensagens.set([]);
    this.guardar(uid);
  }

  private async perguntar(anteriores: Mensagem[], texto: string): Promise<string> {
    ligarProtecao(this.auth.app);
    const ia = getAI(this.auth.app, { backend: new GoogleAIBackend() });
    // O histórico precisa começar por uma mensagem da pessoa
    const inicio = anteriores.findIndex(m => m.de === 'pessoa');
    const historico = (inicio < 0 ? [] : anteriores.slice(inicio)).map(m => ({
      role: m.de === 'pessoa' ? 'user' as const : 'model' as const,
      parts: [{ text: m.texto }]
    }));

    // O erro mais útil é o primeiro que não seja "modelo inexistente"
    let falha: unknown;
    for (const modelo of MODELOS) {
      try {
        const chat = getGenerativeModel(ia, { model: modelo, systemInstruction: PERSONALIDADE })
          .startChat({ history: historico });
        const resultado = await Promise.race([
          chat.sendMessage(texto),
          new Promise<never>((_, recusar) => setTimeout(() => recusar(new Error('tempo-esgotado')), 25000))
        ]);
        const resposta = resultado.response.text().trim();
        if (resposta) {
          return resposta;
        }
        throw new Error('resposta-vazia');
      } catch (erro) {
        if (!falha || /404|not.?found/i.test(String((falha as Error).message))) {
          falha = erro;
        }
      }
    }
    throw falha;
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
    this.mensagens.update(lista => [...lista, mensagem].slice(-60));
    this.guardar(uid);
  }

  private guardar(uid: string): void {
    try {
      localStorage.setItem(`impulso-lumi-${uid}`, JSON.stringify(this.mensagens()));
    } catch {
      // sem armazenamento: a conversa fica só enquanto o app estiver aberto
    }
  }

  private ler(uid: string): Mensagem[] {
    try {
      const lista = JSON.parse(localStorage.getItem(`impulso-lumi-${uid}`) ?? '[]');
      return Array.isArray(lista) ? lista : [];
    } catch {
      return [];
    }
  }
}
