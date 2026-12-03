import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { NEVER, of } from 'rxjs';
import { AuthService } from './auth/auth.service';
import { HomeComponent } from './home.component';
import { VoiceEventsService } from './voice/voice-events.service';
import { VoiceWebRTCService } from './voice/voice-webrtc.service';
import { VoiceConversationService } from './voice/voice-conversation.service';

describe('HomeComponent history integration', () => {
  it('loads history without creating a conversation or starting the microphone', async () => {
    const conversationApi = {
      listConversations: vi.fn().mockResolvedValue({ items: [], page: 0, size: 20, totalElements: 0, totalPages: 0 }),
      listMessages: vi.fn(),
      createConversation: vi.fn(),
    };
    const webRtc = { connectionEvents: NEVER, start: vi.fn(), stop: vi.fn() };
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
});
