import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RoleService } from '../../services/role.service';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss'
})
export class HomeComponent {
  constructor(
    public roleService: RoleService,
    public authService: AuthService,
    private router: Router
  ) {}

  login(): void {
    this.authService.login();
  }

  enterDemo(): void {
    this.authService.enterDemo();
    this.roleService.updateRoles();
    this.router.navigate(['/templates']);
  }
}
