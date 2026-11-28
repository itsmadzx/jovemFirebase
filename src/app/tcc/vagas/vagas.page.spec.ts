import { CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { ToastController } from '@ionic/angular/lazy';
import { of } from 'rxjs';

import { PLATAFORMAS, Vaga } from '../../services/catalogo';
import { FavoritosService } from '../../services/favoritos.service';
import { NotificacoesService } from '../../services/notificacoes.service';
import { VagasExternasService } from '../../services/vagas-externas.service';
import { VagasPage } from './vagas.page';

const externa = (id: string, extra: Partial<Vaga> = {}): Vaga => ({
  id,
  titulo: `Vaga ${id}`,
  empresa: 'Empresa',
  categoria: 'Desenvolvimento',
  etiquetas: [],
  modalidade: 'Remoto',
  local: 'Brazil',
  descricao: 'Descrição',
  destaques: [],
  link: 'https://exemplo.com/vaga',
  origem: 'externa',
  fonte: 'Remotive',
  nivel: 'geral',
  abertaBrasil: true,
  ...extra
});

describe('VagasPage', () => {
  let component: VagasPage;
  let fixture: ComponentFixture<VagasPage>;

  const vagasDaApi: Vaga[] = [
    externa('1', { titulo: 'Junior Developer', nivel: 'iniciante' }),
    externa('2', { titulo: 'Senior Engineer', local: 'USA Only', abertaBrasil: false })
  ];

  beforeEach(async () => {
    TestBed.configureTestingModule({
      declarations: [VagasPage],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [
        {
          provide: FavoritosService,
          useValue: {
            lista: signal([]),
            total: signal({ cursos: 0, vagas: 0 }),
            ehFavorito: () => false,
            buscar: () => undefined,
            alternar: () => ({ favoritado: true, concluido: Promise.resolve() })
          }
        },
        { provide: NotificacoesService, useValue: { naoLidas: signal(0), registrar: () => {} } },
        {
          provide: VagasExternasService,
          useValue: { carregar: async () => ({ vagas: vagasDaApi, atualizadoEm: Date.now(), origem: 'rede' }) }
        },
        { provide: ToastController, useValue: { create: async () => ({ present: async () => {} }) } },
        { provide: ActivatedRoute, useValue: { queryParamMap: of(convertToParamMap({})) } },
        { provide: Router, useValue: { navigate: async () => true } }
      ]
    });

    fixture = TestBed.createComponent(VagasPage);
    component = fixture.componentInstance;
    await component.carregarExternas();
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('junta plataformas e vagas abertas', () => {
    expect(component.todas().length).toBe(PLATAFORMAS.length + vagasDaApi.length);
  });

  it('por padrão esconde vagas fechadas para o Brasil', () => {
    const ids = component.filtradas().map(vaga => vaga.id);
    expect(ids).toContain('1');
    expect(ids).not.toContain('2');
  });

  it('desligar "abertas para o Brasil" mostra todas', () => {
    component.somenteBrasil.set(false);
    expect(component.filtradas().map(vaga => vaga.id)).toContain('2');
  });

  it('filtra por origem', () => {
    component.fonte.set('externa');
    expect(component.filtradas().every(vaga => vaga.origem === 'externa')).toBe(true);
  });

  it('filtra para iniciantes', () => {
    component.somenteIniciante.set(true);
    expect(component.filtradas().every(vaga => vaga.nivel === 'iniciante')).toBe(true);
  });

  it('pesquisa por título', () => {
    component.pesquisa.set('junior');
    expect(component.filtradas().map(vaga => vaga.id)).toEqual(['1']);
  });

  it('volta para "todas" quando a categoria escolhida deixa de existir na fonte', () => {
    component.categoria.set('Desenvolvimento');
    component.fonte.set('plataforma');
    fixture.detectChanges();
    expect(component.categoria()).toBe('todas');
  });

  it('limparFiltros volta ao estado inicial', () => {
    component.pesquisa.set('x');
    component.fonte.set('externa');
    component.somenteIniciante.set(true);
    component.limparFiltros();
    expect(component.temFiltro()).toBe(false);
  });
});
