import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { Vaga } from './catalogo';

// Vagas abertas vindas da API pública da Remotive (https://remotive.com/api/remote-jobs).
// Regras da Remotive que este serviço respeita:
//  - consultar poucas vezes por dia (aqui: no máximo a cada 6 horas por aparelho);
//  - sempre creditar a Remotive e linkar para a vaga original;
//  - guardar só um resumo (título, empresa, link), nunca republicar a vaga inteira.
const URL_API = 'https://remotive.com/api/remote-jobs';
const URL_SITE = 'https://remotive.com/';
const CHAVE_CACHE = 'impulso-vagas-remotive-v1';
const VALIDADE_CACHE = 6 * 60 * 60 * 1000;
const INTERVALO_MINIMO_ATUALIZAR = 15 * 60 * 1000;
const LIMITE_VAGAS = 150;
const LIMITE_DESCRICAO = 1500;

interface VagaRemotive {
  id: number;
  url: string;
  title: string;
  company_name: string;
  company_logo?: string;
  category?: string;
  job_type?: string;
  publication_date?: string;
  candidate_required_location?: string;
  salary?: string;
  description?: string;
}

interface RespostaRemotive {
  jobs?: VagaRemotive[];
}

interface Cache {
  salvoEm: number;
  vagas: Vaga[];
}

export interface ResultadoVagasExternas {
  vagas: Vaga[];
  atualizadoEm: number;
  // "cache-antigo": a rede falhou e usamos a última cópia salva
  origem: 'rede' | 'cache' | 'cache-antigo';
}

const CATEGORIAS: [RegExp, string][] = [
  [/software|dev/i, 'Desenvolvimento'],
  [/customer|support/i, 'Atendimento'],
  [/design/i, 'Design'],
  [/marketing/i, 'Marketing'],
  [/sales|business/i, 'Vendas e negócios'],
  [/product/i, 'Produto'],
  [/data/i, 'Dados'],
  [/finance|legal/i, 'Finanças e jurídico'],
  [/human|hr/i, 'Recursos humanos'],
  [/qa/i, 'Qualidade (QA)'],
  [/writing/i, 'Redação'],
  [/teach|educat/i, 'Educação']
];

const CONTRATOS: Record<string, string> = {
  full_time: 'Tempo integral',
  part_time: 'Meio período',
  contract: 'Contrato',
  freelance: 'Freelance',
  internship: 'Estágio'
};

const REGEX_INICIANTE = /\b(junior|júnior|jr\.?|intern|internship|trainee|entry[- ]level|graduate|apprentice|estagi[aá]rio|est[aá]gio)\b/i;
const REGEX_BRASIL = /(brazil|brasil|latam|latin|americas|worldwide|anywhere|global|world|south america)/i;

@Injectable({
  providedIn: 'root'
})
export class VagasExternasService {

  private http = inject(HttpClient);

  async carregar(forcar = false): Promise<ResultadoVagasExternas> {
    const cache = this.lerCache();
    const idade = cache ? Date.now() - cache.salvoEm : Infinity;

    // Respeita o limite de consultas da API
    const limite = forcar ? INTERVALO_MINIMO_ATUALIZAR : VALIDADE_CACHE;
    if (cache && idade < limite) {
      return { vagas: cache.vagas, atualizadoEm: cache.salvoEm, origem: 'cache' };
    }

    try {
      const resposta = await firstValueFrom(
        this.http.get<RespostaRemotive>(URL_API, { params: { limit: LIMITE_VAGAS } })
      );

      const vagas = (resposta.jobs ?? []).map(vaga => this.converter(vaga));
      const salvoEm = Date.now();
      this.gravarCache({ salvoEm, vagas });

      return { vagas, atualizadoEm: salvoEm, origem: 'rede' };
    } catch (erro) {
      console.error('Erro ao buscar vagas externas:', erro);

      if (cache) {
        return { vagas: cache.vagas, atualizadoEm: cache.salvoEm, origem: 'cache-antigo' };
      }

      throw erro;
    }
  }

  private converter(vaga: VagaRemotive): Vaga {
    const titulo = vaga.title?.trim() || 'Vaga sem título';
    const local = vaga.candidate_required_location?.trim() || 'Qualquer lugar';
    const contrato = CONTRATOS[vaga.job_type ?? ''] ?? '';
    const iniciante = vaga.job_type === 'internship' || REGEX_INICIANTE.test(titulo);

    const etiquetas: string[] = [];
    if (contrato) {
      etiquetas.push(contrato);
    }
    if (iniciante) {
      etiquetas.push('Para iniciantes');
    }

    return {
      id: `remotive-${vaga.id}`,
      titulo,
      empresa: vaga.company_name?.trim() || 'Empresa não informada',
      logo: vaga.company_logo || undefined,
      categoria: this.traduzirCategoria(vaga.category),
      etiquetas,
      modalidade: 'Remoto',
      local,
      contrato: contrato || undefined,
      salario: vaga.salary?.trim() || undefined,
      descricao: this.textoSimples(vaga.description ?? ''),
      destaques: [],
      link: vaga.url,
      origem: 'externa',
      fonte: 'Remotive',
      fonteLink: URL_SITE,
      publicadaEm: this.normalizarData(vaga.publication_date),
      nivel: iniciante ? 'iniciante' : 'geral',
      abertaBrasil: !vaga.candidate_required_location?.trim() || REGEX_BRASIL.test(local)
    };
  }

  private traduzirCategoria(categoria?: string): string {
    if (!categoria) {
      return 'Outras áreas';
    }

    const par = CATEGORIAS.find(([regex]) => regex.test(categoria));
    return par ? par[1] : 'Outras áreas';
  }

  // Tira as tags da descrição (sem executar nada) e limita o tamanho
  private textoSimples(html: string): string {
    if (!html) {
      return '';
    }

    const comQuebras = html.replace(/<\/(p|div|li|h[1-6])>|<br\s*\/?>/gi, '\n');
    const documento = new DOMParser().parseFromString(comQuebras, 'text/html');

    const texto = (documento.body.textContent ?? '')
      .replace(/[ \t ]+/g, ' ')
      .replace(/\s*\n\s*/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    return texto.length > LIMITE_DESCRICAO ? `${texto.slice(0, LIMITE_DESCRICAO).trimEnd()}…` : texto;
  }

  private normalizarData(data?: string): string | undefined {
    if (!data) {
      return undefined;
    }

    // A Remotive manda a data sem fuso; tratamos como UTC
    const comFuso = /(?:Z|[+-]\d\d:?\d\d)$/.test(data) ? data : `${data}Z`;
    const valor = new Date(comFuso);

    return isNaN(valor.getTime()) ? undefined : valor.toISOString();
  }

  private lerCache(): Cache | null {
    try {
      const bruto = localStorage.getItem(CHAVE_CACHE);
      if (!bruto) {
        return null;
      }

      const cache = JSON.parse(bruto) as Cache;
      return Array.isArray(cache.vagas) && typeof cache.salvoEm === 'number' ? cache : null;
    } catch {
      return null;
    }
  }

  private gravarCache(cache: Cache): void {
    try {
      localStorage.setItem(CHAVE_CACHE, JSON.stringify(cache));
    } catch {
      // armazenamento cheio ou indisponível: segue sem cache
    }
  }
}
