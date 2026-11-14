import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormularioDespacho } from './formulario-despacho';

describe('FormularioDespacho', () => {
  let component: FormularioDespacho;
  let fixture: ComponentFixture<FormularioDespacho>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormularioDespacho],
    }).compileComponents();

    fixture = TestBed.createComponent(FormularioDespacho);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
