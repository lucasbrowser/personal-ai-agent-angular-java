import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Router } from '@angular/router';
import { NEVER, of } from 'rxjs';
import { AuthService } from './auth/auth.service';
import { HomeComponent } from './home.component';
import { VoiceEventsService } from './voice/voice-events.service';
import { VoiceWebRTCService } from './voice/voice-webrtc.service';
import { VoiceConversationService } from './voice/voice-conversation.service';

describe('HomeComponent history integration', () => {
  beforeEach(() => localStorage.clear());

  it('loads history without creating a conversation or starting the microphone', async () => {
    const conversationApi = {
      listConversations: vi.fn().mockResolvedValue({ items: [], page: 0, size: 20, totalElements: 0, totalPages: 0 }),
      listMessages: vi.fn(),
      createConversation: vi.fn(),
    };
    const webRtc = { connectionEvents: NEVER, activeConversationId: signal<string | null>(null), start: vi.fn(), stop: vi.fn() };
    TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [
        { provide: AuthService, useValue: { user: () => ({ name: 'Ana' }), logout: () => of(undefined) } },
        { provide: Router, useValue: { navigate: vi.fn() } },
        { provide: VoiceConversationService, useValue: conversationApi },
        { provide: VoiceWebRTCService, useValue: webRtc },
        { provide: VoiceEventsService, useValue: { events$: NEVER } },
      ],
    });
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(conversationApi.listConversations).toHaveBeenCalledWith(0, 20);
    expect(conversationApi.createConversation).not.toHaveBeenCalled();
    expect(webRtc.start).not.toHaveBeenCalled();
  });

  it('passes the F5-restored conversation and then the latest pre-start selection to voice', async () => {
    const firstId = '35a921aa-cc29-4b0a-b17a-1a21b5812001';
    const secondId = '35a921aa-cc29-4b0a-b17a-1a21b5812002';
    localStorage.setItem('jarvis.selectedConversationId', firstId);
    const conversationApi = {
      listConversations: vi.fn().mockResolvedValue({
        items: [
          { id: firstId, title: 'Primeira', status: 'ACTIVE', createdAt: '', updatedAt: '', lastMessageAt: null },
          { id: secondId, title: 'Segunda', status: 'ACTIVE', createdAt: '', updatedAt: '', lastMessageAt: null },
        ], page: 0, size: 20, totalElements: 2, totalPages: 1,
      }),
      listMessages: vi.fn().mockResolvedValue({ items: [], page: 0, size: 100, totalElements: 0, totalPages: 0 }),
      createConversation: vi.fn(),
    };
    const webRtc = {
      connectionEvents: NEVER,
      activeConversationId: signal<string | null>(null),
      start: vi.fn(async (onRequest: () => void, onGranted: () => void) => {
        onRequest(); onGranted(); return true;
      }),
      stop: vi.fn(),
    };
    TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [
        { provide: AuthService, useValue: { user: () => ({ name: 'Ana' }), logout: () => of(undefined) } },
        { provide: Router, useValue: { navigate: vi.fn() } },
        { provide: VoiceConversationService, useValue: conversationApi },
        { provide: VoiceWebRTCService, useValue: webRtc },
        { provide: VoiceEventsService, useValue: { events$: NEVER } },
      ],
    });
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    await new Promise(resolve => setTimeout(resolve, 0));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Primeira');
    expect(fixture.componentInstance.selection.selectedConversationId()).toBe(firstId);

    fixture.nativeElement.querySelector('.start-button').click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(webRtc.start).toHaveBeenNthCalledWith(1, expect.any(Function), expect.any(Function), firstId);
    fixture.nativeElement.querySelector('.stop-button').click();
    fixture.detectChanges();

    const conversationButtons = fixture.nativeElement.querySelectorAll('.conversation');
    conversationButtons[1].click();
    await new Promise(resolve => setTimeout(resolve, 0));
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.start-button').click();
    await fixture.whenStable();

    expect(webRtc.start).toHaveBeenNthCalledWith(2, expect.any(Function), expect.any(Function), secondId);
    expect(conversationApi.createConversation).not.toHaveBeenCalled();
  });

  it('blocks voice resume until a restored conversation is validated by the authenticated list', async () => {
    const selectedId = '35a921aa-cc29-4b0a-b17a-1a21b5812001';
    localStorage.setItem('jarvis.selectedConversationId', selectedId);
    let finishList!: (value: { items: unknown[]; page: number; size: number; totalElements: number; totalPages: number }) => void;
    const conversationApi = {
      listConversations: vi.fn(() => new Promise(resolve => { finishList = resolve; })),
      listMessages: vi.fn().mockResolvedValue({ items: [], page: 0, size: 100, totalElements: 0, totalPages: 0 }),
      createConversation: vi.fn(),
    };
    const webRtc = { connectionEvents: NEVER, activeConversationId: signal<string | null>(null), start: vi.fn(), stop: vi.fn() };
    TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [
        { provide: AuthService, useValue: { user: () => ({ name: 'Ana' }), logout: () => of(undefined) } },
        { provide: Router, useValue: { navigate: vi.fn() } },
        { provide: VoiceConversationService, useValue: conversationApi },
        { provide: VoiceWebRTCService, useValue: webRtc },
        { provide: VoiceEventsService, useValue: { events$: NEVER } },
      ],
    });
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('.start-button') as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    button.click();
    expect(webRtc.start).not.toHaveBeenCalled();

    finishList({
      items: [{ id: selectedId, title: 'Validada', status: 'ACTIVE', createdAt: '', updatedAt: '', lastMessageAt: null }],
      page: 0, size: 20, totalElements: 1, totalPages: 1,
    });
    await new Promise(resolve => setTimeout(resolve, 0));
    fixture.detectChanges();
    expect((fixture.nativeElement.querySelector('.start-button') as HTMLButtonElement).disabled).toBe(false);
  });
});
