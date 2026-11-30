import { Component, ElementRef, ViewChild, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { CurriculoService } from '../../services/curriculo.service';
import { LumiService, Mensagem } from '../../services/lumi.service';
import { PremiumService } from '../../services/premium.service';
import { UsuarioService } from '../../services/usuario.service';

interface Acao {
  icone: string;
  nome: string;
  pergunta: string;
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
  private usuarios = inject(UsuarioService);

  @ViewChild('fim') private fim?: ElementRef<HTMLElement>;

  readonly acoes: Acao[] = [
    { icone: 'maleta', nome: 'Como me comportar na entrevista?', pergunta: 'Como devo me comportar em uma entrevista de emprego?' },
    { icone: 'documento', nome: 'Exemplos de resumo profissional', pergunta: 'Pode me dar exemplos de resumo profissional para quem busca o primeiro emprego?' },
    { icone: 'curso', nome: 'Quais cursos são mais valorizados?', pergunta: 'Quais cursos são mais valorizados para quem está começando?' },
    { icone: 'olho', nome: 'Analisar meu currículo', pergunta: 'Analise meu currículo e dê sugestões.', curriculo: true },
    { icone: 'relogio', nome: 'Estágio ou jovem aprendiz?', pergunta: 'Qual é a diferença entre estágio e jovem aprendiz?' }
  ];

  readonly texto = signal('');
  readonly novaChave = signal('');
  readonly avisoChave = signal('');
  readonly trocando = signal(false);
  readonly historico = signal(false);
  readonly configurar = computed(() => !this.lumi.chave() || this.trocando());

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

  apagar(id: string): void {
    if (confirm('Apagar essa conversa?')) {
      this.lumi.apagar(id);
    }
  }

  ionViewWillLeave(): void {
    this.historico.set(false);
  }

  abrirPremium(): void {
    this.router.navigate(['/premium']);
  }

  salvarChave(): void {
    if (!this.lumi.definirChave(this.novaChave())) {
      this.avisoChave.set('Essa chave parece incompleta. Copie a chave inteira.');
      return;
    }
    this.novaChave.set('');
    this.avisoChave.set('');
    this.trocando.set(false);
    // Responde a pergunta que tinha ficado sem resposta
    this.lumi.tentarDeNovo();
  }

  removerChave(): void {
    this.lumi.removerChave();
    this.trocando.set(false);
  }

  nome(): string {
    return this.usuarios.dadosBasicos().nome.split(' ')[0] || 'tudo bem';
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
