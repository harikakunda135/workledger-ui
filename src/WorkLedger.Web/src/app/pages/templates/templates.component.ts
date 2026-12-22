import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WorkLedgerApiService } from '../../services/workledger-api.service';
import { RoleService } from '../../services/role.service';
import { TemplateResponse } from '../../core/models';

@Component({
  selector: 'app-templates',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './templates.component.html',
  styleUrl: './templates.component.scss'
})
export class TemplatesComponent implements OnInit {
  templates: TemplateResponse[] = [];
  loading = false;
  error: string | null = null;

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
      return schema.fields || [];
    } catch (e) {
      return [];
    }
  }

  retry(): void {
    this.loadTemplates();
  }
}