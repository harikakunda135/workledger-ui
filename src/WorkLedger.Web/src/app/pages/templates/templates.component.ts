import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { WorkLedgerApiService } from '../../services/workledger-api.service';
import { RoleService } from '../../services/role.service';
import { CreateTemplateRequest, TemplateResponse } from '../../core/models';

@Component({
  selector: 'app-templates',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './templates.component.html',
  styleUrl: './templates.component.scss'
})
export class TemplatesComponent implements OnInit {
  templates: TemplateResponse[] = [];
  loading = false;
  error: string | null = null;
  showCreateForm = false;
  creating = false;
  createError: string | null = null;
  templateRequest: CreateTemplateRequest = {
    code: '',
    name: '',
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

  constructor(
    private apiService: WorkLedgerApiService,
    public roleService: RoleService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadTemplates();
  }

  loadTemplates(): void {
    console.log('loadTemplates called');
    this.loading = true;
    this.error = null;

    this.apiService.getTemplates().subscribe({
      next: (data) => {
        console.log('Got templates from API:', data);
        this.templates = data;
        this.loading = false;
        this.cdr.detectChanges();
        console.log('Change detection triggered for templates, loading:', this.loading);
      },
      error: (err) => {
        console.error('Error loading templates:', err);
        this.error = err.message || 'Failed to load templates';
        this.loading = false;
        this.cdr.detectChanges();
      },
      complete: () => {
        console.log('Templates Observable completed');
      }
    });
  }

  parseSchema(schemaJson: string): any {
    try {
      return JSON.parse(schemaJson);
    } catch (e) {
      return { error: 'Invalid JSON schema' };
    }
  }

  getSchemaFields(schemaJson: string): string[] {
    try {
      const schema = JSON.parse(schemaJson);
      if (Array.isArray(schema.fields)) {
        return schema.fields;
      }
      return schema.properties ? Object.keys(schema.properties) : [];
    } catch (e) {
      return [];
    }
  }

  retry(): void {
    this.loadTemplates();
  }

  openCreateForm(): void {
    this.showCreateForm = true;
    this.createError = null;
  }

  cancelCreate(): void {
    this.showCreateForm = false;
    this.createError = null;
  }

  createTemplate(): void {
    try {
      JSON.parse(this.templateRequest.schemaJson);
    } catch {
      this.createError = 'Schema must be valid JSON.';
      return;
    }

    this.creating = true;
    this.createError = null;
    this.apiService.createTemplate({
      ...this.templateRequest,
      code: this.templateRequest.code.trim().toUpperCase(),
      name: this.templateRequest.name.trim()
    }).subscribe({
      next: (template) => {
        this.templates = [...this.templates, template].sort((left, right) =>
          left.code.localeCompare(right.code));
        this.creating = false;
        this.showCreateForm = false;
        this.templateRequest = {
          code: '',
          name: '',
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
        this.cdr.detectChanges();
      },
      error: (error) => {
        this.createError = error.message || 'Failed to create template';
        this.creating = false;
        this.cdr.detectChanges();
      }
    });
  }
}