import { TestBed } from '@angular/core/testing';
import { EmojiPickerComponent } from './emoji-picker.component';

describe('EmojiPickerComponent', () => {
  it('closes on Escape and gives the focus back to the trigger', () => {
    const fixture = TestBed.createComponent(EmojiPickerComponent);
    fixture.detectChanges();
    const trigger = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    trigger.click();
    fixture.detectChanges();
    trigger.blur();

    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    expect(fixture.componentInstance.isOpen).toBeFalse();
    expect(document.querySelector('.emoji-picker-panel')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    fixture.destroy();
  });
});
