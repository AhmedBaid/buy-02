import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { ProfilePage } from './profile-page';
import { UserService } from '../../../../core/services/user-service/user.service';
import { MediaService } from '../../../../core/services/media-service/media.service';
import { ToastService } from '../../../../core/services/toast-service/toast.service';
import { AddressService } from '../../../../core/services/adresse-service/address.service';

describe('ProfilePage', () => {
  let component: ProfilePage;
  let fixture: ComponentFixture<ProfilePage>;
  let userService: any;
  let mediaService: any;
  let toast: { show: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    userService = {
      currentUser: signal<any>({ avatar: 'avatar.jpg' }),
    };
    mediaService = {
      mediaItems: signal<any[]>([]),
      serveMediaLocaly: vi.fn().mockReturnValue('blob-preview'),
      removeFiles: vi.fn(),
      UploadMedia: vi.fn().mockReturnValue(of({ MediaId: 'new-avatar.jpg' })),
    };
    toast = { show: vi.fn() };
    const addressService = { getMyAddresses: vi.fn().mockReturnValue(of([])) };
    await TestBed.configureTestingModule({
      imports: [ProfilePage],
      providers: [
        { provide: UserService, useValue: userService },
        { provide: MediaService, useValue: mediaService },
        { provide: ToastService, useValue: toast },
        { provide: AddressService, useValue: addressService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProfilePage);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('returns avatar URL and default avatar', () => {
    expect(component.getAvatarUrl()).toBe('/api/media/images/avatar.jpg');

    userService.currentUser.set(null);
    expect(component.getAvatarUrl()).toBe('images/AvatarMaker.png');
  });

  it('sets a local avatar preview', () => {
    const file = new File(['image'], 'avatar.png', { type: 'image/png' });
    const input = document.createElement('input');
    Object.defineProperty(input, 'files', { value: [file] });

    component.onUpdateAvatar({ target: input } as unknown as Event);

    expect(component.newAvatarUrl()).toBe('blob-preview');
  });

  it('deletes the new avatar', () => {
    component.createForm.controls.media.setErrors({ invalidMedia: true });
    component.onDeleteNewAvatar();

    expect(component.newAvatarUrl()).toBeNull();
    expect(mediaService.removeFiles).toHaveBeenCalled();
    expect(component.createForm.untouched).toBe(true);
  });

  it('ignores empty selections and rejects invalid image files', () => {
    component.onUpdateAvatar({ target: { files: [] } } as any);
    expect(mediaService.serveMediaLocaly).not.toHaveBeenCalled();

    const invalid = new File(['image'], 'avatar.bmp', { type: 'image/bmp' });
    component.onUpdateAvatar({ target: { files: [invalid] } } as any);

    expect(component.media?.errors).toEqual({ invalidMedia: true });
    expect(component.media?.touched).toBe(true);
    expect(mediaService.serveMediaLocaly).not.toHaveBeenCalled();
  });

  it('clears touched state before accepting a valid replacement', () => {
    component.createForm.controls.media.setErrors({ previous: true });
    component.createForm.controls.media.markAsTouched();
    const file = new File(['image'], 'avatar.png', { type: 'image/png' });

    component.onUpdateAvatar({ target: { files: [file] } } as any);

    expect(component.createForm.untouched).toBe(true);
    expect(component.newAvatarUrl()).toBe('blob-preview');
  });

  it('uploads the avatar and updates the current user', () => {
    const file = new File(['image'], 'avatar.png', { type: 'image/png' });
    mediaService.mediaItems.set([{ file, previewUrl: 'blob:avatar' }]);

    component.oneSubmit();

    expect(mediaService.UploadMedia).toHaveBeenCalled();
    const form = mediaService.UploadMedia.mock.calls[0][0] as FormData;
    expect(form.get('file')).toBe(file);
    expect(userService.currentUser()?.avatar).toBe('new-avatar.jpg');
    expect(component.newAvatarUrl()).toBeNull();
    expect(mediaService.removeFiles).toHaveBeenCalled();
  });

  it('reports avatar upload failures', () => {
    mediaService.mediaItems.set([{ file: new File(['image'], 'avatar.png') }]);
    mediaService.UploadMedia.mockReturnValue(
      throwError(() => ({ error: { message: 'upload failed' } })),
    );

    component.oneSubmit();

    expect(toast.show).toHaveBeenCalledWith('upload failed', 'error', 3500);
  });

  it('clears selected media when destroyed', () => {
    component.ngOnDestroy();
    expect(mediaService.removeFiles).toHaveBeenCalled();
  });
});
