import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GuesthouseFormComponent } from './guesthouse-form.component';

describe('GuesthouseFormComponent', () => {
  let component: GuesthouseFormComponent;
  let fixture: ComponentFixture<GuesthouseFormComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [GuesthouseFormComponent]
    });
    fixture = TestBed.createComponent(GuesthouseFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
