import { Component, ViewChild, inject, signal } from '@angular/core';
import { Auth, authState } from '@angular/fire/auth';
import { Firestore, collection, doc, onSnapshot, setDoc } from '@angular/fire/firestore';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular/lazy';

import { AtividadeService } from '../../services/atividade.service';
import { AREAS, CURSOS } from '../../services/cursos';
import { ItemCatalogo } from '../../services/item';
import { PremiumService } from '../../services/premium.service';
import { ESCALA, Perfil, Pergunta, TESTES, Teste, calcular, perguntasDe } from '../../services/testes';
import { VagasService } from '../../services/vagas.service';

interface Nota {
  perfil: string;
  valor: number;
}

function semAcento(valor: string): string {
  return valor.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

@Component({
  selector: 'app-vocacional',
  templateUrl: './vocacional.page.html',
  styleUrls: ['./vocacional.page.scss'],
  standalone: false,
})
export class VocacionalPage {

  private auth = inject(Auth);
  private firestore = inject(Firestore);
  private atividades = inject(AtividadeService);
  private router = inject(Router);

  premium = inject(PremiumService);
  vagas = inject(VagasService);

  @ViewChild(IonContent) private conteudo?: IonContent;

  readonly escala = ESCALA;
  readonly areas = AREAS;
  readonly gratis = TESTES.filter(t => !t.premium);
  readonly pagos = TESTES.filter(t => t.premium);
  readonly cores = ['#4937ef', '#0f766e', '#b45309', '#9d174d', '#1d4ed8', '#6d28d9'];

  readonly teste = signal<Teste | null>(null);
  readonly perguntas = signal<Pergunta[]>([]);
  readonly respostas = signal<number[]>([]);
  readonly atual = signal(0);
  readonly resultado = signal<Nota[]>([]);
  readonly aberto = signal<ItemCatalogo | null>(null);
  readonly aviso = signal('');
  // Último resultado de cada teste
  readonly salvos = signal<Record<string, Nota[]>>({});

  constructor() {
    let parar: (() => void) | undefined;
    authState(this.auth).subscribe(usuario => {
      parar?.();
      parar = undefined;
      this.salvos.set({});
      this.sair();

      if (usuario) {
        parar = onSnapshot(collection(this.firestore, `usuarios/${usuario.uid}/testes`),
          r => this.salvos.set(Object.fromEntries(r.docs.map(d => [d.id, d.data()['resultado'] as Nota[]]))),
          erro => console.error('Erro ao ler os testes:', erro));
      }
    });
  }

  ionViewWillLeave(): void {
    this.aberto.set(null);
  }

  principal(teste: Teste): string {
    const nota = this.salvos()[teste.id]?.[0];
    return nota ? teste.perfis[nota.perfil]?.nome ?? '' : '';
  }

  total(teste: Teste): number {
    return perguntasDe(teste).length;
  }

  comecar(teste: Teste): void {
    if (teste.premium && !this.premium.ativo()) {
      this.router.navigate(['/premium']);
      return;
    }
    this.teste.set(teste);
    this.perguntas.set(perguntasDe(teste));
    this.respostas.set([]);
    this.resultado.set([]);
    this.atual.set(0);
    this.aviso.set('');
    this.topo();
  }

  rever(teste: Teste): void {
    this.teste.set(teste);
    this.resultado.set(this.salvos()[teste.id]);
    this.aviso.set('');
    this.vagas.carregarSePreciso();
    this.topo();
  }

  responder(nota: number): void {
    const respostas = [...this.respostas()];
    respostas[this.atual()] = nota;
    this.respostas.set(respostas);
  }

  avancar(): void {
    if (!this.respostas()[this.atual()]) {
      return;
    }
    if (this.atual() < this.perguntas().length - 1) {
      this.atual.update(i => i + 1);
    } else {
      this.finalizar();
    }
  }

  anterior(): void {
    this.atual.update(i => Math.max(0, i - 1));
  }

  desistir(): void {
    if (!this.respostas().length || confirm('Sair do teste? As respostas serão perdidas.')) {
      this.sair();
    }
  }

  sair(): void {
    this.teste.set(null);
    this.resultado.set([]);
    this.respostas.set([]);
    this.aberto.set(null);
    this.topo();
  }

  perfil(nota: Nota): Perfil {
    return this.teste()!.perfis[nota.perfil];
  }

  cursosPara(perfil: Perfil): ItemCatalogo[] {
    const daArea = CURSOS.filter(c => c.area === perfil.area);
    const carreira = CURSOS.filter(c => c.area === 'carreira' && c.area !== perfil.area);
    return [...daArea, ...carreira].slice(0, 3);
  }

  vagasPara(perfil: Perfil): ItemCatalogo[] {
    const termo = semAcento(perfil.vaga);
    return this.vagas.vagas()
      .filter(v => semAcento(`${v.titulo} ${v.descricao}`).includes(termo))
      .slice(0, 3);
  }

  buscarVagas(perfil: Perfil): void {
    this.router.navigate(['/vagas'], { queryParams: { busca: perfil.vaga } });
  }

  private finalizar(): void {
    const teste = this.teste()!;
    const resultado = calcular(this.perguntas(), this.respostas());
    this.resultado.set(resultado);
    this.vagas.carregarSePreciso();
    this.topo();

    const uid = this.auth.currentUser?.uid;
    if (uid) {
      setDoc(doc(this.firestore, `usuarios/${uid}/testes/${teste.id}`), { resultado, feitoEm: Date.now() })
        .catch(erro => {
          console.error('Erro ao salvar o resultado:', erro);
          this.aviso.set('O resultado não pôde ser salvo. Confira a conexão e as regras do banco.');
        });
    }
    this.atividades.registrar({
      titulo: 'Teste vocacional concluído',
      texto: `${teste.titulo}: ${teste.perfis[resultado[0].perfil].nome}.`,
      icone: 'alvo',
      rota: '/vocacional'
    });
  }

  private topo(): void {
    this.conteudo?.scrollToTop(0);
  }
}
