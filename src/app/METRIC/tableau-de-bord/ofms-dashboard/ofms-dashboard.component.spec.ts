import { ComponentFixture, TestBed } from '@angular/core/testing';

import { OfmsDashboardComponent } from './ofms-dashboard.component';

describe('OfmsDashboardComponent', () => {
  let component: OfmsDashboardComponent;
  let fixture: ComponentFixture<OfmsDashboardComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ OfmsDashboardComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(OfmsDashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
