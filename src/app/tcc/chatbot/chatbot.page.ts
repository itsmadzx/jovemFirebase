import { Component, ElementRef, ViewChild, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { CurriculoService } from '../../services/curriculo.service';
import { LumeService, Mensagem } from '../../services/lume.service';
import { PremiumService } from '../../services/premium.service';

interface Acao {
  icone: string;
  nome: string;
  pergunta: string;
  premium?: boolean;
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

  lume = inject(LumeService);
  premium = inject(PremiumService);
  private curriculo = inject(CurriculoService);
  private router = inject(Router);

  @ViewChild('fim') private fim?: ElementRef<HTMLElement>;

  readonly acoes: Acao[] = [
    { icone: 'documento', nome: 'Melhorar meu currículo', pergunta: 'Como posso fazer um bom currículo para o primeiro emprego?' },
    { icone: 'chat', nome: 'Preparar para entrevista', pergunta: 'Como me preparo para uma entrevista de jovem aprendiz?' },
    { icone: 'maleta', nome: 'Estágio ou aprendiz?', pergunta: 'Qual é a diferença entre estágio e jovem aprendiz?' },
    { icone: 'curso', nome: 'Escolher um curso', pergunta: 'Quais cursos fortalecem o currículo de quem está começando?' },
    { icone: 'olho', nome: 'Analisar meu currículo', pergunta: 'Analise meu currículo e dê sugestões personalizadas.', premium: true, curriculo: true },
    { icone: 'video', nome: 'Simular entrevista', pergunta: 'Simule uma entrevista de emprego comigo. Faça uma pergunta por vez, avalie minha resposta e só então faça a próxima.', premium: true },
    { icone: 'bussola', nome: 'Orientação detalhada', pergunta: 'Quero uma orientação profissional detalhada. Faça as perguntas necessárias, uma por vez, antes de recomendar um caminho.', premium: true }
  ];

  readonly texto = signal('');

  constructor() {
    // Mantém a última mensagem visível
    effect(() => {
      this.lume.mensagens();
      this.lume.pensando();
      this.rolar();
    });
  }

  ionViewDidEnter(): void {
    this.rolar();
  }

  enviar(): void {
    const texto = this.texto().trim();
    if (!texto || this.lume.pensando()) {
      return;
    }
    if (this.lume.restantes()) {
      this.texto.set('');
    }
    this.lume.enviar(texto);
  }

  tecla(evento: Event): void {
    const e = evento as KeyboardEvent;
    if (!e.shiftKey && !e.isComposing) {
      e.preventDefault();
      this.enviar();
    }
  }

  async usar(acao: Acao): Promise<void> {
    if (acao.premium && !this.premium.ativo()) {
      this.abrirPremium();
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
    this.lume.enviar(acao.pergunta, contexto);
  }

  limpar(): void {
    if (confirm('Apagar a conversa com o Lume?')) {
      this.lume.limpar();
    }
  }

  abrirPremium(): void {
    this.router.navigate(['/premium']);
  }

  hora(mensagem: Mensagem): string {
    return new Date(mensagem.hora).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  private rolar(): void {
    setTimeout(() => this.fim?.nativeElement.scrollIntoView({ block: 'end' }), 60);
  }
}
