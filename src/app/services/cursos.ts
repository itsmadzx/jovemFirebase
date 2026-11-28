import { ItemCatalogo } from './item';

export const AREAS: Record<string, string> = {
  tecnologia: 'Tecnologia',
  analise: 'Análise e negócios',
  pessoas: 'Pessoas e comunicação',
  criatividade: 'Criatividade',
  carreira: 'Carreira'
};

// horas = 0 indica um catálogo com vários cursos
function curso(
  id: string, titulo: string, organizacao: string, area: string,
  horas: number, descricao: string, link: string
): ItemCatalogo {
  return {
    id: `curso-${id}`,
    tipo: 'curso',
    titulo,
    organizacao,
    area,
    horas,
    descricao,
    link,
    etiquetas: [AREAS[area], horas ? `${horas}h` : 'Catálogo']
  };
}

// Informações podem mudar: a página oficial é sempre a referência
export const CURSOS: ItemCatalogo[] = [
  curso('excel', 'Excel na Prática', 'Fundação Bradesco', 'analise', 16,
    'Ferramentas do Excel para montar planilhas, analisar dados e automatizar tarefas.',
    'https://www.ev.org.br/cursos/excel-na-pratica'),
  curso('azure', 'Fundamentos de IA no Azure', 'Fundação Bradesco', 'tecnologia', 16,
    'Introdução aos conceitos de inteligência artificial e aos serviços de IA do Microsoft Azure.',
    'https://www.ev.org.br/cursos/AI900Azure'),
  curso('fluencia', 'FluêncIA em Inteligência Artificial', 'Fundação Bradesco', 'tecnologia', 4,
    'Fundamentos de IA generativa, em parceria com a Microsoft, incluindo o Copilot.',
    'https://www.ev.org.br/cursos'),
  curso('ia-estudantes', 'Inteligência Artificial para Estudantes', 'Fundação Bradesco', 'tecnologia', 4,
    'Uso de IA para estudo, organização e produtividade.',
    'https://www.ev.org.br/cursos'),
  curso('comunicacao', 'Comunicação Empresarial', 'Fundação Bradesco', 'pessoas', 12,
    'Comunicação escrita e oral no ambiente de trabalho.',
    'https://www.ev.org.br/cursos'),
  curso('atendimento', 'Atendimento ao Público', 'Fundação Bradesco', 'pessoas', 10,
    'Técnicas de atendimento presencial, por telefone e on-line.',
    'https://www.ev.org.br/cursos'),
  curso('emprego', 'Como Conseguir um Novo Emprego', 'Fundação Bradesco', 'carreira', 4,
    'Currículo, busca de vagas, entrevistas e perfil no LinkedIn.',
    'https://www.ev.org.br/cursos'),
  curso('ia-emprego', 'IA para seu novo emprego: do currículo à entrevista', 'Fundação Bradesco', 'carreira', 2,
    'Uso de IA no currículo, nas palavras-chave das vagas, no LinkedIn e em entrevistas.',
    'https://www.ev.org.br/cursos'),
  curso('ia-negocios', 'IA para Pequenas e Médias Empresas', 'Fundação Bradesco', 'analise', 4,
    'Automação de tarefas e organização de processos em pequenos negócios.',
    'https://www.ev.org.br/cursos'),
  curso('ia-comunicacao', 'Comunicação e Mobilização com IA', 'Fundação Bradesco', 'criatividade', 2,
    'Uso de IA na comunicação de organizações do terceiro setor.',
    'https://www.ev.org.br/cursos'),
  curso('senai', 'Cursos livres gratuitos do SENAI-SP', 'SENAI', 'tecnologia', 0,
    'Cursos gratuitos e profissionalizantes para se preparar para o mercado de trabalho.',
    'https://www.sp.senai.br/noticia/conheca-os-cursos-livres-gratuitos-do-senai-sp'),
  curso('sebrae', 'Cursos on-line do Sebrae', 'Sebrae', 'criatividade', 0,
    'Cursos sobre empreendedorismo, carreira, marketing e finanças.',
    'https://loja.sebrae.com.br/cursos/cursos-online'),
  curso('senac', 'Cursos por área no Senac EAD', 'Senac', 'pessoas', 0,
    'Cursos livres, técnicos e outras formações em várias áreas. Confira se o curso escolhido é gratuito.',
    'https://www.ead.senac.br/cursos-por-area/'),
];
