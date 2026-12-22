import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { WorkLedgerApiService } from '../../services/workledger-api.service';
import { RoleService } from '../../services/role.service';
import {
  SubmissionResponse,
  SubmissionStatus,
  TemplateResponse
} from '../../core/models';

type FormValue = string | number | boolean | string[];

interface SubmissionField {
  name: string;
  label: string;
  type: 'string' | 'number' | 'integer' | 'boolean' | 'array';
  inputType: 'text' | 'email' | 'date' | 'datetime-local' | 'number' | 'checkbox';
  required: boolean;
  options?: string[];
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  minimumItems?: number;
}

interface FieldSchema {
  type?: string;
  format?: string;
  enum?: unknown[];
  items?: FieldSchema;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
}

@Component({
  selector: 'app-submissions',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './submissions.component.html',
  styleUrl: './submissions.component.scss'
})
export class SubmissionsComponent implements OnInit {
  submissions: SubmissionResponse[] = [];
  loading = false;
  error: string | null = null;
  templates: TemplateResponse[] = [];
  showCreateForm = false;
  creating = false;
  createError: string | null = null;
  selectedTemplateId = '';
  formFields: SubmissionField[] = [];
  formValues: Record<string, FormValue> = {};
  SubmissionStatus = SubmissionStatus;

  constructor(
    private apiService: WorkLedgerApiService,
    public roleService: RoleService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadSubmissions();
    this.loadTemplates();
  }

  loadSubmissions(): void {
    console.log('loadSubmissions called');
    this.loading = true;
    this.error = null;

    this.apiService.getSubmissions().subscribe({
      next: (data) => {
        console.log('Got data from API:', data);
        this.submissions = data;
        this.loading = false;
        this.cdr.detectChanges();
        console.log('Change detection triggered, loading:', this.loading);
      },
      error: (err) => {
        console.error('Error loading submissions:', err);
        this.error = err.message || 'Failed to load submissions';
        this.loading = false;
        this.cdr.detectChanges();
      },
      complete: () => {
        console.log('Observable completed');
      }
    });
  }

  retry(): void {
    this.loadSubmissions();
  }

  openCreateForm(): void {
    this.showCreateForm = true;
    this.createError = null;
    this.loadTemplates(true);
  }

  cancelCreate(): void {
    this.showCreateForm = false;
    this.createError = null;
    this.resetFormValues();
  }

  onTemplateChange(templateId: string): void {
    this.selectedTemplateId = templateId;
    this.configureForm();
  }

  getArrayValues(fieldName: string): string[] {
    const value = this.formValues[fieldName];
    return Array.isArray(value) ? value : [];
  }

  addArrayItem(fieldName: string): void {
    if (!this.creating) {
      this.formValues[fieldName] = [...this.getArrayValues(fieldName), ''];
    }
  }

  removeArrayItem(fieldName: string, index: number): void {
    if (!this.creating) {
      this.formValues[fieldName] = this.getArrayValues(fieldName)
        .filter((_, itemIndex) => itemIndex !== index);
    }
  }

  updateArrayItem(fieldName: string, index: number, value: string): void {
    const values = [...this.getArrayValues(fieldName)];
    values[index] = value;
    this.formValues[fieldName] = values;
  }

  createSubmission(): void {
    if (!this.selectedTemplateId) {
      this.createError = 'Choose a submission type.';
      return;
    }

    const validationError = this.validateForm();
    if (validationError) {
      this.createError = validationError;
      return;
    }

    this.creating = true;
    this.createError = null;
    this.apiService.createSubmission({
      templateId: this.selectedTemplateId,
      payloadJson: JSON.stringify(this.serializeFormValues())
    }).subscribe({
      next: (submission) => {
        this.submissions = [submission, ...this.submissions];
        this.creating = false;
        this.showCreateForm = false;
        this.resetFormValues();
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.createError = error.message || 'Failed to create submission';
        this.creating = false;
        this.cdr.detectChanges();
      }
    });
  }

  private loadTemplates(selectActiveTemplate = false): void {
    this.apiService.getTemplates().subscribe({
      next: (templates) => {
        this.templates = templates.filter(template => template.isActive);
        if (
          selectActiveTemplate &&
          !this.templates.some(template => template.id === this.selectedTemplateId)
        ) {
          this.selectedTemplateId = this.templates[0]?.id ?? '';
        }
        if (selectActiveTemplate) {
          this.configureForm();
        }
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.error = error.message || 'Failed to load templates';
        this.cdr.detectChanges();
      }
    });
  }

  private configureForm(): void {
    const template = this.templates.find(item => item.id === this.selectedTemplateId);
    if (!template) {
      this.formFields = [];
      this.formValues = {};
      return;
    }

    try {
      this.formFields = this.parseFields(template.schemaJson);
      this.resetFormValues();
      this.createError = this.formFields.length === 0
        ? 'This submission type does not define any fields. Contact an administrator.'
        : null;
    } catch {
      this.formFields = [];
      this.formValues = {};
      this.createError = 'This submission type has an invalid field configuration.';
    }
  }

  private parseFields(schemaJson: string): SubmissionField[] {
    const schema = JSON.parse(schemaJson) as {
      fields?: unknown;
      properties?: Record<string, FieldSchema>;
      required?: unknown;
    };
    const requiredFields = Array.isArray(schema.required)
      ? schema.required.filter((field): field is string => typeof field === 'string')
      : [];

    if (schema.properties && typeof schema.properties === 'object') {
      return Object.entries(schema.properties).map(([name, definition]) =>
        this.createField(name, definition, requiredFields.includes(name)));
    }

    if (!Array.isArray(schema.fields)) {
      return [];
    }

    return schema.fields
      .filter((field): field is string => typeof field === 'string' && field.length > 0)
      .map(name => this.createField(name, {
        type: name.toLowerCase().includes('dependent') ? 'array' : 'string'
      }, !name.toLowerCase().includes('dependent')));
  }

  private createField(
    name: string,
    definition: FieldSchema,
    required: boolean
  ): SubmissionField {
    if (definition.type && !['string', 'number', 'integer', 'boolean', 'array'].includes(definition.type)) {
      throw new Error(`Unsupported field type: ${definition.type}`);
    }
    if (
      definition.type === 'array'
      && definition.items?.type
      && definition.items.type !== 'string'
    ) {
      throw new Error(`Unsupported array item type: ${definition.items.type}`);
    }

    const type = definition.type === 'number'
      || definition.type === 'integer'
      || definition.type === 'boolean'
      || definition.type === 'array'
      ? definition.type
      : 'string';
    let inputType: SubmissionField['inputType'] = 'text';

    if (type === 'number' || type === 'integer') {
      inputType = 'number';
    } else if (type === 'boolean') {
      inputType = 'checkbox';
    } else if (definition.format === 'email') {
      inputType = 'email';
    } else if (definition.format === 'date') {
      inputType = 'date';
    } else if (definition.format === 'date-time') {
      inputType = 'datetime-local';
    }

    return {
      name,
      label: name
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/[_-]+/g, ' ')
        .replace(/^./, character => character.toUpperCase()),
      type,
      inputType,
      required,
      options: definition.enum?.filter(
        (option): option is string => typeof option === 'string'
      ),
      min: definition.minimum,
      max: definition.maximum,
      minLength: definition.minLength,
      maxLength: definition.maxLength,
      minimumItems: definition.minItems
    };
  }

  private resetFormValues(): void {
    this.formValues = Object.fromEntries(this.formFields.map(field => [
      field.name,
      field.type === 'boolean'
        ? false
        : field.type === 'array'
          ? []
          : ''
    ]));
  }

  private validateForm(): string | null {
    for (const field of this.formFields) {
      const value = this.formValues[field.name];

      if (field.type === 'array') {
        const values = Array.isArray(value) ? value.map(item => item.trim()) : [];
        if (field.required && values.length === 0) {
          return `Add at least one ${field.label.toLowerCase()} item.`;
        }
        if (values.some(item => !item)) {
          return `Enter a value for each ${field.label.toLowerCase()} item or remove the blank row.`;
        }
        if (field.minimumItems !== undefined && values.length < field.minimumItems) {
          return `${field.label} requires at least ${field.minimumItems} item(s).`;
        }
        continue;
      }

      if (field.type === 'boolean') {
        continue;
      }

      if (field.type === 'number' || field.type === 'integer') {
        const numericValue = typeof value === 'number' ? value : Number(value);
        if (!field.required && value === '') {
          continue;
        }
        if (value === '' || Number.isNaN(numericValue)) {
          return `Enter a valid value for ${field.label}.`;
        }
        if (field.type === 'integer' && !Number.isInteger(numericValue)) {
          return `${field.label} must be a whole number.`;
        }
        if (field.min !== undefined && numericValue < field.min) {
          return `${field.label} must be at least ${field.min}.`;
        }
        if (field.max !== undefined && numericValue > field.max) {
          return `${field.label} must be at most ${field.max}.`;
        }
        continue;
      }

      const textValue = typeof value === 'string' ? value.trim() : '';
      if (field.required && !textValue) {
        return `Enter ${field.label.toLowerCase()}.`;
      }
      if (!field.required && !textValue) {
        continue;
      }
      if (field.inputType === 'email' && textValue && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(textValue)) {
        return `Enter a valid email address for ${field.label}.`;
      }
      if (field.minLength !== undefined && textValue.length < field.minLength) {
        return `${field.label} must contain at least ${field.minLength} characters.`;
      }
      if (field.maxLength !== undefined && textValue.length > field.maxLength) {
        return `${field.label} must contain at most ${field.maxLength} characters.`;
      }
      if (field.options?.length && textValue && !field.options.includes(textValue)) {
        return `Choose a valid value for ${field.label}.`;
      }
    }

    return null;
  }

  private serializeFormValues(): Record<string, FormValue> {
    const entries: [string, FormValue][] = [];

    this.formFields.forEach(field => {
      const value = this.formValues[field.name];
      if (field.type === 'array') {
        entries.push([
          field.name,
          Array.isArray(value) ? value.map(item => item.trim()) : []
        ]);
        return;
      }
      if (!field.required && value === '') {
        return;
      }
      if (typeof value === 'string') {
        entries.push([field.name, value.trim()]);
        return;
      }
      entries.push([field.name, value]);
    });

    return Object.fromEntries(entries);
  }

  getStatusLabel(status: SubmissionStatus): string {
    return SubmissionStatus[status];
  }

  getStatusClass(status: SubmissionStatus): string {
    switch (status) {
      case SubmissionStatus.Draft:
        return 'draft';
      case SubmissionStatus.Submitted:
        return 'submitted';
      case SubmissionStatus.InReview:
        return 'in-review';
      case SubmissionStatus.Approved:
        return 'approved';
      case SubmissionStatus.Rejected:
        return 'rejected';
      default:
        return '';
    }
  }
}

