import { CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { ToastController } from '@ionic/angular/lazy';
import { of } from 'rxjs';

import { CURSOS } from '../../services/catalogo';
import { FavoritosService } from '../../services/favoritos.service';
import { NotificacoesService } from '../../services/notificacoes.service';
import { CursosPage } from './cursos.page';

describe('CursosPage', () => {
  let component: CursosPage;
  let fixture: ComponentFixture<CursosPage>;
  const favoritadosIds = new Set<string>();

  beforeEach(() => {
    favoritadosIds.clear();

    TestBed.configureTestingModule({
      declarations: [CursosPage],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [
        {
          provide: FavoritosService,
          useValue: {
            lista: signal([]),
            total: signal({ cursos: 0, vagas: 0 }),
            ehFavorito: (_tipo: string, id: string) => favoritadosIds.has(id),
            buscar: () => undefined,
            alternar: () => ({ favoritado: true, concluido: Promise.resolve() })
          }
        },
        { provide: NotificacoesService, useValue: { naoLidas: signal(0), registrar: () => {} } },
        { provide: ToastController, useValue: { create: async () => ({ present: async () => {} }) } },
        { provide: ActivatedRoute, useValue: { queryParamMap: of(convertToParamMap({})) } },
        { provide: Router, useValue: { navigate: async () => true } }
      ]
    });

    fixture = TestBed.createComponent(CursosPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('mostra todos os cursos sem filtro', () => {
    expect(component.filtrados().length).toBe(CURSOS.length);
  });

  it('pesquisa ignora acentos e maiúsculas', () => {
    component.pesquisa.set('FUNDACAO bradesco');
    expect(component.filtrados().length).toBeGreaterThan(0);
    expect(component.filtrados().every(curso => curso.instituicao === 'Fundação Bradesco')).toBe(true);
  });

  it('filtra por área', () => {
    component.area.set('Escolar');
    expect(component.filtrados().every(curso => curso.area === 'Escolar')).toBe(true);
  });

  it('"somente gratuitos" esconde cursos com possível custo', () => {
    component.somenteGratuitos.set(true);
    expect(component.filtrados().every(curso => curso.custo === 'Gratuito')).toBe(true);
  });

  it('"somente favoritos" usa o serviço de favoritos', () => {
    favoritadosIds.add(CURSOS[0].id);
    component.somenteFavoritos.set(true);
    expect(component.filtrados().map(curso => curso.id)).toEqual([CURSOS[0].id]);
  });

  it('limparFiltros volta ao estado inicial', () => {
    component.pesquisa.set('xyz');
    component.area.set('Escolar');
    component.somenteGratuitos.set(true);
    component.limparFiltros();
    expect(component.temFiltro()).toBe(false);
  });

  it('abrir mostra o pop-up e fechar o esconde', () => {
    component.abrir(CURSOS[0]);
    expect(component.modalAberto()).toBe(true);
    expect(component.detalhe()).toBe(CURSOS[0]);

    component.fechar();
    expect(component.modalAberto()).toBe(false);
  });
});
