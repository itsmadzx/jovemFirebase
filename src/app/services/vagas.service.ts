import { Injectable, signal } from '@angular/core';
import { Capacitor, CapacitorHttp } from '@capacitor/core';

import { ItemCatalogo } from './item';

export const CATEGORIAS: Record<string, string> = {
  estagio: 'Estágio',
  aprendiz: 'Jovem aprendiz',
  efetivo: 'Efetivo',
  outros: 'Outros'
};

export const MODALIDADES: Record<string, string> = {
  remoto: 'Remoto',
  hibrido: 'Híbrido',
  presencial: 'Presencial'
};

// Endereço usado pelo portal da Gupy. Não é uma API oficial e pode mudar.
const ORIGEM = 'https://portal.gupy.io/api/job-search/jobs';
const TERMOS = ['estagio', 'jovem aprendiz', 'assistente'];
const POR_PAGINA = 20;

type Bruto = Record<string, unknown>;

function texto(valor: unknown): string {
  return typeof valor === 'string' ? valor : '';
}

function semHtml(valor: string): string {
  const documento = new DOMParser().parseFromString(
    valor.replace(/<(br|\/p|\/li|\/div)[^>]*>/gi, '$&\n'), 'text/html'
  );
  return (documento.body.textContent ?? '').replace(/\n\s*\n+/g, '\n').trim();
}

function semAcento(valor: string): string {
  return valor.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// Identificador curto e sempre igual para a mesma vaga
function codigo(valor: string): string {
  let a = 5381;
  let b = 52711;
  for (const letra of valor) {
    a = (a * 33 ^ letra.charCodeAt(0)) >>> 0;
    b = (b * 31 ^ letra.charCodeAt(0)) >>> 0;
  }
  return a.toString(36) + b.toString(36);
}

function converter(vaga: Bruto): ItemCatalogo | null {
  const titulo = texto(vaga['name']);
  const link = texto(vaga['jobUrl']);

  if (!titulo || !link.startsWith('https://')) {
    return null;
  }

  const tipo = `${texto(vaga['type'])} ${semAcento(titulo)}`;
  const categoria = /apprentice|aprendiz/.test(tipo) ? 'aprendiz'
    : /internship|estagi/.test(tipo) ? 'estagio'
    : /effective/.test(tipo) ? 'efetivo' : 'outros';

  const local = texto(vaga['workplaceType']);
  const modalidade = local === 'remote' || vaga['isRemoteWork'] === true ? 'remoto'
    : local === 'hybrid' ? 'hibrido'
    : local ? 'presencial' : '';

  const cidade = texto(vaga['city']);
  const estado = texto(vaga['state']);

  return {
    id: `vaga-gupy-${codigo(String(vaga['id'] ?? link))}`,
    tipo: 'vaga',
    titulo,
    organizacao: texto(vaga['careerPageName']) || 'Empresa não informada',
    descricao: semHtml(texto(vaga['description'])).slice(0, 3000)
      || 'Veja a descrição completa na página da vaga.',
    link,
    categoria,
    modalidade,
    cidade,
    estado,
    publicadaEm: texto(vaga['publishedDate']),
    prazo: texto(vaga['applicationDeadline']),
    etiquetas: [CATEGORIAS[categoria], MODALIDADES[modalidade] ?? ''].filter(Boolean)
  };
}

@Injectable({
  providedIn: 'root'
})
export class VagasService {

  readonly vagas = signal<ItemCatalogo[]>([]);
  readonly carregando = signal(false);
  readonly erro = signal('');
  readonly temMais = signal(true);

  readonly termo = signal('');

  private pagina = 0;
  private pedido = 0;
  private atualizadoEm = 0;

  // Atualiza sozinho se a lista tiver mais de 10 minutos
  carregarSePreciso(): void {
    if (!this.vagas().length || Date.now() - this.atualizadoEm > 600000) {
      this.carregar(true);
    }
  }

  // Procura um cargo ou área direto no portal
  buscarTermo(termo: string): void {
    this.termo.set(termo.trim());
    this.vagas.set([]);
    this.carregar(true);
  }

  async carregar(doInicio = false): Promise<void> {
    if (this.carregando() && !doInicio) {
      return;
    }

    // Uma busca nova descarta a resposta da anterior
    const pedido = ++this.pedido;
    const termos = this.termo() ? [this.termo()] : TERMOS;

    this.carregando.set(true);
    this.erro.set('');
    const pagina = doInicio ? 0 : this.pagina;

    try {
      const respostas = await Promise.allSettled(
        termos.map(termo => this.buscar(termo, pagina * POR_PAGINA))
      );
      if (pedido !== this.pedido) {
        return;
      }
      const certas = respostas.flatMap(r => r.status === 'fulfilled' ? [r.value] : []);

      if (!certas.length) {
        throw (respostas[0] as PromiseRejectedResult).reason;
      }

      const novas = certas.flat()
        .map(converter)
        .filter((vaga): vaga is ItemCatalogo => vaga !== null);

      const juntas = [...(doInicio ? [] : this.vagas()), ...novas];
      this.vagas.set([...new Map(juntas.map(vaga => [vaga.id, vaga])).values()]);
      this.temMais.set(certas.some(lista => lista.length === POR_PAGINA));
      this.pagina = pagina + 1;
      this.atualizadoEm = Date.now();
    } catch (erro) {
      if (pedido !== this.pedido) {
        return;
      }
      console.error('Erro ao buscar vagas:', erro);
      this.erro.set('Não foi possível buscar as vagas automaticamente agora.');
    } finally {
      if (pedido === this.pedido) {
        this.carregando.set(false);
      }
    }
  }

  private async buscar(termo: string, inicio: number): Promise<Bruto[]> {
    const parametros = new URLSearchParams({
      jobName: termo,
      limit: String(POR_PAGINA),
      offset: String(inicio)
    });
    let corpo: unknown;

    if (Capacitor.isNativePlatform()) {
      // No celular a chamada vai direto, sem bloqueio do navegador
      const resposta = await CapacitorHttp.get({
        url: `${ORIGEM}?${parametros}`,
        connectTimeout: 12000,
        readTimeout: 12000
      });
      if (resposta.status !== 200) {
        throw new Error(`status ${resposta.status}`);
      }
      corpo = typeof resposta.data === 'string' ? JSON.parse(resposta.data) : resposta.data;
    } else {
      // No computador usa o proxy do "npm start" (proxy.conf.json)
      const resposta = await fetch(`/api/vagas?${parametros}`, { signal: AbortSignal.timeout(12000) });
      if (!resposta.ok) {
        throw new Error(`status ${resposta.status}`);
      }
      corpo = await resposta.json();
    }

    const dados = (corpo as { data?: unknown } | null)?.data;
    if (!Array.isArray(dados)) {
      throw new Error('resposta em formato inesperado');
    }
    return dados as Bruto[];
  }
}
