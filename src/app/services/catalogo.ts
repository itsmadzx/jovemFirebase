// Catálogo local de cursos e de plataformas de vagas.
// As informações são resumos: sempre confirme valores, prazos e certificados no site oficial.

export interface Curso {
  id: string;
  titulo: string;
  instituicao: string;
  descricao: string;
  destaques: string[];
  paraQuem: string;
  area: string;
  custo: 'Gratuito' | 'Gratuito e pago';
  formato: string;
  duracao: string;
  certificado: string;
  link: string;
  icone: string;
}

export interface Vaga {
  id: string;
  titulo: string;
  empresa: string;
  logo?: string;
  categoria: string;
  etiquetas: string[];
  modalidade: string;
  local: string;
  contrato?: string;
  salario?: string;
  descricao: string;
  destaques: string[];
  link: string;
  origem: 'plataforma' | 'externa';
  fonte: string;
  fonteLink?: string;
  publicadaEm?: string;
  nivel: 'iniciante' | 'geral';
  abertaBrasil: boolean;
}

export const AREAS_CURSOS = ['Tecnologia', 'Negócios', 'Profissionalizante', 'Carreira', 'Escolar'];

export const CURSOS: Curso[] = [
  {
    id: 'fb-ia-azure',
    titulo: 'Fundamentos de IA no Azure',
    instituicao: 'Fundação Bradesco',
    descricao: 'Curso introdutório sobre inteligência artificial e os serviços de IA da plataforma Azure, da Escola Virtual da Fundação Bradesco.',
    destaques: [
      'Conceitos básicos de inteligência artificial',
      'Visão geral dos serviços de IA do Azure',
      'Boa porta de entrada para quem quer trabalhar com tecnologia'
    ],
    paraQuem: 'Quem está começando e tem curiosidade sobre inteligência artificial.',
    area: 'Tecnologia',
    custo: 'Gratuito',
    formato: 'Online',
    duracao: '16h',
    certificado: 'Sim',
    link: 'https://www.ev.org.br/cursos/AI900Azure',
    icone: 'sparkles-outline'
  },
  {
    id: 'fb-catalogo',
    titulo: 'Escola Virtual da Fundação Bradesco',
    instituicao: 'Fundação Bradesco',
    descricao: 'Cursos gratuitos online com certificado em áreas como administração, tecnologia e desenvolvimento profissional.',
    destaques: [
      'Vários cursos gratuitos em um só lugar',
      'Áreas como administração, tecnologia e carreira',
      'Estudo no seu ritmo, pelo celular ou computador'
    ],
    paraQuem: 'Jovens que querem estudar de graça e montar um currículo mais forte.',
    area: 'Carreira',
    custo: 'Gratuito',
    formato: 'Online',
    duracao: 'Varia por curso',
    certificado: 'Sim',
    link: 'https://www.ev.org.br/cursos',
    icone: 'school-outline'
  },
  {
    id: 'senai-livres',
    titulo: 'Cursos livres gratuitos do SENAI',
    instituicao: 'SENAI',
    descricao: 'Cursos gratuitos e profissionalizantes para aprender novas habilidades e se preparar para o mercado de trabalho.',
    destaques: [
      'Foco em habilidades práticas da indústria',
      'Opções para quem está começando',
      'Instituição reconhecida por empresas'
    ],
    paraQuem: 'Quem quer aprender uma profissão prática e ganhar experiência.',
    area: 'Profissionalizante',
    custo: 'Gratuito',
    formato: 'Varia por curso',
    duracao: 'Varia por curso',
    certificado: 'Varia',
    link: 'https://www.sp.senai.br/noticia/conheca-os-cursos-livres-gratuitos-do-senai-sp',
    icone: 'construct-outline'
  },
  {
    id: 'sebrae-online',
    titulo: 'Cursos online do Sebrae',
    instituicao: 'Sebrae',
    descricao: 'Cursos sobre empreendedorismo, carreira, marketing, finanças e desenvolvimento profissional.',
    destaques: [
      'Empreendedorismo e gestão de pequenos negócios',
      'Marketing, vendas e finanças',
      'Há opções gratuitas e pagas: confira o valor antes'
    ],
    paraQuem: 'Quem quer empreender ou entender melhor como um negócio funciona.',
    area: 'Negócios',
    custo: 'Gratuito e pago',
    formato: 'Online',
    duracao: 'Varia por curso',
    certificado: 'Em alguns cursos',
    link: 'https://loja.sebrae.com.br/cursos/cursos-online',
    icone: 'rocket-outline'
  },
  {
    id: 'senac-ead',
    titulo: 'Cursos EAD do Senac',
    instituicao: 'Senac',
    descricao: 'Cursos livres, técnicos e outras oportunidades de formação em diferentes áreas profissionais.',
    destaques: [
      'Muitas áreas profissionais para escolher',
      'Estudo a distância',
      'Opções livres e técnicas'
    ],
    paraQuem: 'Quem quer explorar áreas diferentes antes de escolher uma carreira.',
    area: 'Profissionalizante',
    custo: 'Gratuito e pago',
    formato: 'Online',
    duracao: 'Varia por curso',
    certificado: 'Em alguns cursos',
    link: 'https://www.ead.senac.br/cursos-por-area/',
    icone: 'ribbon-outline'
  },
  {
    id: 'ms-learn',
    titulo: 'Microsoft Learn em português',
    instituicao: 'Microsoft',
    descricao: 'Trilhas e módulos gratuitos para aprender tecnologia, de fundamentos de nuvem e dados a programação.',
    destaques: [
      'Trilhas organizadas por nível',
      'Conteúdo em português',
      'Prepara para certificações (as provas oficiais são pagas)'
    ],
    paraQuem: 'Quem quer seguir na área de tecnologia e estudar por conta própria.',
    area: 'Tecnologia',
    custo: 'Gratuito',
    formato: 'Online',
    duracao: 'Varia por trilha',
    certificado: 'Varia',
    link: 'https://learn.microsoft.com/pt-br/training/',
    icone: 'language-outline'
  },
  {
    id: 'freecodecamp',
    titulo: 'freeCodeCamp em português',
    instituicao: 'freeCodeCamp',
    descricao: 'Aprenda programação e desenvolvimento web praticando exercícios direto no navegador.',
    destaques: [
      'Aprendizado prático, com exercícios',
      'Currículo em português',
      'Projetos para colocar no portfólio'
    ],
    paraQuem: 'Quem quer aprender a programar do zero.',
    area: 'Tecnologia',
    custo: 'Gratuito',
    formato: 'Online',
    duracao: 'Varia por módulo',
    certificado: 'Sim',
    link: 'https://www.freecodecamp.org/portuguese/',
    icone: 'construct-outline'
  },
  {
    id: 'khan-academy',
    titulo: 'Khan Academy em português',
    instituicao: 'Khan Academy',
    descricao: 'Aulas e exercícios gratuitos de matemática, ciências e outras matérias para reforçar a base.',
    destaques: [
      'Reforço em matemática e ciências',
      'Exercícios com correção na hora',
      'Ótimo para estudar para provas e vestibulares'
    ],
    paraQuem: 'Estudantes que querem reforçar a base escolar.',
    area: 'Escolar',
    custo: 'Gratuito',
    formato: 'Online',
    duracao: 'Varia por matéria',
    certificado: 'Não',
    link: 'https://pt.khanacademy.org/',
    icone: 'book-outline'
  },
  {
    id: 'curso-em-video',
    titulo: 'Curso em Vídeo',
    instituicao: 'Curso em Vídeo',
    descricao: 'Videoaulas gratuitas de programação, informática e outras áreas, com explicações bem didáticas.',
    destaques: [
      'Videoaulas em português',
      'Cursos de programação e informática básica',
      'Linguagem simples para iniciantes'
    ],
    paraQuem: 'Iniciantes que preferem aprender com vídeos.',
    area: 'Tecnologia',
    custo: 'Gratuito',
    formato: 'Online',
    duracao: 'Varia por curso',
    certificado: 'Varia',
    link: 'https://www.cursoemvideo.com/',
    icone: 'eye-outline'
  },
  {
    id: 'santander-open',
    titulo: 'Santander Open Academy',
    instituicao: 'Santander',
    descricao: 'Plataforma com cursos e programas de bolsas em temas como tecnologia, idiomas e desenvolvimento profissional.',
    destaques: [
      'Cursos e bolsas em diversos temas',
      'Foco em empregabilidade',
      'Disponibilidade varia: confira as inscrições abertas'
    ],
    paraQuem: 'Quem quer se qualificar e fica de olho em programas de bolsas.',
    area: 'Carreira',
    custo: 'Gratuito',
    formato: 'Online',
    duracao: 'Varia por curso',
    certificado: 'Em alguns cursos',
    link: 'https://www.santanderopenacademy.com/',
    icone: 'flag-outline'
  },
  {
    id: 'cisco-netacad',
    titulo: 'Cisco Networking Academy',
    instituicao: 'Cisco',
    descricao: 'Cursos de redes, cibersegurança e programação, com opções de autoestudo.',
    destaques: [
      'Redes e cibersegurança',
      'Opções para começar do zero',
      'Há cursos gratuitos e pagos'
    ],
    paraQuem: 'Quem quer trabalhar com infraestrutura, redes ou segurança.',
    area: 'Tecnologia',
    custo: 'Gratuito e pago',
    formato: 'Online',
    duracao: 'Varia por curso',
    certificado: 'Em alguns cursos',
    link: 'https://www.netacad.com/',
    icone: 'lock-closed-outline'
  },
  {
    id: 'google-skillshop',
    titulo: 'Google Skillshop',
    instituicao: 'Google',
    descricao: 'Treinamentos gratuitos sobre ferramentas de publicidade e análise digital do Google.',
    destaques: [
      'Marketing digital e anúncios online',
      'Análise de dados de sites',
      'Boa base para quem quer trabalhar com marketing'
    ],
    paraQuem: 'Quem se interessa por marketing digital e vendas online.',
    area: 'Negócios',
    custo: 'Gratuito',
    formato: 'Online',
    duracao: 'Varia por treinamento',
    certificado: 'Em alguns cursos',
    link: 'https://skillshop.withgoogle.com/',
    icone: 'locate-outline'
  }
];

export const PLATAFORMAS: Vaga[] = [
  plataforma('ciee', 'CIEE', 'Estágio', ['Jovem Aprendiz'],
    'Encontre oportunidades de estágio e jovem aprendiz para iniciar sua carreira.',
    ['Estágio e Jovem Aprendiz', 'Vagas em todo o Brasil', 'Cadastro gratuito para estudantes'],
    'https://portal.ciee.org.br/'),
  plataforma('nube', 'Nube', 'Estágio', ['Jovem Aprendiz', 'Trainee'],
    'Encontre vagas de estágio, jovem aprendiz e trainee para estudantes.',
    ['Estágio, aprendiz e trainee', 'Voltado para estudantes', 'Cadastro gratuito'],
    'https://www.nube.com.br/'),
  plataforma('cia-estagios', 'Companhia de Estágios', 'Estágio', ['Jovem Aprendiz'],
    'Portal com vagas de estágio e programas para jovens que querem a primeira experiência profissional.',
    ['Foco em estágio', 'Vagas de diferentes áreas', 'Útil para quem está na faculdade ou no ensino técnico'],
    'https://www.ciadeestagios.com.br/'),
  plataforma('gupy', 'Gupy', 'Vagas gerais', ['Estágio', 'Trainee'],
    'Confira processos seletivos e oportunidades em diversas empresas.',
    ['Processos seletivos de várias empresas', 'Estágio, trainee e vagas efetivas', 'Acompanhe suas candidaturas'],
    'https://portal.gupy.io/'),
  plataforma('catho', 'Catho', 'Vagas gerais', ['Primeiro emprego'],
    'Encontre oportunidades de emprego e estágio em diferentes áreas.',
    ['Vagas em diversas áreas', 'Cadastro de currículo', 'Alertas de novas vagas'],
    'https://www.catho.com.br/'),
  plataforma('vagas-com', 'Vagas.com.br', 'Vagas gerais', ['Primeiro emprego', 'Estágio'],
    'Site de empregos com vagas de diferentes níveis, incluindo oportunidades para quem está começando.',
    ['Vagas de diferentes níveis', 'Inclui estágio e primeiro emprego', 'Cadastro de currículo'],
    'https://www.vagas.com.br/'),
  plataforma('infojobs', 'InfoJobs', 'Vagas gerais', ['Primeiro emprego'],
    'Portal de empregos com vagas em várias cidades e áreas de atuação.',
    ['Vagas em várias cidades', 'Filtros por área e local', 'Cadastro de currículo'],
    'https://www.infojobs.com.br/'),
  plataforma('linkedin', 'LinkedIn Vagas', 'Vagas gerais', ['Tecnologia', 'Estágio'],
    'Rede profissional com vagas de empresas do Brasil e do mundo, boa para criar contatos.',
    ['Vagas de empresas grandes e pequenas', 'Perfil profissional online', 'Conexão com recrutadores'],
    'https://www.linkedin.com/jobs/'),
  plataforma('empregabrasil', 'Emprega Brasil', 'Programa público', ['Primeiro emprego'],
    'Portal do governo federal que reúne vagas e serviços do Sistema Nacional de Emprego (Sine).',
    ['Serviço público e gratuito', 'Intermediação de vagas', 'Informações sobre direitos do trabalhador'],
    'https://empregabrasil.mte.gov.br/'),
  plataforma('programathor', 'ProgramaThor', 'Tecnologia', ['Primeiro emprego'],
    'Site de vagas voltado para quem trabalha ou quer trabalhar com programação e tecnologia.',
    ['Vagas de tecnologia', 'Filtros por tecnologia e nível', 'Inclui vagas júnior'],
    'https://programathor.com.br/')
];

function plataforma(
  id: string,
  nome: string,
  categoria: string,
  etiquetas: string[],
  descricao: string,
  destaques: string[],
  link: string
): Vaga {
  return {
    id: `plataforma-${id}`,
    titulo: nome,
    empresa: 'Plataforma de vagas',
    categoria,
    etiquetas,
    modalidade: 'Varia',
    local: 'Brasil',
    descricao,
    destaques,
    link,
    origem: 'plataforma',
    fonte: nome,
    nivel: 'iniciante',
    abertaBrasil: true
  };
}
