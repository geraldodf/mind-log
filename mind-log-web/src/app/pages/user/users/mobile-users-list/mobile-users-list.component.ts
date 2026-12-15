import { DatePipe } from '@angular/common';
import {Component, EventEmitter, Input, Output, ChangeDetectionStrategy} from '@angular/core';
import {User} from '../../../../models/user/user.interface';
import {TranslatePipe} from '../../../../pipes/translate.pipe';
import {BadgeComponent, BtnComponent, CardComponent} from '../../../../shared/ui';

@Component({
  selector: 'app-mobile-users-list',
  imports: [CardComponent, BadgeComponent, BtnComponent, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './mobile-users-list.component.html'
})
export class MobileUsersListComponent {
  @Input() users: User[] = [];
  @Input() roleLabels: Record<string, string> = {};
  @Output() toggleEnabled = new EventEmitter<User>();
}

