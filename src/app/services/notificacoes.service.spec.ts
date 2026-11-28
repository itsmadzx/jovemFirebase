import { tempoRelativo } from './notificacoes.service';

describe('tempoRelativo', () => {
  const minutos = (n: number) => Date.now() - n * 60 * 1000;

  it('mostra "Agora" para menos de um minuto', () => {
    expect(tempoRelativo(Date.now() - 10 * 1000)).toBe('Agora');
  });

  it('mostra minutos', () => {
    expect(tempoRelativo(minutos(5))).toBe('há 5 min');
  });

  it('mostra horas', () => {
    expect(tempoRelativo(minutos(3 * 60))).toBe('há 3 h');
  });

  it('mostra "Ontem" para cerca de um dia', () => {
    expect(tempoRelativo(minutos(24 * 60))).toBe('Ontem');
  });

  it('mostra dias dentro da semana', () => {
    expect(tempoRelativo(minutos(3 * 24 * 60))).toBe('há 3 dias');
  });

  it('mostra a data depois de uma semana', () => {
    expect(tempoRelativo(minutos(10 * 24 * 60))).toMatch(/\d{2}\/\d{2}\/\d{4}/);
  });

  it('não quebra com data no futuro', () => {
    expect(tempoRelativo(Date.now() + 60 * 1000)).toBe('Agora');
  });
});
