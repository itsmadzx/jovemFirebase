import { Component, ElementRef, ViewChild, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { CurriculoService } from '../../services/curriculo.service';
import { LumiService, Mensagem } from '../../services/lumi.service';
import { PremiumService } from '../../services/premium.service';

interface Acao {
  icone: string;
  nome: string;
  pergunta: string;      // vazia = só leva ao campo de texto
  curriculo?: boolean;
}

// Dados do currículo enviados à IA na análise: nada de nome, contato, endereço ou filiação
const PARA_ANALISE = ['objetivo', 'resumo', 'habilidades', 'idiomas', 'disponibilidade', 'adicionais'];

@Component({
  selector: 'app-chatbot',
  templateUrl: './chatbot.page.html',
  styleUrls: ['./chatbot.page.scss'],
  standalone: false,
})
export class ChatbotPage {

  lumi = inject(LumiService);
  premium = inject(PremiumService);
  private curriculo = inject(CurriculoService);
  private router = inject(Router);

  @ViewChild('fim') private fim?: ElementRef<HTMLElement>;
  @ViewChild('campo') private campo?: ElementRef<HTMLTextAreaElement>;

  readonly acoes: Acao[] = [
    { icone: 'maleta', nome: 'Como me comportar na entrevista?', pergunta: 'Como devo me comportar em uma entrevista de emprego?' },
    { icone: 'documento', nome: 'Exemplos de resumo profissional', pergunta: 'Pode me dar exemplos de resumo profissional para quem busca o primeiro emprego?' },
    { icone: 'curso', nome: 'Quais cursos são mais valorizados?', pergunta: 'Quais cursos são mais valorizados para quem está começando?' },
    { icone: 'olho', nome: 'Analisar meu currículo', pergunta: 'Analise meu currículo e dê sugestões.', curriculo: true },
    { icone: 'relogio', nome: 'Estágio ou jovem aprendiz?', pergunta: 'Qual é a diferença entre estágio e jovem aprendiz?' },
    { icone: 'ajuda', nome: 'Tire outra dúvida', pergunta: '' }
  ];

  readonly texto = signal('');
  readonly copiado = signal(false);

  constructor() {
    // Mantém a última mensagem visível
    effect(() => {
      this.lumi.mensagens();
      this.lumi.pensando();
      this.lumi.problema();
      this.rolar();
    });
  }

  ionViewDidEnter(): void {
    this.rolar();
  }

  enviar(): void {
    const texto = this.texto().trim();
    if (!texto || this.lumi.pensando()) {
      return;
    }
    if (this.lumi.restantes()) {
      this.texto.set('');
    }
    this.lumi.enviar(texto);
  }

  tecla(evento: Event): void {
    const e = evento as KeyboardEvent;
    if (!e.shiftKey && !e.isComposing) {
      e.preventDefault();
      this.enviar();
    }
  }

  async usar(acao: Acao): Promise<void> {
    if (!acao.pergunta) {
      this.campo?.nativeElement.focus();
      return;
    }
    let contexto = '';

    if (acao.curriculo) {
      if (!this.curriculo.pronto()) {
        await this.curriculo.carregar();
      }
      const base = this.curriculo.base();
      const pessoais = Object.fromEntries(PARA_ANALISE.map(k => [k, base.pessoais[k]]).filter(([, v]) => v));
      const semId = (lista: Record<string, string>[]) => lista.map(({ id, codigo, ...resto }) => resto);
      const dados = {
        ...pessoais,
        escolaridade: semId(base.escolaridade),
        experiencias: semId(base.experiencias),
        cursos: semId(base.cursos)
      };
      contexto = `Dados do currículo salvo (sem nome e contatos): ${JSON.stringify(dados).slice(0, 4000)}`;
    }
    this.lumi.enviar(acao.pergunta, contexto);
  }

  limpar(): void {
    if (confirm('Apagar a conversa com o Lumi?')) {
      this.lumi.limpar();
    }
  }

  abrirPremium(): void {
    this.router.navigate(['/premium']);
  }

  copiar(codigo: string): void {
    navigator.clipboard?.writeText(codigo).then(() => this.copiado.set(true)).catch(() => undefined);
  }

  hora(mensagem: Mensagem): string {
    return new Date(mensagem.hora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  private rolar(): void {
    // Sem conversa, a tela fica no começo
    if (this.lumi.mensagens().length) {
      setTimeout(() => this.fim?.nativeElement.scrollIntoView({ block: 'end' }), 60);
    }
  }
}
