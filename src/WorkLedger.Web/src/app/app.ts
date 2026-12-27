import { Component } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { RoleService } from './services/role.service';
import { AuthService } from './services/auth.service';
import { AppIconComponent } from './components/app-icon/app-icon.component';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, CommonModule, AppIconComponent]
})
export class App {
  constructor(
    public roleService: RoleService,
    public authService: AuthService
  ) {}

  login(): void {
    this.authService.login();
  }

  enterDemo(): void {
    this.authService.enterDemo();
    this.roleService.updateRoles();
  }

  logout(): void {
    this.authService.logout();
    this.roleService.updateRoles();
  }
}
