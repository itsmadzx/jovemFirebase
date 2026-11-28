// Questionários próprios do Impulso Jovem, inspirados nas teorias citadas.
// Servem para orientação: não são os instrumentos oficiais nem um laudo.

export interface Perfil {
  nome: string;
  descricao: string;
  area: string;        // área dos cursos do app
  vaga: string;        // termo usado na busca de vagas
  profissoes: string;
}

export interface Teste {
  id: string;
  titulo: string;
  autor: string;
  descricao: string;
  premium: boolean;
  perfis: Record<string, Perfil>;
  perguntas: Record<string, string[]>;
}

export interface Pergunta {
  perfil: string;
  texto: string;
}

export const ESCALA = ['Nada a ver comigo', 'Pouco', 'Mais ou menos', 'Bastante', 'Tudo a ver comigo'];

function perfil(nome: string, descricao: string, area: string, vaga: string, profissoes: string): Perfil {
  return { nome, descricao, area, vaga, profissoes };
}

// Intercala os perfis para as perguntas parecidas não ficarem juntas
export function perguntasDe(teste: Teste): Pergunta[] {
  const grupos = Object.entries(teste.perguntas);
  const maior = Math.max(...grupos.map(([, lista]) => lista.length));
  return Array.from({ length: maior }, (_, i) =>
    grupos.filter(([, lista]) => lista[i]).map(([perfil, lista]) => ({ perfil, texto: lista[i] }))
  ).flat();
}

// Percentual de cada perfil, do maior para o menor (respostas de 1 a 5)
export function calcular(perguntas: Pergunta[], respostas: number[]): { perfil: string; valor: number }[] {
  const somas = new Map<string, number[]>();
  perguntas.forEach((p, i) => somas.set(p.perfil, [...(somas.get(p.perfil) ?? []), respostas[i] ?? 1]));
  return [...somas].map(([perfil, notas]) => ({
    perfil,
    valor: Math.round((notas.reduce((a, b) => a + b, 0) / notas.length - 1) * 25)
  })).sort((a, b) => b.valor - a.valor);
}

const HOLLAND: Record<string, Perfil> = {
  R: perfil("Prático (Realista)", "Gosta de fazer, montar e consertar coisas concretas.", "tecnologia", "manutenção", "Técnico em manutenção, eletrotécnica, logística, edificações"),
  I: perfil("Investigativo", "Gosta de pesquisar, entender causas e resolver problemas.", "analise", "dados", "Análise de dados, laboratório, pesquisa, desenvolvimento de sistemas"),
  A: perfil("Artístico", "Gosta de criar e se expressar com liberdade.", "criatividade", "design", "Design, audiovisual, redação, marketing de conteúdo"),
  S: perfil("Social", "Gosta de ensinar, cuidar e apoiar pessoas.", "pessoas", "atendimento", "Atendimento, recursos humanos, educação, saúde"),
  E: perfil("Empreendedor", "Gosta de liderar, convencer e fazer acontecer.", "carreira", "vendas", "Vendas, gestão comercial, empreendedorismo"),
  C: perfil("Organizador (Convencional)", "Gosta de ordem, regras claras e precisão.", "analise", "administrativo", "Assistente administrativo, financeiro, contabilidade"),
};
const GARDNER: Record<string, Perfil> = {
  ling: perfil("Linguística", "Facilidade com palavras, leitura e escrita.", "pessoas", "comunicação", "Comunicação, redação, secretariado, ensino"),
  logi: perfil("Lógico-matemática", "Facilidade com raciocínio, números e padrões.", "analise", "dados", "Tecnologia, finanças, análise de dados"),
  espa: perfil("Espacial", "Facilidade para visualizar formas e imagens.", "criatividade", "design", "Design, arquitetura, fotografia, modelagem"),
  corp: perfil("Corporal-cinestésica", "Aprende e se expressa usando o corpo e as mãos.", "carreira", "operacional", "Esporte, estética, ofícios técnicos, saúde"),
  musi: perfil("Musical", "Sensibilidade a sons, ritmos e melodias.", "criatividade", "audiovisual", "Música, produção de áudio, eventos"),
  inte: perfil("Interpessoal", "Entende e se relaciona bem com outras pessoas.", "pessoas", "atendimento", "Vendas, recursos humanos, atendimento, liderança"),
  intr: perfil("Intrapessoal", "Conhece bem as próprias emoções e metas.", "carreira", "assistente", "Planejamento, psicologia, empreendedorismo"),
  natu: perfil("Naturalista", "Percebe e valoriza a natureza e os seres vivos.", "analise", "meio ambiente", "Meio ambiente, agronegócio, veterinária, laboratório"),
};
const SCHEIN: Record<string, Perfil> = {
  tec: perfil("Competência técnica", "Quer ser referência no que sabe fazer.", "tecnologia", "técnico", "Especialista técnico, suporte, desenvolvimento"),
  ger: perfil("Gestão", "Quer coordenar pessoas e resultados.", "carreira", "assistente administrativo", "Gestão, supervisão, administração"),
  aut: perfil("Autonomia", "Quer liberdade para organizar o próprio trabalho.", "criatividade", "freelance", "Trabalho por projetos, criação, consultoria"),
  seg: perfil("Segurança e estabilidade", "Quer previsibilidade e continuidade.", "analise", "administrativo", "Área administrativa, bancária, setor público"),
  emp: perfil("Criatividade empreendedora", "Quer criar algo próprio.", "carreira", "vendas", "Empreendedorismo, inovação, comercial"),
  ser: perfil("Serviço e causa", "Quer que o trabalho ajude a sociedade.", "pessoas", "social", "Educação, saúde, projetos sociais"),
  des: perfil("Desafio", "Quer superar problemas difíceis.", "analise", "tecnologia", "Engenharia, segurança da informação, vendas complexas"),
  vid: perfil("Estilo de vida", "Quer equilibrar trabalho e vida pessoal.", "carreira", "home office", "Funções com horários flexíveis ou remotas"),
};
const PERSONALIDADE: Record<string, Perfil> = {
  abe: perfil("Abertura a experiências", "Curiosidade e gosto por ideias novas.", "criatividade", "marketing", "Criação, inovação, pesquisa, marketing"),
  con: perfil("Conscienciosidade", "Disciplina, organização e responsabilidade.", "analise", "administrativo", "Administração, finanças, qualidade, logística"),
  ext: perfil("Extroversão", "Energia para interagir e se expor.", "pessoas", "vendas", "Vendas, eventos, atendimento, comunicação"),
  ama: perfil("Amabilidade", "Cooperação, empatia e cuidado.", "pessoas", "atendimento", "Saúde, educação, recursos humanos"),
  est: perfil("Estabilidade emocional", "Calma e equilíbrio sob pressão.", "carreira", "operações", "Operações, suporte, segurança, coordenação"),
};

export const TESTES: Teste[] = [
  { id: 'holland', titulo: "Interesses profissionais", autor: "John Holland (modelo RIASEC)", premium: false,
    descricao: "Descubra que tipo de atividade mais combina com você.",
    perfis: HOLLAND, perguntas: {
    R: ["Montar, instalar ou consertar equipamentos", "Trabalhar com ferramentas ou máquinas", "Fazer atividades práticas em vez de ficar só na teoria"],
    I: ["Descobrir por que algo acontece", "Resolver desafios de lógica", "Pesquisar um assunto a fundo antes de opinar"],
    A: ["Criar desenhos, vídeos, textos ou músicas", "Inventar um jeito diferente de apresentar um trabalho", "Ter liberdade para decidir o visual de um projeto"],
    S: ["Explicar um conteúdo para um colega", "Ouvir e apoiar quem está com um problema", "Participar de ações voluntárias"],
    E: ["Liderar um grupo em um projeto", "Convencer pessoas sobre uma ideia", "Planejar como vender um produto"],
    C: ["Organizar arquivos, planilhas ou agendas", "Seguir um passo a passo com atenção", "Conferir dados para encontrar erros"],
  } },
  { id: 'gardner', titulo: "Inteligências múltiplas", autor: "Howard Gardner", premium: false,
    descricao: "Veja em quais formas de inteligência você se destaca.",
    perfis: GARDNER, perguntas: {
    ling: ["Gosto de ler e consigo explicar bem o que li", "Escolho as palavras com facilidade ao escrever"],
    logi: ["Gosto de contas, enigmas ou programação", "Procuro padrões e explicações lógicas"],
    espa: ["Imagino objetos e ambientes antes de vê-los prontos", "Aprendo melhor com mapas, esquemas e imagens"],
    corp: ["Aprendo mais quando coloco a mão na massa", "Tenho boa coordenação em esportes, dança ou trabalhos manuais"],
    musi: ["Percebo ritmos e quando algo está desafinado", "Música me ajuda a memorizar ou me concentrar"],
    inte: ["Percebo como as pessoas estão se sentindo", "Trabalho bem em grupo e ajudo a resolver conflitos"],
    intr: ["Sei reconhecer meus pontos fortes e fracos", "Costumo refletir antes de tomar decisões"],
    natu: ["Gosto de observar plantas, animais e fenômenos naturais", "Preocupo-me em cuidar do meio ambiente"],
  } },
  { id: 'schein', titulo: "Âncoras de carreira", autor: "Edgar Schein", premium: false,
    descricao: "Entenda o que você não abre mão em um trabalho.",
    perfis: SCHEIN, perguntas: {
    tec: ["Quero ser muito bom em uma especialidade", "Prefiro aprofundar um conhecimento a coordenar pessoas"],
    ger: ["Quero um dia coordenar uma equipe", "Gosto de responder pelo resultado de um grupo"],
    aut: ["Quero decidir como e quando fazer minhas tarefas", "Regras muito rígidas me desanimam"],
    seg: ["Um emprego estável é prioridade para mim", "Prefiro saber o que esperar dos próximos anos"],
    emp: ["Penso em abrir meu próprio negócio", "Gosto de criar produtos ou projetos do zero"],
    ser: ["Quero que meu trabalho melhore a vida de alguém", "Escolheria uma empresa com valores parecidos com os meus"],
    des: ["Gosto de problemas que parecem impossíveis", "Fico entediado quando tudo é fácil"],
    vid: ["Quero tempo para família, estudo e lazer", "Recusaria um cargo que tomasse toda a minha vida"],
  } },
  { id: 'bigfive', titulo: "Traços de personalidade", autor: "Paul Costa e Robert McCrae (Cinco Grandes Fatores)", premium: false,
    descricao: "Conheça traços que influenciam seu jeito de trabalhar.",
    perfis: PERSONALIDADE, perguntas: {
    abe: ["Gosto de experimentar atividades novas", "Tenho muita curiosidade sobre assuntos diferentes", "Costumo propor ideias originais"],
    con: ["Entrego minhas tarefas no prazo", "Mantenho meus materiais organizados", "Termino o que começo"],
    ext: ["Puxo conversa com facilidade", "Gosto de apresentar trabalhos", "Fico animado em ambientes com muita gente"],
    ama: ["Coopero mesmo quando a ideia não é minha", "Costumo me colocar no lugar do outro", "As pessoas me procuram quando precisam de ajuda"],
    est: ["Mantenho a calma em situações de pressão", "Aceito críticas sem desanimar", "Recupero-me rápido quando algo dá errado"],
  } },
  { id: 'holland-completo', titulo: "Mapa de carreira completo", autor: "John Holland (modelo RIASEC)", premium: true,
    descricao: "Análise longa dos seus interesses, com 42 situações.",
    perfis: HOLLAND, perguntas: {
    R: ["Cuidar da manutenção de um computador", "Operar um equipamento que exige precisão", "Montar móveis, circuitos ou maquetes", "Trabalhar ao ar livre em tarefas práticas", "Ler um manual e executar o conserto", "Instalar uma rede ou um sistema elétrico com orientação", "Ver o resultado físico do que fiz"],
    I: ["Fazer experimentos e anotar resultados", "Analisar dados para chegar a uma conclusão", "Aprender como um sistema funciona por dentro", "Verificar se uma notícia é verdadeira", "Estudar ciências por conta própria", "Investigar a causa de um erro até encontrá-la", "Comparar hipóteses diferentes"],
    A: ["Criar a identidade visual de um projeto", "Escrever histórias, roteiros ou poesias", "Editar fotos ou vídeos com meu estilo", "Atuar, dançar ou tocar um instrumento", "Decorar ou redesenhar um ambiente", "Criar campanhas criativas para redes sociais", "Trabalhar sem um modelo pronto"],
    S: ["Orientar alguém que está começando", "Atender pessoas e esclarecer dúvidas", "Cuidar do bem-estar de crianças ou idosos", "Mediar uma discussão entre colegas", "Organizar uma ação para a comunidade", "Dar aulas ou treinamentos", "Perceber quando alguém precisa de apoio"],
    E: ["Apresentar uma proposta para convencer um cliente", "Assumir a frente quando o grupo está parado", "Negociar preços ou condições", "Criar metas e cobrar resultados", "Iniciar um pequeno negócio", "Falar em público para mobilizar pessoas", "Competir para alcançar o melhor resultado"],
    C: ["Controlar entradas e saídas de dinheiro", "Preencher formulários com exatidão", "Criar rotinas e listas de conferência", "Cuidar de um estoque ou cadastro", "Padronizar documentos", "Trabalhar com prazos e regras bem definidos", "Manter registros atualizados"],
  } },
  { id: 'gardner-completo', titulo: "Mapa de talentos completo", autor: "Howard Gardner", premium: true,
    descricao: "Análise longa das suas inteligências, com 40 afirmações.",
    perfis: GARDNER, perguntas: {
    ling: ["Conto histórias de um jeito que prende a atenção", "Aprendo palavras novas com facilidade", "Gosto de debater e argumentar", "Escrevo textos que as pessoas entendem", "Lembro bem do que ouço ou leio"],
    logi: ["Estimo quantidades e valores de cabeça", "Organizo um problema em etapas", "Gosto de jogos de estratégia", "Questiono afirmações sem provas", "Entendo gráficos e tabelas com facilidade"],
    espa: ["Localizo-me bem em lugares novos", "Percebo detalhes de cores e proporções", "Desenho ou esboço para explicar ideias", "Consigo imaginar um objeto girando", "Gosto de quebra-cabeças visuais"],
    corp: ["Aprendo movimentos observando alguém", "Sinto necessidade de me mexer para pensar", "Faço trabalhos manuais delicados com cuidado", "Uso gestos para me comunicar", "Tenho bons reflexos"],
    musi: ["Reconheço uma música pelos primeiros sons", "Crio melodias ou batidas", "Percebo o tom de voz das pessoas", "Gosto de entender como uma música é construída", "Marco ritmos sem perceber"],
    inte: ["Faço novos contatos com naturalidade", "Consigo motivar quem está desanimado", "Adapto minha fala conforme a pessoa", "Gosto de ensinar em grupo", "Colegas pedem minha opinião em conflitos"],
    intr: ["Defino metas pessoais e acompanho meu avanço", "Entendo o que me motiva", "Controlo minhas reações quando fico irritado", "Valorizo momentos sozinho para pensar", "Aprendo com meus próprios erros"],
    natu: ["Classifico plantas, animais ou materiais com facilidade", "Noto mudanças no clima e no ambiente", "Gosto de cuidar de plantas ou animais", "Interesso-me por reciclagem e sustentabilidade", "Prefiro atividades em contato com a natureza"],
  } },
];
