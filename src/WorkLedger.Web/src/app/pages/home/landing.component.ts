import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Output } from '@angular/core';
import { AppIconComponent } from '../../components/app-icon/app-icon.component';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, AppIconComponent],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.scss'
})
export class LandingComponent {
  @Output() demoRequested = new EventEmitter<void>();
  @Output() loginRequested = new EventEmitter<void>();
}
