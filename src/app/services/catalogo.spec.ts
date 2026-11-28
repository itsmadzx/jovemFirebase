import { AREAS_CURSOS, CURSOS, PLATAFORMAS } from './catalogo';

describe('catálogo', () => {
  it('cursos têm ids únicos', () => {
    const ids = CURSOS.map(curso => curso.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('plataformas têm ids únicos', () => {
    const ids = PLATAFORMAS.map(vaga => vaga.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('todo curso pertence a uma área listada e tem link https', () => {
    CURSOS.forEach(curso => {
      expect(AREAS_CURSOS).toContain(curso.area);
      expect(curso.link.startsWith('https://')).toBe(true);
    });
  });

  it('toda plataforma tem link https e é marcada como plataforma', () => {
    PLATAFORMAS.forEach(vaga => {
      expect(vaga.link.startsWith('https://')).toBe(true);
      expect(vaga.origem).toBe('plataforma');
    });
  });
});
