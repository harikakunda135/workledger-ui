import { Component, OnInit } from '@angular/core';
import { RouterOutlet, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { RoleService } from './services/role.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
  standalone: true,
  imports: [RouterOutlet, RouterLink, CommonModule]
})
export class App implements OnInit {
  isAuthenticated = false;
  displayName = '';

  constructor(
    public roleService: RoleService
  ) {}

  ngOnInit(): void {
    // Check if already authenticated
    const storedUser = localStorage.getItem('currentUser');
    if (storedUser) {
      this.isAuthenticated = true;
      const user = JSON.parse(storedUser);
      this.displayName = user.name || 'User';
      this.roleService.updateRoles();
    }
  }

  login(): void {
    // Mock login for demo - in production, use real MSAL
    const mockUser = {
      name: 'Demo User',
      username: 'demo@example.com',
      roles: ['Admin', 'Reader', 'Writer']
    };
    localStorage.setItem('currentUser', JSON.stringify(mockUser));
    localStorage.setItem('bearerToken', 'demo-token-' + Math.random().toString(36).substring(7));
    this.isAuthenticated = true;
    this.displayName = mockUser.name;
    this.roleService.updateRoles();
  }

  logout(): void {
    localStorage.removeItem('currentUser');
    localStorage.removeItem('bearerToken');
    this.isAuthenticated = false;
    this.displayName = '';
  }
}
