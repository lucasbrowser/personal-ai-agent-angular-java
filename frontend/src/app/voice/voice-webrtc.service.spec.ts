import { TestBed } from '@angular/core/testing';
import { VoiceBrowserAdapter } from './voice-browser.adapter';
import { PreparedVoiceTurn, VoiceConversationService } from './voice-conversation.service';
import { VoiceEventsService } from './voice-events.service';
import { VoiceSessionService } from './voice-session.service';
import { VoiceWebRTCService } from './voice-webrtc.service';

describe('VoiceWebRTCService', () => {
  let service: VoiceWebRTCService;
  let adapter: any;
  let sessions: any;
  let conversations: any;
  let events: VoiceEventsService;
  let peer: RTCPeerConnection;
  let channel: RTCDataChannel;
  let stream: MediaStream;
  let track: MediaStreamTrack;
  let audio: HTMLAudioElement;

  beforeEach(() => {
    track = { stop: vi.fn() } as unknown as MediaStreamTrack;
    stream = { getTracks: () => [track], getAudioTracks: () => [track] } as unknown as MediaStream;
    channel = { readyState: 'open', close: vi.fn(), send: vi.fn(), onopen: null, onmessage: null, onerror: null } as unknown as RTCDataChannel;
    const peerMock: any = {
      connectionState: 'new', signalingState: 'stable', localDescription: { type: 'offer', sdp: 'offer-sdp' },
      addTrack: vi.fn(), createDataChannel: vi.fn().mockReturnValue(channel),
      createOffer: vi.fn().mockResolvedValue({ type: 'offer', sdp: 'offer-sdp' }),
      setLocalDescription: vi.fn().mockResolvedValue(undefined), setRemoteDescription: vi.fn().mockResolvedValue(undefined),
      close: vi.fn(), ontrack: null, onconnectionstatechange: null,
    };
    peer = peerMock as RTCPeerConnection;
    audio = document.createElement('audio');
    vi.spyOn(audio, 'play').mockResolvedValue(undefined);
    vi.spyOn(audio, 'pause').mockImplementation(() => undefined);
    adapter = {
      createPeerConnection: vi.fn().mockReturnValue(peer), getMicrophone: vi.fn().mockResolvedValue(stream),
      createAudioElement: vi.fn().mockReturnValue(audio), requestAnswer: vi.fn().mockResolvedValue('answer-sdp'),
    } as unknown as VoiceBrowserAdapter;
    sessions = {
      createSession: vi.fn().mockResolvedValue({ clientSecret: 'ek_ephemeral', expiresAt: 9_999_999_999, sessionId: 'sess-1', model: 'model' }),
    } as unknown as VoiceSessionService;
    conversations = {
      createConversation: vi.fn().mockResolvedValue('conversation-1'),
      prepareTurn: vi.fn().mockResolvedValue(preparedTurn()),
      persistAssistantTranscript: vi.fn().mockImplementation(async (_id: string, content: string, externalEventId: string) => ({
        id: 'assistant-message-1', role: 'ASSISTANT', content, externalEventId,
      })),
    } as unknown as VoiceConversationService;
    TestBed.configureTestingModule({ providers: [VoiceWebRTCService, VoiceEventsService,
      { provide: VoiceBrowserAdapter, useValue: adapter },
      { provide: VoiceSessionService, useValue: sessions },
      { provide: VoiceConversationService, useValue: conversations }] });
    service = TestBed.inject(VoiceWebRTCService);
    events = TestBed.inject(VoiceEventsService);
  });

  afterEach(() => { service.stop(); vi.useRealTimers(); });

  it('requests the microphone before obtaining a session and establishes WebRTC with the ephemeral key', async () => {
    const requestMicrophone = vi.fn();
    const microphoneGranted = vi.fn();
    const states: string[] = [];
    service.connectionEvents.subscribe(state => states.push(state));
    await service.start(requestMicrophone, microphoneGranted);

    expect(requestMicrophone.mock.invocationCallOrder[0]).toBeLessThan(adapter.getMicrophone.mock.invocationCallOrder[0]);
    expect(adapter.getMicrophone.mock.invocationCallOrder[0]).toBeLessThan(conversations.createConversation.mock.invocationCallOrder[0]);
    expect(conversations.createConversation.mock.invocationCallOrder[0]).toBeLessThan(sessions.createSession.mock.invocationCallOrder[0]);
    expect(sessions.createSession).toHaveBeenCalledWith('conversation-1');
    expect(sessions.createSession.mock.invocationCallOrder[0]).toBeLessThan(adapter.createPeerConnection.mock.invocationCallOrder[0]);
    expect(microphoneGranted).toHaveBeenCalled();
    expect(peer.addTrack).toHaveBeenCalledWith(track, stream);
    expect(adapter.requestAnswer).toHaveBeenCalledWith('offer-sdp', 'ek_ephemeral');
    expect(peer.setRemoteDescription).toHaveBeenCalledWith({ type: 'answer', sdp: 'answer-sdp' });
    expect(document.body.contains(audio)).toBe(true);
    channel.onopen?.(new Event('open'));
    expect(states).toEqual(['connected']);
  });

  it('reuses a selected conversation and creates a new Realtime session without creating a conversation', async () => {
    const selectedId = '35a921aa-cc29-4b0a-b17a-1a21b5812001';
    await expect(service.start(() => undefined, () => undefined, selectedId)).resolves.toBe(true);

    expect(conversations.createConversation).not.toHaveBeenCalled();
    expect(sessions.createSession).toHaveBeenCalledTimes(1);
    expect(sessions.createSession).toHaveBeenCalledWith(selectedId);
  });

  it('starts another Realtime session for the same conversation after stop', async () => {
    const selectedId = '35a921aa-cc29-4b0a-b17a-1a21b5812001';
    sessions.createSession
      .mockResolvedValueOnce({ clientSecret: 'ek_first', expiresAt: 9_999_999_999, sessionId: 'session-first', model: 'model' })
      .mockResolvedValueOnce({ clientSecret: 'ek_second', expiresAt: 9_999_999_999, sessionId: 'session-second', model: 'model' });
    await service.start(() => undefined, () => undefined, selectedId);
    service.stop();

    await expect(service.start(() => undefined, () => undefined, selectedId)).resolves.toBe(true);

    expect(conversations.createConversation).not.toHaveBeenCalled();
    expect(sessions.createSession).toHaveBeenNthCalledWith(1, selectedId);
    expect(sessions.createSession).toHaveBeenNthCalledWith(2, selectedId);
    expect(adapter.requestAnswer).toHaveBeenNthCalledWith(1, 'offer-sdp', 'ek_first');
    expect(adapter.requestAnswer).toHaveBeenNthCalledWith(2, 'offer-sdp', 'ek_second');
  });

  it('persists only completed assistant responses and publishes them after backend confirmation', async () => {
    const selectedId = '35a921aa-cc29-4b0a-b17a-1a21b5812001';
    await service.start(() => undefined, () => undefined, selectedId);
    let confirmPersistence!: (value: { id: string; role: 'ASSISTANT'; content: string; externalEventId: string }) => void;
    conversations.persistAssistantTranscript.mockImplementation(() => new Promise(resolve => { confirmPersistence = resolve; }));
    const displayed: string[] = [];
    events.events$.subscribe(event => { if (event.kind === 'transcript') displayed.push(event.text); });
    events.handleMessage(JSON.stringify({ event_id: 'done', type: 'response.done', response: { id: 'r1', status: 'completed' } }));
    events.handleMessage(JSON.stringify({ event_id: 'transcript', type: 'response.output_audio_transcript.done',
      response_id: 'r1', item_id: 'a1', content_index: 0, transcript: 'Answer' }));
    await Promise.resolve();
    expect(conversations.persistAssistantTranscript).toHaveBeenCalledWith(
      selectedId, 'Answer', 'realtime:assistant:r1:a1:0');
    expect(displayed).toEqual([]);
    confirmPersistence({ id: 'assistant-message-1', role: 'ASSISTANT', content: 'Answer',
      externalEventId: 'realtime:assistant:r1:a1:0' });
    await Promise.resolve();
    expect(displayed).toEqual(['Answer']);
    expect(conversations.createConversation).not.toHaveBeenCalled();

    events.handleMessage(JSON.stringify({ event_id: 'cancel-done', type: 'response.done',
      response: { id: 'r2', status: 'cancelled' } }));
    events.handleMessage(JSON.stringify({ event_id: 'cancel-transcript', type: 'response.output_audio_transcript.done',
      response_id: 'r2', item_id: 'a2', content_index: 0, transcript: 'Partial' }));
    expect(conversations.persistAssistantTranscript).toHaveBeenCalledTimes(1);
  });

  it('keeps the active conversation fixed when the UI selection changes during the session', async () => {
    const sessionConversation = '35a921aa-cc29-4b0a-b17a-1a21b5812001';
    await service.start(() => undefined, () => undefined, sessionConversation);
    expect(service.activeConversationId()).toBe(sessionConversation);

    const laterVisualSelection = '35a921aa-cc29-4b0a-b17a-1a21b5812002';
    expect(laterVisualSelection).not.toBe(service.activeConversationId());
    events.handleMessage(JSON.stringify({ event_id: 'done-stable-id', type: 'response.done',
      response: { id: 'r-stable', status: 'completed' } }));
    events.handleMessage(JSON.stringify({ event_id: 'transcript-stable-id', type: 'response.output_audio_transcript.done',
      response_id: 'r-stable', item_id: 'a-stable', content_index: 0, transcript: 'Saved to original' }));
    await vi.waitFor(() => expect(conversations.persistAssistantTranscript).toHaveBeenCalled());

    expect(conversations.persistAssistantTranscript).toHaveBeenCalledWith(
      sessionConversation, 'Saved to original', 'realtime:assistant:r-stable:a-stable:0');
    expect(service.activeConversationId()).toBe(sessionConversation);
  });

  it('persists user and assistant turns to the conversation captured by each consecutive session', async () => {
    const conversationA = '35a921aa-cc29-4b0a-b17a-1a21b5812001';
    const conversationB = '35a921aa-cc29-4b0a-b17a-1a21b5812002';
    conversations.prepareTurn.mockImplementation((_id: string, content: string, eventId: string) =>
      Promise.resolve(preparedTurn(eventId, content)));

    await service.start(() => undefined, () => undefined, conversationA);
    emitTurn('turn-a', 'Question A', 'event-a', 10);
    await vi.waitFor(() => expect(conversations.prepareTurn).toHaveBeenCalledTimes(1));
    events.handleMessage(JSON.stringify({ event_id: 'response-done-a', type: 'response.done',
      response: { id: 'response-a', status: 'completed' } }));
    events.handleMessage(JSON.stringify({ event_id: 'assistant-transcript-a', type: 'response.output_audio_transcript.done',
      response_id: 'response-a', item_id: 'assistant-a', content_index: 0, transcript: 'Answer A' }));
    await vi.waitFor(() => expect(conversations.persistAssistantTranscript).toHaveBeenCalledTimes(1));
    service.stop();

    await service.start(() => undefined, () => undefined, conversationB);
    emitTurn('turn-b', 'Question B', 'event-b', 20);
    await vi.waitFor(() => expect(conversations.prepareTurn).toHaveBeenCalledTimes(2));
    events.handleMessage(JSON.stringify({ event_id: 'response-done-b', type: 'response.done',
      response: { id: 'response-b', status: 'completed' } }));
    events.handleMessage(JSON.stringify({ event_id: 'assistant-transcript-b', type: 'response.output_audio_transcript.done',
      response_id: 'response-b', item_id: 'assistant-b', content_index: 0, transcript: 'Answer B' }));
    await vi.waitFor(() => expect(conversations.persistAssistantTranscript).toHaveBeenCalledTimes(2));

    expect(conversations.prepareTurn).toHaveBeenNthCalledWith(1, conversationA, 'Question A', 'event-a');
    expect(conversations.prepareTurn).toHaveBeenNthCalledWith(2, conversationB, 'Question B', 'event-b');
    expect(conversations.persistAssistantTranscript).toHaveBeenNthCalledWith(
      1, conversationA, 'Answer A', 'realtime:assistant:response-a:assistant-a:0');
    expect(conversations.persistAssistantTranscript).toHaveBeenNthCalledWith(
      2, conversationB, 'Answer B', 'realtime:assistant:response-b:assistant-b:0');
    expect(service.activeConversationId()).toBe(conversationB);
  });

  it('does not let an old context failure poison a new session', async () => {
    const firstConversation = '35a921aa-cc29-4b0a-b17a-1a21b5812001';
    const secondConversation = '35a921aa-cc29-4b0a-b17a-1a21b5812002';
    conversations.prepareTurn.mockImplementation((_id: string, content: string, eventId: string) =>
      Promise.resolve(preparedTurn(eventId, content)));
    await service.start(() => undefined, () => undefined, firstConversation);
    emitTurn('old-context-item', 'Old turn', 'old-context-final', 10);
    await vi.waitFor(() => expect(conversations.prepareTurn).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(channel.send).toHaveBeenCalledTimes(1));

    service.stop();
    const nextStart = service.start(() => undefined, () => undefined, secondConversation);
    await expect(nextStart).resolves.toBe(true);
    (channel.send as ReturnType<typeof vi.fn>).mockClear();
    emitTurn('new-context-item', 'New turn', 'new-context-final', 20);
    await vi.waitFor(() => expect(channel.send).toHaveBeenCalledTimes(1));

    expect(JSON.parse((channel.send as ReturnType<typeof vi.fn>).mock.calls[0][0]).type)
      .toBe('conversation.item.create');
    expect(conversations.prepareTurn).toHaveBeenNthCalledWith(2, secondConversation, 'New turn', 'new-context-final');
  });

  it('does not let an old response finally clear the current session response id', async () => {
    await service.start(() => undefined);
    const oldEpoch = (service as any).sessionEpoch as number;
    const oldRequest = (service as any).requestResponse(oldEpoch) as Promise<void>;
    await vi.waitFor(() => expect(channel.send).toHaveBeenCalledTimes(1));
    const oldPending = (service as any).pendingResponse as { resolve: () => void };

    (service as any).sessionEpoch = oldEpoch + 1;
    (service as any).activeResponseId = 'response-from-current-session';
    oldPending.resolve();
    await oldRequest;

    expect((service as any).activeResponseId).toBe('response-from-current-session');
  });

  it('stops microphone tracks and aborts when stop occurs while microphone permission is pending', async () => {
    let grantMicrophone!: (value: MediaStream) => void;
    adapter.getMicrophone.mockImplementationOnce(() => new Promise(resolve => { grantMicrophone = resolve; }));
    const starting = service.start(() => undefined);
    service.stop();
    grantMicrophone(stream);

    await expect(starting).resolves.toBe(false);
    expect(track.stop).toHaveBeenCalled();
    expect(conversations.createConversation).not.toHaveBeenCalled();
    expect(sessions.createSession).not.toHaveBeenCalled();
    expect(adapter.createPeerConnection).not.toHaveBeenCalled();
  });

  it('stops a microphone returned by session A without disturbing session B', async () => {
    const microphoneA = deferred<MediaStream>();
    let microphoneARequested!: () => void;
    const requested = new Promise<void>(resolve => { microphoneARequested = resolve; });
    const createTrack = () => {
      let readyState: MediaStreamTrackState = 'live';
      const stop = vi.fn(() => { readyState = 'ended'; });
      return { stop, get readyState() { return readyState; } } as unknown as MediaStreamTrack;
    };
    const trackA1 = createTrack();
    const trackA2 = createTrack();
    const streamA = {
      getTracks: () => [trackA1, trackA2],
      getAudioTracks: () => [trackA1, trackA2],
    } as unknown as MediaStream;
    const trackB = createTrack();
    const streamB = {
      getTracks: () => [trackB],
      getAudioTracks: () => [trackB],
    } as unknown as MediaStream;
    adapter.getMicrophone
      .mockImplementationOnce(() => { microphoneARequested(); return microphoneA.promise; })
      .mockResolvedValueOnce(streamB);

    const sessionA = service.start(() => undefined, () => undefined, '35a921aa-cc29-4b0a-b17a-1a21b5812001');
    await requested;
    service.stop();
    const sessionBId = '35a921aa-cc29-4b0a-b17a-1a21b5812002';
    await expect(service.start(() => undefined, () => undefined, sessionBId)).resolves.toBe(true);
    expect(service.activeConversationId()).toBe(sessionBId);
    expect((service as any).microphone).toBe(streamB);
    expect((service as any).peer).toBe(peer);
    expect((service as any).dataChannel).toBe(channel);
    expect(trackB.readyState).toBe('live');
    expect(peer.close).not.toHaveBeenCalled();
    expect(channel.close).not.toHaveBeenCalled();
    expect(peer.addTrack).toHaveBeenCalledTimes(1);
    expect(peer.addTrack).toHaveBeenCalledWith(trackB, streamB);
    expect(adapter.createPeerConnection).toHaveBeenCalledTimes(1);
    expect(peer.createDataChannel).toHaveBeenCalledTimes(1);
    expect(adapter.requestAnswer).toHaveBeenCalledTimes(1);
    expect(adapter.requestAnswer).toHaveBeenCalledWith('offer-sdp', 'ek_ephemeral');
    expect(sessions.createSession).toHaveBeenCalledTimes(1);
    expect(sessions.createSession).toHaveBeenCalledWith(sessionBId);
    const connectionStates: string[] = [];
    const connectionSubscription = service.connectionEvents.subscribe(state => connectionStates.push(state));
    channel.onopen?.(new Event('open'));
    expect(connectionStates).toEqual(['connected']);

    microphoneA.resolve(streamA);
    await expect(sessionA).resolves.toBe(false);
    expect(connectionStates).toEqual(['connected']);
    connectionSubscription.unsubscribe();

    for (const trackA of [trackA1, trackA2]) {
      expect(trackA.stop).toHaveBeenCalledTimes(1);
      expect(trackA.readyState).toBe('ended');
    }
    expect(service.activeConversationId()).toBe(sessionBId);
    expect((service as any).microphone).toBe(streamB);
    expect(trackB.readyState).toBe('live');
    expect(peer.addTrack).not.toHaveBeenCalledWith(trackA1, streamA);
    expect(peer.addTrack).not.toHaveBeenCalledWith(trackA2, streamA);
    expect(peer.close).not.toHaveBeenCalled();
    expect(channel.close).not.toHaveBeenCalled();
    expect(adapter.createPeerConnection).toHaveBeenCalledTimes(1);
    expect(peer.createDataChannel).toHaveBeenCalledTimes(1);
    expect(adapter.requestAnswer).toHaveBeenCalledTimes(1);
    expect(conversations.createConversation).not.toHaveBeenCalled();
    expect(conversations.prepareTurn).not.toHaveBeenCalled();
    expect(conversations.persistAssistantTranscript).not.toHaveBeenCalled();
    expect(channel.send).not.toHaveBeenCalled();
  });

  it('aborts after stop while the backend is creating a session', async () => {
    let finishSession!: (value: { clientSecret: string; expiresAt: number; sessionId: string; model: string }) => void;
    sessions.createSession.mockImplementationOnce(() => new Promise(resolve => { finishSession = resolve; }));
    const selectedId = '35a921aa-cc29-4b0a-b17a-1a21b5812001';
    const starting = service.start(() => undefined, () => undefined, selectedId);
    await Promise.resolve();
    expect(sessions.createSession).toHaveBeenCalledWith(selectedId);

    service.stop();
    finishSession({ clientSecret: 'ek_ephemeral', expiresAt: 9_999_999_999, sessionId: 'old-session', model: 'model' });

    await expect(starting).resolves.toBe(false);
    expect(adapter.createPeerConnection).not.toHaveBeenCalled();
    expect(track.stop).toHaveBeenCalled();
  });

  it('does not let an earlier conversation creation continue over a newer attempt', async () => {
    let finishConversation!: (id: string) => void;
    conversations.createConversation.mockImplementationOnce(() => new Promise(resolve => { finishConversation = resolve; }));
    const olderAttempt = service.start(() => undefined);
    await vi.waitFor(() => expect(conversations.createConversation).toHaveBeenCalledTimes(1));
    service.stop();

    const selectedId = '35a921aa-cc29-4b0a-b17a-1a21b5812002';
    await expect(service.start(() => undefined, () => undefined, selectedId)).resolves.toBe(true);
    finishConversation('stale-conversation');

    await expect(olderAttempt).resolves.toBe(false);
    expect(sessions.createSession).toHaveBeenCalledTimes(1);
    expect(sessions.createSession).toHaveBeenCalledWith(selectedId);
  });

  it('does not complete WebRTC negotiation after stop while waiting for the SDP answer', async () => {
    let finishAnswer!: (answer: string) => void;
    adapter.requestAnswer.mockImplementationOnce(() => new Promise(resolve => { finishAnswer = resolve; }));
    const starting = service.start(() => undefined, () => undefined, '35a921aa-cc29-4b0a-b17a-1a21b5812001');
    await vi.waitFor(() => expect(adapter.requestAnswer).toHaveBeenCalled());
    service.stop();
    finishAnswer('stale-answer');

    await expect(starting).resolves.toBe(false);
    expect(peer.setRemoteDescription).not.toHaveBeenCalled();
  });

  it('releases WebRTC resources and ignores a late createOffer result after cancellation', async () => {
    const offer = deferred<RTCSessionDescriptionInit>();
    let offerReached!: () => void;
    const reached = new Promise<void>(resolve => { offerReached = resolve; });
    (peer.createOffer as ReturnType<typeof vi.fn>).mockImplementation(() => {
      offerReached();
      return offer.promise;
    });
    const starting = service.start(() => undefined, () => undefined, '35a921aa-cc29-4b0a-b17a-1a21b5812001');
    await reached;

    service.stop();
    offer.resolve({ type: 'offer', sdp: 'late-offer' });
    await expect(starting).resolves.toBe(false);

    expect(track.stop).toHaveBeenCalled();
    expect(channel.close).toHaveBeenCalled();
    expect(peer.close).toHaveBeenCalled();
    expect(peer.setLocalDescription).not.toHaveBeenCalled();
    expect(adapter.requestAnswer).not.toHaveBeenCalled();
    expect(channel.send).not.toHaveBeenCalled();
    expect(conversations.prepareTurn).not.toHaveBeenCalled();
    expect(conversations.persistAssistantTranscript).not.toHaveBeenCalled();
    expect(service.activeConversationId()).toBeNull();
  });

  it('releases WebRTC resources and ignores a late setLocalDescription result after cancellation', async () => {
    const localDescription = deferred<void>();
    let localDescriptionReached!: () => void;
    const reached = new Promise<void>(resolve => { localDescriptionReached = resolve; });
    (peer.setLocalDescription as ReturnType<typeof vi.fn>).mockImplementation(() => {
      localDescriptionReached();
      return localDescription.promise;
    });
    const starting = service.start(() => undefined, () => undefined, '35a921aa-cc29-4b0a-b17a-1a21b5812001');
    await reached;

    service.stop();
    localDescription.resolve(undefined);
    await expect(starting).resolves.toBe(false);

    expect(track.stop).toHaveBeenCalled();
    expect(channel.close).toHaveBeenCalled();
    expect(peer.close).toHaveBeenCalled();
    expect(adapter.requestAnswer).not.toHaveBeenCalled();
    expect(channel.send).not.toHaveBeenCalled();
    expect(conversations.prepareTurn).not.toHaveBeenCalled();
    expect(service.activeConversationId()).toBeNull();
  });

  it('closes the peer and channel when cancellation occurs during setRemoteDescription', async () => {
    const remoteDescription = deferred<void>();
    let remoteDescriptionReached!: () => void;
    const reached = new Promise<void>(resolve => { remoteDescriptionReached = resolve; });
    (peer.setRemoteDescription as ReturnType<typeof vi.fn>).mockImplementation(() => {
      remoteDescriptionReached();
      return remoteDescription.promise;
    });
    const starting = service.start(() => undefined, () => undefined, '35a921aa-cc29-4b0a-b17a-1a21b5812001');
    await reached;

    service.stop();
    remoteDescription.resolve(undefined);
    await expect(starting).resolves.toBe(false);

    expect(track.stop).toHaveBeenCalled();
    expect(channel.close).toHaveBeenCalled();
    expect(peer.close).toHaveBeenCalled();
    expect(channel.send).not.toHaveBeenCalled();
    expect(conversations.prepareTurn).not.toHaveBeenCalled();
    expect(conversations.persistAssistantTranscript).not.toHaveBeenCalled();
  });

  it('ignores messages delivered by an event callback from an earlier voice session', async () => {
    const staleConversationId = '35a921aa-cc29-4b0a-b17a-1a21b5812001';
    await service.start(() => undefined, () => undefined, staleConversationId);
    const oldOnMessage = channel.onmessage;
    const oldOnOpen = channel.onopen;
    const oldOnError = channel.onerror;
    const oldConnectionStateChange = peer.onconnectionstatechange;
    service.stop();
    const currentConversationId = '35a921aa-cc29-4b0a-b17a-1a21b5812002';
    await service.start(() => undefined, () => undefined, currentConversationId);
    const connectionEvents: string[] = [];
    service.connectionEvents.subscribe(event => connectionEvents.push(event));
    const publishedEvents: unknown[] = [];
    events.events$.subscribe(event => publishedEvents.push(event));

    oldOnOpen?.call(channel, new Event('open'));
    oldOnError?.call(channel, { error: new Error('late failure') } as unknown as RTCErrorEvent);
    oldConnectionStateChange?.call(peer, new Event('connectionstatechange'));
    oldOnMessage?.call(channel, { data: JSON.stringify({ event_id: 'stale-final', type: 'conversation.item.input_audio_transcription.completed',
      item_id: 'stale-item', transcript: 'stale transcript' }) } as MessageEvent);
    oldOnMessage?.call(channel, { data: JSON.stringify({ event_id: 'stale-commit', type: 'input_audio_buffer.committed',
      item_id: 'stale-item' }) } as MessageEvent);
    oldOnMessage?.call(channel, { data: JSON.stringify({ event_id: 'stale-response', type: 'response.done',
      response: { id: 'stale-response-id', status: 'completed' } }) } as MessageEvent);
    oldOnMessage?.call(channel, { data: JSON.stringify({ event_id: 'stale-assistant', type: 'response.output_audio_transcript.done',
      response_id: 'stale-response-id', item_id: 'stale-assistant-item', content_index: 0, transcript: 'stale answer' }) } as MessageEvent);
    await Promise.resolve();

    expect(connectionEvents).toEqual([]);
    expect(conversations.prepareTurn).not.toHaveBeenCalled();
    expect(conversations.persistAssistantTranscript).not.toHaveBeenCalled();
    expect(publishedEvents).toEqual([]);
    expect(service.activeConversationId()).toBe(currentConversationId);
  });

  it('prevents duplicate connections and releases every resource on stop', async () => {
    await service.start(() => undefined);
    await expect(service.start(() => undefined)).rejects.toThrow(/ativa/);
    service.stop();

    expect(track.stop).toHaveBeenCalled();
    expect(channel.close).toHaveBeenCalled();
    expect(peer.close).toHaveBeenCalled();
    expect(document.body.contains(audio)).toBe(false);
    expect(peer.ontrack).toBeNull();
    expect(channel.onmessage).toBeNull();
  });

  it('cleans up when microphone permission is denied before requesting a session', async () => {
    adapter.getMicrophone.mockRejectedValue(new DOMException('denied', 'NotAllowedError'));
    await expect(service.start(() => undefined)).rejects.toThrow('denied');
    expect(sessions.createSession).not.toHaveBeenCalled();
    expect(track.stop).not.toHaveBeenCalled();
  });

  it('cleans up after a provider connection failure', async () => {
    adapter.requestAnswer.mockRejectedValue(new Error('offline'));
    await expect(service.start(() => undefined)).rejects.toThrow('offline');
    expect(track.stop).toHaveBeenCalled();
    expect(peer.close).toHaveBeenCalled();
  });

  it('waits for persisted user transcript, then context acknowledgement, before one response.create', async () => {
    let resolvePersistence!: (value: PreparedVoiceTurn) => void;
    conversations.prepareTurn.mockImplementation(() => new Promise(resolve => { resolvePersistence = resolve; }));
    const selectedId = '35a921aa-cc29-4b0a-b17a-1a21b5812001';
    await service.start(() => undefined, () => undefined, selectedId);

    // Transcription can precede the VAD stop event; buffer it until the item is committed.
    channel.onmessage?.({ data: JSON.stringify({ event_id: 'user-final-event', type: 'conversation.item.input_audio_transcription.completed', item_id: 'item-user-1', transcript: 'What time is it?' }) } as MessageEvent);
    expect(conversations.prepareTurn).not.toHaveBeenCalled();
    channel.onmessage?.({ data: JSON.stringify({ event_id: 'user-stop-event', type: 'input_audio_buffer.speech_stopped', item_id: 'item-user-1', audio_end_ms: 1200 }) } as MessageEvent);
    expect(conversations.prepareTurn).toHaveBeenCalledWith(selectedId, 'What time is it?', 'user-final-event');
    expect(channel.send).not.toHaveBeenCalled();

    const persisted = preparedTurn();
    resolvePersistence({ ...persisted, recentMessages: [
      { id: 'old-user', role: 'USER', content: 'previous turn', createdAt: '2026-01-01T00:00:00Z' },
      { id: 'old-assistant', role: 'ASSISTANT', content: 'previous answer', createdAt: '2026-01-01T00:00:01Z' },
      { id: 'current-message', role: 'USER', content: 'What time is it?', createdAt: '2026-01-01T00:00:02Z' },
    ] });
    await vi.waitFor(() => expect(channel.send).toHaveBeenCalledTimes(1));
    const contextEvent = JSON.parse((channel.send as ReturnType<typeof vi.fn>).mock.calls[0][0]);
    expect(contextEvent).toMatchObject({ type: 'conversation.item.create', previous_item_id: 'root', item: { type: 'message', role: 'user' } });
    expect(contextEvent.item.content[0].text).toContain('previous turn');
    expect(contextEvent.item.content[0].text).not.toContain('What time is it?');
    const contextPayload = JSON.parse(contextEvent.item.content[0].text.slice(contextEvent.item.content[0].text.indexOf('{')));
    expect(contextPayload.historicalMessages).toEqual([
      { role: 'USER', content: 'previous turn' },
      { role: 'ASSISTANT', content: 'previous answer' },
    ]);
    expect(contextPayload.relevantMemories).toEqual([{ category: 'PREFERENCE', content: 'short answers' }]);

    channel.onmessage?.({ data: JSON.stringify({ event_id: 'context-ack', type: 'conversation.item.added', previous_item_id: null, item: { id: contextEvent.item.id, type: 'message', role: 'user' } }) } as MessageEvent);
    await vi.waitFor(() => expect(channel.send).toHaveBeenCalledTimes(2));
    expect(JSON.parse((channel.send as ReturnType<typeof vi.fn>).mock.calls[1][0])).toMatchObject({ type: 'response.create' });
    channel.onmessage?.({ data: JSON.stringify({ event_id: 'duplicate-context-ack', type: 'conversation.item.added',
      previous_item_id: null, item: { id: contextEvent.item.id, type: 'message', role: 'system' } }) } as MessageEvent);

    // Duplicate completion does not write twice or request a second response.
    channel.onmessage?.({ data: JSON.stringify({ event_id: 'user-final-event', type: 'conversation.item.input_audio_transcription.completed', item_id: 'item-user-1', transcript: 'What time is it?' }) } as MessageEvent);
    expect(conversations.prepareTurn).toHaveBeenCalledTimes(1);
    expect(channel.send).toHaveBeenCalledTimes(2);
    channel.onmessage?.({ data: JSON.stringify({ event_id: 'response-end', type: 'response.done', response: { id: 'response-1', status: 'completed' } }) } as MessageEvent);
  });

  it('bootstraps context once, then only persists the next turn and requests one response', async () => {
    conversations.prepareTurn.mockImplementation((_id: string, content: string, eventId: string) =>
      Promise.resolve(preparedTurn(eventId, content)));
    await service.start(() => undefined);
    emitTurn('item-first', 'First question', 'final-first', 10);
    await vi.waitFor(() => expect(channel.send).toHaveBeenCalledTimes(1));
    const context = JSON.parse((channel.send as ReturnType<typeof vi.fn>).mock.calls[0][0]);
    channel.onmessage?.({ data: JSON.stringify({ event_id: 'ack-first', type: 'conversation.item.added',
      previous_item_id: null, item: { id: context.item.id, type: 'message', role: 'user' } }) } as MessageEvent);
    await vi.waitFor(() => expect(channel.send).toHaveBeenCalledTimes(2));
    channel.onmessage?.({ data: JSON.stringify({ event_id: 'response-first', type: 'response.done',
      response: { id: 'r-first', status: 'completed' } }) } as MessageEvent);

    emitTurn('item-second', 'Second question', 'final-second', 20);
    await vi.waitFor(() => expect(channel.send).toHaveBeenCalledTimes(3));
    expect(JSON.parse((channel.send as ReturnType<typeof vi.fn>).mock.calls[1][0]).type).toBe('response.create');
    expect(JSON.parse((channel.send as ReturnType<typeof vi.fn>).mock.calls[2][0]).type).toBe('response.create');
    expect(channel.send).toHaveBeenCalledTimes(3);
    expect(conversations.prepareTurn).toHaveBeenCalledTimes(2);
    expect(conversations.prepareTurn).toHaveBeenNthCalledWith(2, 'conversation-1', 'Second question', 'final-second');
  });

  it('marks an empty first context initialized and does not inject later history or memories', async () => {
    conversations.prepareTurn.mockImplementation((_id: string, content: string, eventId: string) =>
      Promise.resolve({ ...preparedTurn(eventId, content), recentMessages: [], activeMemories: [] }));
    await service.start(() => undefined);
    emitTurn('item-empty-first', 'First', 'empty-first', 10);
    await vi.waitFor(() => expect(channel.send).toHaveBeenCalledTimes(1));
    expect(JSON.parse((channel.send as ReturnType<typeof vi.fn>).mock.calls[0][0]).type).toBe('response.create');
    channel.onmessage?.({ data: JSON.stringify({ event_id: 'response-empty', type: 'response.done',
      response: { id: 'r-empty', status: 'completed' } }) } as MessageEvent);
    conversations.prepareTurn.mockImplementation((_id: string, content: string, eventId: string) =>
      Promise.resolve(preparedTurn(eventId, content)));
    emitTurn('item-empty-second', 'Second', 'empty-second', 20);
    await vi.waitFor(() => expect(channel.send).toHaveBeenCalledTimes(2));
    expect(JSON.parse((channel.send as ReturnType<typeof vi.fn>).mock.calls[1][0]).type).toBe('response.create');
  });

  it('keeps the serialized context within the server character budget while preserving retained order', async () => {
    const prepared = preparedTurn('budget-final', 'What time is it?');
    conversations.prepareTurn.mockResolvedValue({ ...prepared, contextBudget: {
      ...prepared.contextBudget, maxCharacters: 500,
    }, recentMessages: [
      { id: 'history-1', role: 'USER', content: 'A'.repeat(120), createdAt: '2026-01-01T00:00:00Z' },
      { id: 'history-2', role: 'ASSISTANT', content: 'B'.repeat(120), createdAt: '2026-01-01T00:00:01Z' },
      { id: 'history-3', role: 'USER', content: 'C'.repeat(80), createdAt: '2026-01-01T00:00:02Z' },
      { id: 'current-message', role: 'USER', content: 'What time is it?', createdAt: '2026-01-01T00:00:03Z' },
    ], activeMemories: [{ id: 'memory-1', category: 'PREFERENCE', content: 'D'.repeat(60), confidence: 0.9 }] });
    await service.start(() => undefined);
    emitTurn('item-budget', 'What time is it?', 'budget-final', 10);
    await vi.waitFor(() => expect(channel.send).toHaveBeenCalledTimes(1));
    const create = JSON.parse((channel.send as ReturnType<typeof vi.fn>).mock.calls[0][0]);
    const text = create.item.content[0].text as string;
    expect(text.length).toBeLessThanOrEqual(500);
    const payload = JSON.parse(text.slice(text.indexOf('{')));
    expect(payload.historicalMessages.at(-1)).toEqual({ role: 'USER', content: 'C'.repeat(80) });
    expect(payload.historicalMessages).not.toContainEqual({ role: 'USER', content: 'What time is it?' });
  });

  it('recovers a lost context acknowledgement by retrieving the stable item id without resending create', async () => {
    vi.useFakeTimers();
    conversations.prepareTurn.mockImplementation((_id: string, content: string, eventId: string) =>
      Promise.resolve(preparedTurn(eventId, content)));
    await service.start(() => undefined);
    emitTurn('item-timeout', 'Hello', 'final-timeout', 10);
    await vi.advanceTimersByTimeAsync(8_000);
    await Promise.resolve();
    expect(channel.send).toHaveBeenCalledTimes(2);
    const create = JSON.parse((channel.send as ReturnType<typeof vi.fn>).mock.calls[0][0]);
    const retrieve = JSON.parse((channel.send as ReturnType<typeof vi.fn>).mock.calls[1][0]);
    expect(create).toMatchObject({ type: 'conversation.item.create', previous_item_id: 'root', item: { role: 'user' } });
    expect(retrieve).toMatchObject({ type: 'conversation.item.retrieve', item_id: create.item.id });

    channel.onmessage?.({ data: JSON.stringify({ event_id: 'retrieved-context', type: 'conversation.item.retrieved',
      item: { id: create.item.id, type: 'message', role: 'user' } }) } as MessageEvent);
    vi.useRealTimers();
    await vi.waitFor(() => expect(channel.send).toHaveBeenCalledTimes(3));
    expect(channel.send).toHaveBeenCalledTimes(3);
    expect(JSON.parse((channel.send as ReturnType<typeof vi.fn>).mock.calls[2][0]).type).toBe('response.create');
  });

  it('fails closed when context insertion cannot be confirmed after one retrieval attempt', async () => {
    vi.useFakeTimers();
    conversations.prepareTurn.mockImplementation((_id: string, content: string, eventId: string) =>
      Promise.resolve(preparedTurn(eventId, content)));
    const received: any[] = [];
    events.events$.subscribe(event => received.push(event));
    await service.start(() => undefined);
    emitTurn('item-uncertain', 'Hello', 'final-uncertain', 10);
    await vi.advanceTimersByTimeAsync(13_000);
    await Promise.resolve();
    await Promise.resolve();
    expect(channel.send).toHaveBeenCalledTimes(2);
    expect(JSON.parse((channel.send as ReturnType<typeof vi.fn>).mock.calls[0][0]).type).toBe('conversation.item.create');
    expect(JSON.parse((channel.send as ReturnType<typeof vi.fn>).mock.calls[1][0]).type).toBe('conversation.item.retrieve');
    expect(received.some(event => event.kind === 'error' && event.message.includes('nenhuma resposta foi solicitada'))).toBe(true);

    // Even a later turn cannot retry create within the uncertain session.
    vi.useRealTimers();
    channel.onmessage?.({ data: JSON.stringify({ event_id: 'response-not-sent', type: 'response.done',
      response: { id: 'unexpected', status: 'completed' } }) } as MessageEvent);
    emitTurn('item-after-uncertain', 'Another', 'final-after-uncertain', 20);
    await Promise.resolve();
    expect(channel.send).toHaveBeenCalledTimes(2);
  });

  it('rejects a context acknowledgement that reports a non-root predecessor', async () => {
    conversations.prepareTurn.mockImplementation((_id: string, content: string, eventId: string) =>
      Promise.resolve(preparedTurn(eventId, content)));
    const received: any[] = [];
    events.events$.subscribe(event => received.push(event));
    await service.start(() => undefined);
    emitTurn('item-wrong-position', 'Hello', 'wrong-position-final', 10);
    await vi.waitFor(() => expect(channel.send).toHaveBeenCalledTimes(1));
    const create = JSON.parse((channel.send as ReturnType<typeof vi.fn>).mock.calls[0][0]);
    channel.onmessage?.({ data: JSON.stringify({ event_id: 'wrong-position-ack', type: 'conversation.item.added',
      previous_item_id: 'item-before', item: { id: create.item.id, type: 'message', role: 'system' } }) } as MessageEvent);
    await vi.waitFor(() => expect(received.some(event => event.kind === 'error')).toBe(true));
    expect(channel.send).toHaveBeenCalledTimes(1);
  });

  it('requires a fresh bootstrap for a new session and ignores an old channel callback', async () => {
    conversations.prepareTurn.mockImplementation((_id: string, content: string, eventId: string) =>
      Promise.resolve(preparedTurn(eventId, content)));
    await service.start(() => undefined);
    emitTurn('item-old-session', 'Old', 'old-final', 10);
    await vi.waitFor(() => expect(channel.send).toHaveBeenCalledTimes(1));
    const oldMessageHandler = channel.onmessage;
    const firstContext = JSON.parse((channel.send as ReturnType<typeof vi.fn>).mock.calls[0][0]);
    channel.onmessage?.({ data: JSON.stringify({ event_id: 'old-context-ack', type: 'conversation.item.added',
      previous_item_id: null, item: { id: firstContext.item.id, type: 'message', role: 'user' } }) } as MessageEvent);
    await vi.waitFor(() => expect(channel.send).toHaveBeenCalledTimes(2));
    service.stop();
    (channel.send as ReturnType<typeof vi.fn>).mockClear();
    await service.start(() => undefined);
    emitTurn('item-new-session', 'New', 'new-final', 10);
    await vi.waitFor(() => expect(channel.send).toHaveBeenCalledTimes(1));
    const newContext = JSON.parse((channel.send as ReturnType<typeof vi.fn>).mock.calls[0][0]);
    expect(newContext.item.id).not.toBe(firstContext.item.id);
    oldMessageHandler?.call(channel, { data: JSON.stringify({ event_id: 'late-old-ack', type: 'conversation.item.added',
      previous_item_id: null, item: { id: firstContext.item.id, type: 'message', role: 'user' } }) } as MessageEvent);
    expect(channel.send).toHaveBeenCalledTimes(1);
  });

  it('does not request a response when the session disconnects during context bootstrap', async () => {
    conversations.prepareTurn.mockImplementation((_id: string, content: string, eventId: string) =>
      Promise.resolve(preparedTurn(eventId, content)));
    await service.start(() => undefined);
    emitTurn('item-disconnect', 'Hello', 'disconnect-final', 10);
    await vi.waitFor(() => expect(channel.send).toHaveBeenCalledTimes(1));
    service.stop();
    await Promise.resolve();
    expect(channel.send).toHaveBeenCalledTimes(1);
    expect(JSON.parse((channel.send as ReturnType<typeof vi.fn>).mock.calls[0][0]).type).toBe('conversation.item.create');
  });

  it('does not generate a response after persistence or context insertion failure', async () => {
    conversations.prepareTurn.mockRejectedValue(new Error('database unavailable'));
    const received: any[] = [];
    events.events$.subscribe(event => received.push(event));
    await service.start(() => undefined);
    channel.onmessage?.({ data: JSON.stringify({ event_id: 'stop-1', type: 'input_audio_buffer.speech_stopped', item_id: 'item-1' }) } as MessageEvent);
    channel.onmessage?.({ data: JSON.stringify({ event_id: 'final-1', type: 'conversation.item.input_audio_transcription.completed', item_id: 'item-1', transcript: 'Hello' }) } as MessageEvent);
    await vi.waitFor(() => expect(received.some(event => event.kind === 'error')).toBe(true));
    expect(channel.send).not.toHaveBeenCalled();

    // A successful persistence followed by a provider error for context insertion also blocks response.create.
    service.stop();
    conversations.prepareTurn.mockImplementation((_id: string, content: string, eventId: string) =>
      Promise.resolve(preparedTurn(eventId, content)));
    await service.start(() => undefined);
    channel.onmessage?.({ data: JSON.stringify({ event_id: 'stop-2', type: 'input_audio_buffer.speech_stopped', item_id: 'item-2' }) } as MessageEvent);
    channel.onmessage?.({ data: JSON.stringify({ event_id: 'final-2', type: 'conversation.item.input_audio_transcription.completed', item_id: 'item-2', transcript: 'Hello again' }) } as MessageEvent);
    await vi.waitFor(() => expect(channel.send).toHaveBeenCalledTimes(1));
    channel.onmessage?.({ data: JSON.stringify({ event_id: 'provider-error', type: 'error', error: { message: 'context rejected' } }) } as MessageEvent);
    await Promise.resolve();
    expect(channel.send).toHaveBeenCalledTimes(1);
  });

  it('waits for the active response to finish before processing another turn', async () => {
    conversations.prepareTurn.mockImplementation((_id: string, content: string, eventId: string) => Promise.resolve({
      ...preparedTurn(eventId, content), recentMessages: [], activeMemories: [],
    }));
    await service.start(() => undefined);
    channel.onmessage?.({ data: JSON.stringify({ event_id: 'stop-a', type: 'input_audio_buffer.speech_stopped', item_id: 'item-a', audio_end_ms: 10 }) } as MessageEvent);
    channel.onmessage?.({ data: JSON.stringify({ event_id: 'final-a', type: 'conversation.item.input_audio_transcription.completed', item_id: 'item-a', transcript: 'First' }) } as MessageEvent);
    await vi.waitFor(() => expect(channel.send).toHaveBeenCalledTimes(1));
    expect(JSON.parse((channel.send as ReturnType<typeof vi.fn>).mock.calls[0][0]).type).toBe('response.create');

    channel.onmessage?.({ data: JSON.stringify({ event_id: 'stop-b', type: 'input_audio_buffer.speech_stopped', item_id: 'item-b', audio_end_ms: 20 }) } as MessageEvent);
    channel.onmessage?.({ data: JSON.stringify({ event_id: 'final-b', type: 'conversation.item.input_audio_transcription.completed', item_id: 'item-b', transcript: 'Second' }) } as MessageEvent);
    expect(conversations.prepareTurn).toHaveBeenCalledTimes(1);
    channel.onmessage?.({ data: JSON.stringify({ event_id: 'response-end-a', type: 'response.done', response: { id: 'response-a', status: 'completed' } }) } as MessageEvent);
    await vi.waitFor(() => expect(channel.send).toHaveBeenCalledTimes(2));
    expect(JSON.parse((channel.send as ReturnType<typeof vi.fn>).mock.calls[1][0]).type).toBe('response.create');
    expect(conversations.prepareTurn).toHaveBeenCalledTimes(2);
  });

  function preparedTurn(eventId = 'user-final-event', content = 'What time is it?'): PreparedVoiceTurn {
    return {
      persistedMessage: { id: 'current-message', role: 'USER', content, externalEventId: eventId },
      created: true,
      recentMessages: [{ id: 'previous-message', role: 'USER', content: 'previous turn', createdAt: new Date().toISOString() },
        { id: 'current-message', role: 'USER', content, createdAt: new Date().toISOString() }],
      activeMemories: [{ id: 'memory-1', category: 'PREFERENCE', content: 'short answers', confidence: 0.9 }],
      contextBudget: { maxCharacters: 1000, selectedCharacters: 100, messageCharacters: 40, memoryCharacters: 60, estimation: 'chars' },
    };
  }

  function emitTurn(itemId: string, text: string, eventId: string, audioEndMs: number): void {
    channel.onmessage?.({ data: JSON.stringify({ event_id: `${eventId}-stop`, type: 'input_audio_buffer.speech_stopped',
      item_id: itemId, audio_end_ms: audioEndMs }) } as MessageEvent);
    channel.onmessage?.({ data: JSON.stringify({ event_id: eventId, type: 'conversation.item.input_audio_transcription.completed',
      item_id: itemId, transcript: text }) } as MessageEvent);
  }

  function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void; reject: (error: unknown) => void } {
    let resolve!: (value: T) => void;
    let reject!: (error: unknown) => void;
    const promise = new Promise<T>((res, rej) => { resolve = res; reject = rej; });
    return { promise, resolve, reject };
  }
});
