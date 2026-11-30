export type Ficha = Record<string, string>;
export type Lista = 'escolaridade' | 'experiencias' | 'cursos';

export interface Campo {
  k: string;
  rotulo: string;
  tipo?: 'text' | 'date' | 'month' | 'email' | 'tel' | 'area' | 'opcoes';
  opcoes?: string[];
  largo?: boolean;
}

export interface Base {
  foto: string;               // JPEG em data URL (3x4)
  pessoais: Ficha;
  escolaridade: Ficha[];
  experiencias: Ficha[];
  cursos: Ficha[];
}

export interface Selecao {
  titulo: string;
  cor: string;
  foto: boolean;
  campos: string[];
  escolaridade: string[];
  experiencias: string[];
  cursos: string[];
}

export const PESSOAIS: { grupo: string; campos: Campo[] }[] = [
  { grupo: 'Identificação', campos: [
    { k: 'nome', rotulo: 'Nome completo', largo: true },
    { k: 'nomeSocial', rotulo: 'Nome social (se usar)' },
    { k: 'nascimento', rotulo: 'Data de nascimento', tipo: 'date' },
    { k: 'nacionalidade', rotulo: 'Nacionalidade' },
    { k: 'naturalidade', rotulo: 'Naturalidade (cidade onde nasceu)' },
    { k: 'estadoCivil', rotulo: 'Estado civil', tipo: 'opcoes', opcoes: ['Solteiro(a)', 'Casado(a)', 'União estável', 'Divorciado(a)', 'Viúvo(a)'] },
    { k: 'genero', rotulo: 'Gênero (opcional)' },
    { k: 'nomeMae', rotulo: 'Nome da mãe', largo: true },
    { k: 'nomePai', rotulo: 'Nome do pai', largo: true }
  ] },
  { grupo: 'Contato', campos: [
    { k: 'telefone', rotulo: 'Celular / WhatsApp', tipo: 'tel' },
    { k: 'telefone2', rotulo: 'Telefone para recado', tipo: 'tel' },
    { k: 'email', rotulo: 'E-mail', tipo: 'email', largo: true },
    { k: 'linkedin', rotulo: 'LinkedIn' },
    { k: 'portfolio', rotulo: 'Portfólio, GitHub ou site' }
  ] },
  { grupo: 'Endereço', campos: [
    { k: 'cep', rotulo: 'CEP (preenche o endereço)' },
    { k: 'logradouro', rotulo: 'Rua ou avenida', largo: true },
    { k: 'numero', rotulo: 'Número' },
    { k: 'complemento', rotulo: 'Complemento' },
    { k: 'bairro', rotulo: 'Bairro' },
    { k: 'cidade', rotulo: 'Cidade' },
    { k: 'uf', rotulo: 'Estado (UF)' }
  ] },
  { grupo: 'Perfil profissional', campos: [
    { k: 'objetivo', rotulo: 'Objetivo profissional', tipo: 'area', largo: true },
    { k: 'resumo', rotulo: 'Resumo sobre você', tipo: 'area', largo: true },
    { k: 'habilidades', rotulo: 'Habilidades (separe por vírgula)', tipo: 'area', largo: true },
    { k: 'idiomas', rotulo: 'Idiomas e níveis', tipo: 'area', largo: true },
    { k: 'disponibilidade', rotulo: 'Disponibilidade de horário' },
    { k: 'cnh', rotulo: 'CNH', tipo: 'opcoes', opcoes: ['Não possuo', 'A', 'B', 'AB', 'C', 'D', 'E'] },
    { k: 'adicionais', rotulo: 'Informações adicionais (voluntariado, projetos...)', tipo: 'area', largo: true }
  ] }
];

export const LISTAS: Record<Lista, { titulo: string; item: string; principal: string; campos: Campo[] }> = {
  escolaridade: { titulo: 'Escolaridade', item: 'formação', principal: 'curso', campos: [
    { k: 'nivel', rotulo: 'Nível', tipo: 'opcoes', opcoes: ['Ensino fundamental', 'Ensino médio', 'Ensino técnico', 'Tecnólogo', 'Graduação', 'Pós-graduação'] },
    { k: 'curso', rotulo: 'Curso ou formação' },
    { k: 'instituicao', rotulo: 'Instituição', largo: true },
    { k: 'situacao', rotulo: 'Situação', tipo: 'opcoes', opcoes: ['Cursando', 'Concluído', 'Trancado', 'Incompleto'] },
    { k: 'periodo', rotulo: 'Turno, semestre ou série' },
    { k: 'inicio', rotulo: 'Início', tipo: 'month' },
    { k: 'fim', rotulo: 'Término ou previsão', tipo: 'month' },
    { k: 'descricao', rotulo: 'Destaques (projetos, prêmios, TCC)', tipo: 'area', largo: true }
  ] },
  experiencias: { titulo: 'Experiências profissionais', item: 'experiência', principal: 'cargo', campos: [
    { k: 'cargo', rotulo: 'Cargo ou função' },
    { k: 'empresa', rotulo: 'Empresa ou organização' },
    { k: 'tipo', rotulo: 'Tipo', tipo: 'opcoes', opcoes: ['Emprego', 'Estágio', 'Jovem aprendiz', 'Voluntariado', 'Freelance', 'Projeto escolar'] },
    { k: 'cidade', rotulo: 'Cidade' },
    { k: 'inicio', rotulo: 'Início', tipo: 'month' },
    { k: 'fim', rotulo: 'Saída (vazio = atual)', tipo: 'month' },
    { k: 'descricao', rotulo: 'Atividades e resultados', tipo: 'area', largo: true }
  ] },
  cursos: { titulo: 'Cursos e certificações', item: 'curso', principal: 'nome', campos: [
    { k: 'nome', rotulo: 'Nome do curso ou certificação', largo: true },
    { k: 'instituicao', rotulo: 'Instituição' },
    { k: 'horas', rotulo: 'Carga horária' },
    { k: 'fim', rotulo: 'Conclusão', tipo: 'month' },
    { k: 'codigo', rotulo: 'Código ou link do certificado' },
    { k: 'descricao', rotulo: 'O que você aprendeu', tipo: 'area', largo: true }
  ] }
};

export const CORES = ['#040094', '#6964fa', '#0f766e', '#5b4b8a', '#9d174d', '#1f2937'];

export function baseVazia(): Base {
  return { foto: '', pessoais: {}, escolaridade: [], experiencias: [], cursos: [] };
}
