import { Location } from '@angular/common';
import { Component, ViewChild, computed, inject, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { IonContent, NavController } from '@ionic/angular/lazy';

import { ALTURA, LARGURA, montarPaginas, paginaEmSvg } from '../../curriculo-pdf/layout';
import { Base, CORES, Campo, Ficha, LISTAS, Lista, PESSOAIS, Selecao } from '../../curriculo-pdf/modelo';
import { CurriculoService, reduzirImagem } from '../../services/curriculo.service';

type Etapa = 'menu' | 'pessoais' | Lista | 'montar';

// Começam desmarcados: raramente precisam aparecer no currículo
const RESERVADOS = ['nomeMae', 'nomePai', 'nascimento', 'estadoCivil', 'genero', 'naturalidade', 'nacionalidade',
  'cep', 'logradouro', 'numero', 'complemento', 'telefone2'];

@Component({
  selector: 'app-curriculo',
  templateUrl: './curriculo.page.html',
  styleUrls: ['./curriculo.page.scss'],
  standalone: false,
})
export class CurriculoPage {

  documentos = inject(CurriculoService);
  private sanitizer = inject(DomSanitizer);
  private router = inject(Router);
  private nav = inject(NavController);
  private location = inject(Location);

  @ViewChild(IonContent) private conteudo?: IonContent;

  readonly etapas: { id: Exclude<Etapa, 'menu'>; nome: string; detalhe: string; icone: string }[] = [
    { id: 'pessoais', nome: 'Dados pessoais', detalhe: 'Nome, contato, endereço...', icone: 'pessoa' },
    { id: 'escolaridade', nome: 'Escolaridade', detalhe: 'Ensino médio, técnico, faculdade...', icone: 'curso' },
    { id: 'experiencias', nome: 'Experiências', detalhe: 'Trabalhos anteriores, estágios...', icone: 'maleta' },
    { id: 'cursos', nome: 'Cursos e Certificações', detalhe: 'Cursos complementares, certificados', icone: 'certificado' },
    { id: 'montar', nome: 'Gerar currículo', detalhe: '', icone: 'documento' }
  ];
  readonly grupos = PESSOAIS;
  readonly listas = LISTAS;
  readonly chaves: Lista[] = ['escolaridade', 'experiencias', 'cursos'];
  readonly cores = CORES;
  readonly proporcao = `${LARGURA} / ${ALTURA}`;

  readonly etapa = signal<Etapa>('menu');
  readonly aberto = signal('');
  readonly avisoCep = signal('');
  readonly avisoFoto = signal('');
  readonly aviso = signal('');
  readonly gerando = signal(false);
  readonly gerado = signal<Selecao | null>(null);

  readonly titulo = signal('');
  readonly ampliada = signal(false);
  readonly cor = signal(CORES[0]);
  private readonly escolhas = signal<Record<string, boolean>>({});

  readonly selecao = computed<Selecao>(() => {
    const base = this.documentos.base();
    const ids = (lista: Lista) => base[lista].map(i => i['id']).filter(id => this.marcado(id));
    return {
      titulo: this.titulo().trim() || 'Meu currículo',
      cor: this.cor(),
      foto: !!base.foto && this.marcado('foto'),
      campos: Object.keys(base.pessoais).filter(k => base.pessoais[k]?.trim() && (k === 'nome' || this.marcado(k))),
      escolaridade: ids('escolaridade'),
      experiencias: ids('experiencias'),
      cursos: ids('cursos')
    };
  });

  readonly paginas = computed(() => this.etapa() !== 'montar' ? [] :
    montarPaginas(this.documentos.base(), this.selecao())
      .map(p => this.sanitizer.bypassSecurityTrustHtml(paginaEmSvg(p))));

  private cepPedido = '';

  ionViewWillEnter(): void {
    this.gerado.set(null);
    this.aviso.set('');
    if (!this.documentos.pronto()) {
      this.documentos.carregar();
    }
  }

  abrirEtapa(etapa: Etapa): void {
    this.etapa.set(etapa);
    this.aberto.set('');
    this.aviso.set('');
    this.gerado.set(null);
    this.conteudo?.scrollToTop(0);
  }

  quantidade(id: Etapa): string {
    if (id === 'menu' || id === 'montar' || id === 'pessoais') {
      return '';
    }
    const total = this.documentos.base()[id].length;
    return total ? ` · ${total} salvo(s)` : '';
  }

  nomeEtapa(): string {
    return this.etapas.find(e => e.id === this.etapa())?.nome ?? 'Currículo';
  }

  // Dentro de uma seção, o voltar leva ao menu do currículo
  voltar(): void {
    if (this.etapa() !== 'menu') {
      this.abrirEtapa('menu');
    } else if (((this.location.getState() as { navigationId?: number } | null)?.navigationId ?? 1) > 1) {
      this.location.back();
    } else {
      this.nav.navigateRoot('/inicio');
    }
  }

  seguinte(): void {
    const i = this.etapas.findIndex(e => e.id === this.etapa());
    this.abrirEtapa(this.etapas[i + 1].id);
  }

  // ---------- Dados pessoais ----------

  mudar(chave: string, valor: string): void {
    this.salvar(base => ({ ...base, pessoais: { ...base.pessoais, [chave]: valor } }));
    if (chave === 'cep') {
      this.buscarCep(valor);
    }
  }

  async escolherFoto(evento: Event): Promise<void> {
    const campo = evento.target as HTMLInputElement;
    const arquivo = campo.files?.[0];
    campo.value = '';
    if (!arquivo) {
      return;
    }
    this.avisoFoto.set('');
    try {
      const foto = await reduzirImagem(arquivo, 400, 3 / 4);
      this.salvar(base => ({ ...base, foto }));
    } catch (erro) {
      console.error('Erro na foto:', erro);
      this.avisoFoto.set('Não foi possível ler essa imagem. Tente uma foto JPG ou PNG.');
    }
  }

  removerFoto(): void {
    this.salvar(base => ({ ...base, foto: '' }));
  }

  // ---------- Listas ----------

  adicionar(lista: Lista): void {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    this.salvar(base => ({ ...base, [lista]: [...base[lista], { id }] }));
    this.aberto.set(id);
  }

  mudarItem(lista: Lista, id: string, chave: string, valor: string): void {
    this.salvar(base => ({
      ...base,
      [lista]: base[lista].map(item => item['id'] === id ? { ...item, [chave]: valor } : item)
    }));
  }

  remover(lista: Lista, item: Ficha): void {
    if (confirm(`Excluir "${this.nomeDe(lista, item)}"?`)) {
      this.salvar(base => ({ ...base, [lista]: base[lista].filter(i => i['id'] !== item['id']) }));
    }
  }

  nomeDe(lista: Lista, item: Ficha): string {
    return item[LISTAS[lista].principal] || `Nova ${LISTAS[lista].item}`.replace('Nova curso', 'Novo curso');
  }

  detalheDe(item: Ficha): string {
    return item['instituicao'] || item['empresa'] || 'Toque para preencher';
  }

  // ---------- Montagem ----------

  marcado(chave: string): boolean {
    return this.escolhas()[chave] ?? !RESERVADOS.includes(chave);
  }

  alternar(chave: string): void {
    const valor = !this.marcado(chave);
    this.escolhas.update(e => ({ ...e, [chave]: valor }));
    this.gerado.set(null);
  }

  preenchidos(campos: Campo[]): Campo[] {
    return campos.filter(c => c.k !== 'nome' && this.documentos.base().pessoais[c.k]?.trim());
  }

  // Valor escrito pela pessoa, com datas no formato brasileiro
  valorDe(campo: Campo): string {
    const valor = this.documentos.base().pessoais[campo.k] ?? '';
    return campo.tipo === 'date' ? valor.split('-').reverse().join('/') : valor;
  }

  async gerar(): Promise<void> {
    if (!this.temNome() || this.gerando()) {
      return;
    }
    this.gerando.set(true);
    this.aviso.set('');
    const selecao = this.selecao();

    try {
      await this.documentos.gerar(selecao);
      this.gerado.set(selecao);
    } catch (erro) {
      console.error('Erro ao gerar currículo:', erro);
      this.aviso.set('Não foi possível salvar o currículo. Confira a conexão e as regras do banco.');
    } finally {
      this.gerando.set(false);
    }
  }

  baixar(): void {
    if (this.temNome()) {
      this.documentos.baixar({ id: '', criadoEm: Date.now(), base: this.documentos.base(), selecao: this.selecao() });
    }
  }

  private temNome(): boolean {
    const tem = !!this.documentos.base().pessoais['nome']?.trim();
    this.aviso.set(tem ? '' : 'Preencha o nome completo em "Dados pessoais" antes de gerar.');
    return tem;
  }

  meuEspaco(): void {
    this.router.navigate(['/perfil']);
  }

  private salvar(mudanca: (base: Base) => Base): void {
    this.gerado.set(null);
    this.documentos.atualizar(mudanca(this.documentos.base()));
  }

  private async buscarCep(valor: string): Promise<void> {
    const cep = valor.replace(/\D/g, '');
    if (cep.length !== 8) {
      this.cepPedido = '';
      this.avisoCep.set('');
      return;
    }
    if (cep === this.cepPedido) {
      return;
    }
    this.cepPedido = cep;
    this.avisoCep.set('Buscando endereço...');

    try {
      const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: AbortSignal.timeout(10000) });
      const dados = await resposta.json();
      if (this.cepPedido !== cep) {
        return;
      }
      if (!resposta.ok || dados.erro) {
        this.avisoCep.set('CEP não encontrado. Preencha o endereço manualmente.');
        return;
      }
      this.salvar(base => ({
        ...base,
        pessoais: {
          ...base.pessoais,
          logradouro: dados.logradouro || base.pessoais['logradouro'] || '',
          bairro: dados.bairro || base.pessoais['bairro'] || '',
          cidade: dados.localidade || '',
          uf: dados.uf || ''
        }
      }));
      this.avisoCep.set('Endereço preenchido. Confira e complete o número.');
    } catch {
      this.cepPedido = '';
      this.avisoCep.set('Não foi possível consultar o CEP. Preencha o endereço manualmente.');
    }
  }
}
