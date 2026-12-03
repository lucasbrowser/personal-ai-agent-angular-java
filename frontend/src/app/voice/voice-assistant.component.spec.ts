import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Subject } from 'rxjs';
import { VoiceEventsService } from './voice-events.service';
import { VoiceAssistantComponent } from './voice-assistant.component';
import { VoiceWebRTCService } from './voice-webrtc.service';

describe('VoiceAssistantComponent', () => {
  let fixture: ComponentFixture<VoiceAssistantComponent>;
  let component: VoiceAssistantComponent;
  let events: VoiceEventsService;
  let connectionEvents: Subject<'connected' | 'failed'>;
  let start: ReturnType<typeof vi.fn>;
  let stop: ReturnType<typeof vi.fn>;
  let activeConversationId: ReturnType<typeof signal<string | null>>;

  beforeEach(() => {
    connectionEvents = new Subject();
    start = vi.fn(async (onRequest: () => void, onGranted: () => void) => { onRequest(); onGranted(); return true; });
    stop = vi.fn();
    activeConversationId = signal<string | null>(null);
    TestBed.configureTestingModule({
      imports: [VoiceAssistantComponent],
      providers: [
        VoiceEventsService,
        { provide: VoiceWebRTCService, useValue: { connectionEvents, activeConversationId, start, stop } },
      ],
    });
    fixture = TestBed.createComponent(VoiceAssistantComponent);
    component = fixture.componentInstance;
    events = TestBed.inject(VoiceEventsService);
    fixture.detectChanges();
  });

  it('moves through microphone, connection, listening, thinking and speaking states', async () => {
    const startButton = fixture.nativeElement.querySelector('.start-button') as HTMLButtonElement;
    startButton.click();
    expect(component.state()).toBe('CONNECTING');
    await fixture.whenStable();
    expect(component.state()).toBe('LISTENING');

    events.handleMessage(JSON.stringify({ type: 'input_audio_buffer.speech_stopped' }));
    expect(component.state()).toBe('THINKING');
    events.handleMessage(JSON.stringify({ type: 'response.output_audio.delta', delta: 'chunk' }));
    expect(component.state()).toBe('SPEAKING');
    events.handleMessage(JSON.stringify({ type: 'input_audio_buffer.speech_started' }));
    expect(component.state()).toBe('LISTENING');
  });

  it('shows transcripts, allows ending the conversation, and releases the connection', async () => {
    await component.start();
    events.publishTranscript('user', 'Olá');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Você: Olá');

    component.stop();
    fixture.detectChanges();
    expect(stop).toHaveBeenCalled();
    expect(component.state()).toBe('IDLE');
    expect(fixture.nativeElement.querySelector('.start-button')).toBeTruthy();
  });

  it('prevents duplicate starts and reports microphone permission denial', async () => {
    start.mockImplementationOnce((onRequest: () => void) => { onRequest(); return Promise.resolve(true); });
    await component.start();
    await component.start();
    expect(start).toHaveBeenCalledTimes(1);

    start.mockImplementationOnce((onRequest: () => void) => { onRequest(); return Promise.reject(new DOMException('denied', 'NotAllowedError')); });
    component.stop();
    await component.start();
    expect(component.state()).toBe('ERROR');
    expect(component.error()).toContain('Permita o acesso ao microfone');
    expect(stop).toHaveBeenCalled();
  });

  it('cleans up when the data channel or peer connection fails', () => {
    connectionEvents.next('failed');
    expect(component.state()).toBe('ERROR');
    expect(component.error()).toContain('interrompida');
    expect(stop).toHaveBeenCalled();
  });

  it('captures the selected conversation at start and does not change an active attempt when selection changes', async () => {
    const firstId = '35a921aa-cc29-4b0a-b17a-1a21b5812001';
    const secondId = '35a921aa-cc29-4b0a-b17a-1a21b5812002';
    let completeStart!: (started: boolean) => void;
    start.mockImplementationOnce(() => new Promise(resolve => { completeStart = resolve; }));
    fixture.componentRef.setInput('selectedConversationId', firstId);

    const pending = component.start();
    expect(start).toHaveBeenCalledWith(expect.any(Function), expect.any(Function), firstId);
    fixture.componentRef.setInput('selectedConversationId', secondId);
    completeStart(true);
    await pending;

    expect(start).toHaveBeenCalledTimes(1);
    expect(start.mock.calls[0][2]).toBe(firstId);
  });

  it('does not start voice while a restored selection is still being validated', async () => {
    fixture.componentRef.setInput('selectionReady', false);
    fixture.detectChanges();
    expect((fixture.nativeElement.querySelector('.start-button') as HTMLButtonElement).disabled).toBe(true);
    await component.start();
    expect(start).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Validando a conversa selecionada');
  });

  it('shows the session conversation even after selecting a different conversation for the next session', () => {
    const sessionId = '35a921aa-cc29-4b0a-b17a-1a21b5812001';
    fixture.componentRef.setInput('selectedConversationId', sessionId);
    activeConversationId.set(sessionId);
    fixture.detectChanges();

    fixture.componentRef.setInput('selectedConversationId', '35a921aa-cc29-4b0a-b17a-1a21b5812002');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(`vinculada à conversa ${sessionId}`);
    expect(fixture.nativeElement.textContent).toContain('A seleção do histórico vale para a próxima sessão');
  });
});
