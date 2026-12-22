import { Injectable } from '@angular/core';
import { signal, computed } from '@angular/core';

export enum UserRole {
  Reader = 'Reader',
  Writer = 'Writer',
  Reviewer = 'Reviewer',
  Admin = 'Admin'
}

@Injectable({
  providedIn: 'root'
})
export class RoleService {
  private userRolesSignal = signal<UserRole[]>([]);

  roles = this.userRolesSignal.asReadonly();

  isAdmin = computed(() => this.userRolesSignal().includes(UserRole.Admin));
  isReviewer = computed(() => this.userRolesSignal().includes(UserRole.Reviewer));
  isWriter = computed(() => this.userRolesSignal().includes(UserRole.Writer));
  isReader = computed(() => this.userRolesSignal().includes(UserRole.Reader));

  canRead = computed(() => this.userRolesSignal().length > 0);
  canWrite = computed(() => this.isAdmin() || this.isWriter());
  canTransition = computed(() => this.isAdmin() || this.isReviewer());
  canCreateTenant = computed(() => this.isAdmin());

  constructor() {
    this.updateRoles();
  }

  updateRoles(): void {
    const storedUser = localStorage.getItem('currentUser');
    if (!storedUser) {
      this.userRolesSignal.set([]);
      return;
    }

    const user = JSON.parse(storedUser);
    const roles: UserRole[] = [];

    if (user.roles && Array.isArray(user.roles)) {
      user.roles.forEach((role: string) => {
        const normalizedRole = role.replace(/^WorkLedger\./, '') as UserRole;
        if (Object.values(UserRole).includes(normalizedRole)) {
          roles.push(normalizedRole);
        }
      });
    }

    this.userRolesSignal.set(roles);
  }

  hasRole(role: UserRole): boolean {
    return this.userRolesSignal().includes(role);
  }

  hasAnyRole(roles: UserRole[]): boolean {
    return roles.some(role => this.hasRole(role));
  }
}

