import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RoleService } from '../../services/role.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss'
})
export class HomeComponent implements OnInit {
  isAuthenticated = false;
  account: any = null;

  constructor(
    public roleService: RoleService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const storedUser = localStorage.getItem('currentUser');
    if (storedUser) {
      this.isAuthenticated = true;
      this.account = JSON.parse(storedUser);
    }
  }

  login(): void {
    const mockUser = {
      name: 'Demo User',
      username: 'demo@example.com',
      roles: ['Admin', 'Reader', 'Writer']
    };
    localStorage.setItem('currentUser', JSON.stringify(mockUser));
    localStorage.setItem('bearerToken', 'demo-token-' + Math.random().toString(36).substring(7));
    this.isAuthenticated = true;
    this.account = mockUser;
    this.roleService.updateRoles();
    this.router.navigate(['/templates']);
  }
}
