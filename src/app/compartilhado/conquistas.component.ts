import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { Auth } from '@angular/fire/auth';
import { Firestore, collection, doc, onSnapshot, setDoc } from '@angular/fire/firestore';
import { Router } from '@angular/router';

import { ALTURA, Elemento, LARGURA, medir } from '../curriculo-pdf/layout';
import { gerarPdf } from '../curriculo-pdf/pdf';
import { CurriculoService, baixarArquivo } from '../services/curriculo.service';
import { FavoritosService } from '../services/favoritos.service';
import { OfensivaService } from '../services/ofensiva.service';
import { UsuarioService } from '../services/usuario.service';

interface Questao { p: string; o: string[]; c: number; porque: string; }
interface Quiz { id: string; nome: string; questoes: Questao[]; }

const QUIZZES: Quiz[] = [
  { id: 'profissional', nome: 'Quiz de conhecimentos profissionais', questoes: [
    { p: 'O que é o programa Jovem Aprendiz?', o: ['Um curso sem vínculo com empresa', 'Um contrato que une trabalho e formação profissional', 'Um trabalho voluntário'], c: 1, porque: 'A aprendizagem combina contrato de trabalho e curso de formação.' },
    { p: 'Uma vaga pede pagamento para contratar. O que fazer?', o: ['Pagar logo', 'Enviar os documentos e depois pagar', 'Desconfiar e não pagar'], c: 2, porque: 'Cobrança para contratar é sinal de golpe.' },
    { p: 'Qual atitude demonstra proatividade?', o: ['Esperar sempre uma ordem', 'Perceber um problema e propor uma solução', 'Fazer só o que gosta'], c: 1, porque: 'Proatividade é agir e sugerir sem esperar ser cobrado.' }
  ] },
  { id: 'entrevista', nome: 'Teste sobre entrevistas de emprego', questoes: [
    { p: 'Antes da entrevista, o ideal é:', o: ['Pesquisar sobre a empresa', 'Decorar respostas de outra pessoa', 'Chegar sem se preparar'], c: 0, porque: 'Conhecer a empresa mostra interesse e dá segurança.' },
    { p: 'Sobre o horário:', o: ['Chegar um pouco atrasado', 'Chegar com alguns minutos de antecedência', 'Chegar duas horas antes'], c: 1, porque: 'Uma pequena antecedência demonstra organização.' },
    { p: 'Se não souber uma resposta:', o: ['Inventar', 'Ficar em silêncio até o fim', 'Ser sincero e mostrar vontade de aprender'], c: 2, porque: 'Sinceridade e disposição contam muito.' }
  ] }
];

const RESUMOS = [
  { titulo: 'Primeiro emprego', minimo: 1, texto: 'Valorize escola, projetos, voluntariado e cursos. Mostre disposição para aprender e adapte seu objetivo à vaga.' },
  { titulo: 'Como se destacar', minimo: 2, texto: 'Dê exemplos reais do que você fez, revise a ortografia e responda aos contatos com educação e rapidez.' },
  { titulo: 'Planejando a carreira', minimo: 3, texto: 'Escolha uma área para explorar, faça um curso curto, converse com quem atua nela e reveja seu plano a cada três meses.' }
];

// Gamificação do projeto: selos, desafios, certificados e resumos (sem valor financeiro)
@Component({
  selector: 'app-conquistas',
  template: `
    <h2>Minhas conquistas</h2>
    <section class="ij-card">
      <p class="frase">Você tem potencial para construir o seu futuro. Cada pequena ação conta na sua trajetória.</p>
      <div class="ij-linha entre"><b>{{ ganhos() }} de {{ selos().length }} selos</b><span>{{ ofensiva.dias() }} dia(s) de ofensiva</span></div>
      <div class="barra" role="progressbar" aria-valuemin="0" [attr.aria-valuemax]="selos().length" [attr.aria-valuenow]="ganhos()">
        <i [style.width.%]="ganhos() / selos().length * 100"></i>
      </div>
      <div class="selos">
        @for (s of selos(); track s.nome) {
          <div [class.ganho]="s.ok">
            <span><app-icone [nome]="s.ok ? s.icone : 'cadeado'"></app-icone></span>
            <b>{{ s.nome }}</b><small>{{ s.ok ? 'Conquistado' : s.como }}</small>
          </div>
        }
      </div>
    </section>

    <h2>Desafios</h2>
    @for (q of quizzes; track q.id) {
      <button type="button" class="ij-item" (click)="comecar(q)">
        <app-icone nome="alvo"></app-icone>
        <span><strong>{{ q.nome }}</strong><small>{{ notas()[q.id] === undefined ? '3 perguntas' : 'Melhor resultado: ' + notas()[q.id] + ' de 3' }}</small></span>
        <app-icone nome="seta"></app-icone>
      </button>
    }
    <button type="button" class="ij-item" (click)="ir('/curriculo')">
      <app-icone nome="documento"></app-icone>
      <span><strong>Desafio: completar o currículo</strong><small>{{ curriculoCompleto() ? 'Concluído' : 'Nome, contato, objetivo e escolaridade' }}</small></span>
      <app-icone nome="seta"></app-icone>
    </button>
    <button type="button" class="ij-item" (click)="ir('/vocacional')">
      <app-icone nome="bussola"></app-icone>
      <span><strong>Orientação profissional</strong><small>{{ testes() ? 'Concluído' : 'Faça um teste vocacional' }}</small></span>
      <app-icone nome="seta"></app-icone>
    </button>

    <h2>Certificados de participação</h2>
    @for (a of atividades(); track a) {
      <button type="button" class="ij-item" (click)="certificado(a)">
        <app-icone nome="certificado"></app-icone>
        <span><strong>{{ a }}</strong><small>Baixar certificado simbólico em PDF</small></span>
        <app-icone nome="baixar"></app-icone>
      </button>
    } @empty {
      <p>Complete um desafio para liberar seu primeiro certificado.</p>
    }

    <h2>Resumos exclusivos</h2>
    @for (r of resumos; track r.titulo) {
      <details class="ij-card resumo">
        <summary>{{ r.titulo }}</summary>
        <p>{{ ganhos() >= r.minimo ? r.texto : 'Libera com ' + r.minimo + ' selo(s).' }}</p>
      </details>
    }

    @if (quiz(); as q) {
      <div class="ij-fundo" (click)="quiz.set(null)"></div>
      <div class="ij-modal janela" role="dialog" aria-modal="true" [attr.aria-label]="q.nome">
        @if (q.questoes[indice()]; as atual) {
          <small>Pergunta {{ indice() + 1 }} de {{ q.questoes.length }}</small>
          <h3>{{ atual.p }}</h3>
          @for (o of atual.o; track o) {
            <button type="button" class="opcao" [class.certa]="escolha() >= 0 && $index === atual.c"
              [class.errada]="escolha() === $index && $index !== atual.c" [disabled]="escolha() >= 0" (click)="responder($index)">{{ o }}</button>
          }
          @if (escolha() >= 0) {
            <p role="status"><b>{{ escolha() === atual.c ? 'Muito bem!' : 'Quase!' }}</b> {{ atual.porque }}</p>
            <button type="button" class="ij-botao largo" (click)="avancar()">Continuar</button>
          }
        } @else {
          <h3>Você acertou {{ acertos() }} de {{ q.questoes.length }}</h3>
          <p>Cada tentativa é um passo a mais.</p>
        }
        <button type="button" class="ij-botao leve largo" (click)="quiz.set(null)">Fechar</button>
      </div>
    }
  `,
  styles: [`
    :host { display: block; }
    .frase { margin-top: 0; }
    .barra { height: 10px; margin: 10px 0 16px; overflow: hidden; border-radius: 20px; background: var(--app-realce); }
    .barra i { display: block; height: 100%; background: var(--app-primaria); transition: width 0.4s; }
    .selos { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .selos div { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 12px 8px; text-align: center;
      border: 1px solid var(--app-borda); border-radius: 18px; box-shadow: var(--sombra-suave); }
    .selos span { width: 46px; height: 46px; display: grid; place-items: center; border-radius: 50%; background: var(--app-realce); color: var(--app-texto2); font-size: 23px; }
    .selos .ganho { border-color: var(--app-contorno); }
    .selos .ganho span { background: var(--app-primaria); color: #ffffff; }
    small { color: var(--app-texto2); }
    .resumo { margin-bottom: 10px; }
    summary { cursor: pointer; font-weight: 700; color: var(--app-marca); }
    .opcao { width: 100%; margin-bottom: 8px; padding: 12px 14px; text-align: left; border: 1px solid var(--app-borda); border-radius: 14px;
      background: var(--app-card); color: var(--app-texto); font-family: inherit; cursor: pointer; }
    .opcao.certa { border: 2px solid #059669; }
    .opcao.errada { border: 2px solid #d1495b; }
  `],
  standalone: false,
})
export class ConquistasComponent implements OnDestroy {

  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private router = inject(Router);
  private usuarios = inject(UsuarioService);
  private documentos = inject(CurriculoService);
  private favoritos = inject(FavoritosService);
  ofensiva = inject(OfensivaService);

  readonly quizzes = QUIZZES;
  readonly resumos = RESUMOS;
  readonly notas = signal<Record<string, number>>({});
  readonly testes = signal(0);
  readonly quiz = signal<Quiz | null>(null);
  readonly indice = signal(0);
  readonly escolha = signal(-1);
  readonly acertos = signal(0);
  private paradas: (() => void)[] = [];

  readonly curriculoCompleto = computed(() => {
    const base = this.documentos.base();
    const tem = (k: string) => !!base.pessoais[k]?.trim();
    return tem('nome') && (tem('email') || tem('telefone')) && tem('objetivo') && base.escolaridade.length > 0;
  });
  private readonly cursoConcluido = computed(() => this.documentos.certificados().length > 0
    || this.favoritos.lista().some(f => f.item.tipo === 'curso' && f.status === 'concluido'));

  readonly selos = computed(() => [
    { nome: 'Primeiro acesso', icone: 'foguete', como: 'Entre no app', ok: true },
    { nome: 'Currículo completo', icone: 'documento', como: 'Complete o currículo', ok: this.curriculoCompleto() },
    { nome: 'Curso concluído', icone: 'curso', como: 'Conclua um curso', ok: this.cursoConcluido() },
    { nome: 'Explorador de carreiras', icone: 'bussola', como: 'Faça um teste ou salve 3 itens', ok: this.testes() > 0 || this.favoritos.lista().length >= 3 }
  ]);
  readonly ganhos = computed(() => this.selos().filter(s => s.ok).length);

  // Atividades que dão certificado
  readonly atividades = computed(() => [
    ...QUIZZES.filter(q => this.notas()[q.id] !== undefined).map(q => q.nome),
    ...(this.curriculoCompleto() ? ['Desafio do currículo completo'] : []),
    ...(this.testes() ? ['Orientação profissional'] : [])
  ]);

  constructor() {
    const uid = this.auth.currentUser?.uid;
    if (uid) {
      const falha = (erro: unknown) => console.error('Erro ao ler conquistas:', erro);
      this.paradas = [
        onSnapshot(doc(this.firestore, `usuarios/${uid}`), r => this.notas.set(r.data()?.['quizzes'] ?? {}), falha),
        onSnapshot(collection(this.firestore, `usuarios/${uid}/testes`), r => this.testes.set(r.size), falha)
      ];
    }
  }

  ngOnDestroy(): void {
    this.paradas.forEach(parar => parar());
  }

  ir(rota: string): void {
    this.router.navigate([rota]);
  }

  comecar(quiz: Quiz): void {
    this.indice.set(0);
    this.escolha.set(-1);
    this.acertos.set(0);
    this.quiz.set(quiz);
  }

  responder(opcao: number): void {
    this.escolha.set(opcao);
    if (opcao === this.quiz()!.questoes[this.indice()].c) {
      this.acertos.update(n => n + 1);
    }
  }

  avancar(): void {
    const quiz = this.quiz()!;
    this.escolha.set(-1);
    this.indice.update(i => i + 1);

    const uid = this.auth.currentUser?.uid;
    if (uid && this.indice() === quiz.questoes.length) {
      const melhor = Math.max(this.acertos(), this.notas()[quiz.id] ?? 0);
      this.ofensiva.marcar();
      setDoc(doc(this.firestore, `usuarios/${uid}`), { quizzes: { [quiz.id]: melhor } }, { merge: true })
        .catch(erro => console.error('Erro ao salvar o quiz:', erro));
    }
  }

  certificado(atividade: string): void {
    const pagina: Elemento[] = [
      { t: 'ret', x: 0, y: 0, w: LARGURA, h: 18, cor: '#040094' },
      { t: 'ret', x: 0, y: ALTURA - 18, w: LARGURA, h: 18, cor: '#040094' }
    ];
    const linha = (texto: string, y: number, tam: number, negrito = false, cor = '#161361') => {
      const largura = medir(texto, tam, negrito);
      pagina.push({ t: 'texto', x: Math.max(20, (LARGURA - largura) / 2), y, texto, tam, negrito, cor, largura });
    };
    linha('IMPULSO JOVEM', 140, 16, true, '#6964fa');
    linha('Certificado de participação', 210, 28, true, '#040094');
    linha('Certificamos que', 300, 13);
    linha(this.usuarios.dadosBasicos().nome || 'Participante', 345, 22, true);
    linha('participou da atividade', 390, 13);
    linha(atividade, 430, 17, true);
    linha(`Emitido em ${new Date().toLocaleDateString('pt-BR')}`, 540, 12);
    linha('Reconhecimento simbólico, sem valor financeiro ou acadêmico.', 760, 10, false, '#55547f');

    const url = URL.createObjectURL(new Blob([gerarPdf([pagina])], { type: 'application/pdf' }));
    baixarArquivo(url, `Certificado - ${atividade}.pdf`);
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
}
