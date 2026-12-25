import { TestBed } from '@angular/core/testing';
import { SubmissionCreateFormComponent } from './submission-create-form.component';

describe('SubmissionCreateFormComponent', () => {
  const template = {
    id: 'template-1',
    tenantId: 'tenant-1',
    code: 'employee',
    name: 'Employee submission',
    schemaJson: JSON.stringify({
      type: 'object',
      properties: {
        employeeName: { type: 'string', minLength: 1 },
        dependents: { type: 'array', items: { type: 'string' } }
      },
      required: ['employeeName']
    }),
    isActive: true
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SubmissionCreateFormComponent]
    }).compileComponents();
  });

  it('creates a normalized request using the selected template', () => {
    const fixture = TestBed.createComponent(SubmissionCreateFormComponent);
    const component = fixture.componentInstance;
    const create = vi.fn();
    component.create.subscribe(create);
    fixture.componentRef.setInput('templates', [template]);
    fixture.detectChanges();

    component.values['employeeName'] = ' Ada Lovelace ';
    component.values['dependents'] = [' Grace Hopper '];
    component.submit();

    expect(create).toHaveBeenCalledWith({
      templateId: 'template-1',
      payloadJson: JSON.stringify({
        employeeName: 'Ada Lovelace',
        dependents: ['Grace Hopper']
      })
    });
  });

  it('does not emit a request when a required value is missing', () => {
    const fixture = TestBed.createComponent(SubmissionCreateFormComponent);
    const component = fixture.componentInstance;
    const create = vi.fn();
    component.create.subscribe(create);
    fixture.componentRef.setInput('templates', [template]);
    fixture.detectChanges();

    component.submit();

    expect(create).not.toHaveBeenCalled();
    expect(component.formError).toBe('Enter employee name.');
  });
});
