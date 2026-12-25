import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CreateSubmissionRequest, TemplateResponse } from '../../core/models';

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
  selector: 'app-submission-create-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './submission-create-form.component.html',
  styleUrl: './submission-create-form.component.scss'
})
export class SubmissionCreateFormComponent implements OnChanges {
  @Input() templates: TemplateResponse[] = [];
  @Input() selectedTemplateId = '';
  @Input() submitting = false;
  @Input() error: string | null = null;
  @Output() create = new EventEmitter<CreateSubmissionRequest>();
  @Output() cancel = new EventEmitter<void>();
  @Output() selectedTemplateIdChange = new EventEmitter<string>();
  @Output() templateChanged = new EventEmitter<void>();

  fields: SubmissionField[] = [];
  values: Record<string, FormValue> = {};
  formError: string | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['templates']) {
      if (!this.templates.some(template => template.id === this.selectedTemplateId)) {
        this.selectedTemplateId = this.templates[0]?.id ?? '';
        this.selectedTemplateIdChange.emit(this.selectedTemplateId);
      }
      this.configureForm();
    }
  }

  onTemplateChange(templateId: string): void {
    this.selectedTemplateId = templateId;
    this.selectedTemplateIdChange.emit(templateId);
    this.templateChanged.emit();
    this.configureForm();
  }

  getArrayValues(fieldName: string): string[] {
    const value = this.values[fieldName];
    return Array.isArray(value) ? value : [];
  }

  addArrayItem(fieldName: string): void {
    if (!this.submitting) {
      this.values[fieldName] = [...this.getArrayValues(fieldName), ''];
    }
  }

  removeArrayItem(fieldName: string, index: number): void {
    if (!this.submitting) {
      this.values[fieldName] = this.getArrayValues(fieldName)
        .filter((_, itemIndex) => itemIndex !== index);
    }
  }

  updateArrayItem(fieldName: string, index: number, value: string): void {
    const values = [...this.getArrayValues(fieldName)];
    values[index] = value;
    this.values[fieldName] = values;
  }

  submit(): void {
    if (!this.selectedTemplateId) {
      this.formError = 'Choose a submission type.';
      return;
    }

    const validationError = this.validateForm();
    if (validationError) {
      this.formError = validationError;
      return;
    }

    this.formError = null;
    this.create.emit({
      templateId: this.selectedTemplateId,
      payloadJson: JSON.stringify(this.serializeFormValues())
    });
  }

  private configureForm(): void {
    const template = this.templates.find(item => item.id === this.selectedTemplateId);
    if (!template) {
      this.fields = [];
      this.values = {};
      this.formError = null;
      return;
    }

    try {
      this.fields = this.parseFields(template.schemaJson);
      this.resetFormValues();
      this.formError = this.fields.length === 0
        ? 'This submission type does not define any fields. Contact an administrator.'
        : null;
    } catch {
      this.fields = [];
      this.values = {};
      this.formError = 'This submission type has an invalid field configuration.';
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
    if (
      definition.type
      && !['string', 'number', 'integer', 'boolean', 'array'].includes(definition.type)
    ) {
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
    this.values = Object.fromEntries(this.fields.map(field => [
      field.name,
      field.type === 'boolean'
        ? false
        : field.type === 'array'
          ? []
          : ''
    ]));
  }

  private validateForm(): string | null {
    for (const field of this.fields) {
      const value = this.values[field.name];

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

    this.fields.forEach(field => {
      const value = this.values[field.name];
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
}
