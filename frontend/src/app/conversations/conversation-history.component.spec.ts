import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { ConversationPage, ConversationSummary, VoiceConversationService } from '../voice/voice-conversation.service';
import { VoiceWebRTCService } from '../voice/voice-webrtc.service';
import { ConversationHistoryComponent } from './conversation-history.component';
import { ConversationSelectionService } from './conversation-selection.service';

const firstId = '35a921aa-cc29-4b0a-b17a-1a21b5812001';
const secondId = '35a921aa-cc29-4b0a-b17a-1a21b5812002';

describe('ConversationHistoryComponent', () => {
  let fixture: ComponentFixture<ConversationHistoryComponent>;
  let api: {
    listConversations: ReturnType<typeof vi.fn>;
    listMessages: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    localStorage.clear();
    api = {
      listConversations: vi.fn().mockResolvedValue(page([conversation(firstId)], 0, 1)),
      listMessages: vi.fn().mockResolvedValue(page([])),
    };
    TestBed.configureTestingModule({
      imports: [ConversationHistoryComponent],
      providers: [
        { provide: VoiceConversationService, useValue: api },
        { provide: VoiceWebRTCService, useValue: { activeConversationId: signal<string | null>(null) } },
      ],
    });
  });

  async function create(): Promise<void> {
    fixture = TestBed.createComponent(ConversationHistoryComponent);
    fixture.detectChanges();
    await settle();
    fixture.detectChanges();
  }

  it('loads the first conversation page after component creation and renders the list', async () => {
    await create();
    expect(api.listConversations).toHaveBeenCalledWith(0, 20);
    expect(fixture.nativeElement.textContent).toContain('Conversa 1');
  });

  it('selects a conversation, loads its messages and distinguishes user and assistant', async () => {
    api.listMessages.mockResolvedValue(page([
      message('m1', firstId, 'USER', 'Olá'), message('m2', firstId, 'ASSISTANT', 'Olá, como posso ajudar?'),
    ]));
    await create();
    fixture.nativeElement.querySelector('.conversation').click();
    await settle();
    fixture.detectChanges();
    expect(api.listMessages).toHaveBeenCalledWith(firstId, 0, 100);
    expect(localStorage.getItem('jarvis.selectedConversationId')).toBe(firstId);
    expect(fixture.nativeElement.querySelector('.user-message')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('.assistant-message')).toBeTruthy();
    expect(fixture.nativeElement.textContent.indexOf('Olá')).toBeLessThan(fixture.nativeElement.textContent.indexOf('Olá, como posso ajudar?'));
  });

  it('restores a persisted selection after component reconstruction only after list validation', async () => {
    await create();
    fixture.nativeElement.querySelector('.conversation').click();
    await settle();
    fixture.destroy();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [ConversationHistoryComponent],
      providers: [
        { provide: VoiceConversationService, useValue: api },
        { provide: VoiceWebRTCService, useValue: { activeConversationId: signal<string | null>(null) } },
      ],
    });
    api.listConversations.mockClear();
    api.listMessages.mockClear();
    await create();
    expect(api.listConversations).toHaveBeenCalledWith(0, 20);
    expect(api.listMessages).toHaveBeenCalledWith(firstId, 0, 100);
    expect(fixture.componentInstance.selectedId()).toBe(firstId);
  });

  it('walks list pages to validate a selected conversation outside the first page', async () => {
    localStorage.setItem('jarvis.selectedConversationId', secondId);
    api.listConversations.mockResolvedValueOnce(page([conversation(firstId)], 0, 2))
      .mockResolvedValueOnce(page([conversation(secondId)], 1, 2));
    await create();
    expect(api.listConversations).toHaveBeenNthCalledWith(2, 1, 20);
    expect(api.listMessages).toHaveBeenCalledWith(secondId, 0, 100);
  });

  it('does not let a delayed F5 restoration override a manual selection', async () => {
    localStorage.setItem('jarvis.selectedConversationId', secondId);
    let finishSecondPage!: (value: ConversationPage<ConversationSummary>) => void;
    api.listConversations.mockReset()
      .mockResolvedValueOnce(page([conversation(firstId)], 0, 2))
      .mockImplementationOnce(() => new Promise(resolve => { finishSecondPage = resolve; }));
    fixture = TestBed.createComponent(ConversationHistoryComponent);
    fixture.detectChanges();
    await settle();
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.conversation').click();
    await settle();
    finishSecondPage(page([conversation(secondId)], 1, 2));
    await settle();
    fixture.detectChanges();

    expect(fixture.componentInstance.selectedId()).toBe(firstId);
    expect(api.listMessages).toHaveBeenCalledWith(firstId, 0, 100);
    expect(api.listMessages).not.toHaveBeenCalledWith(secondId, 0, 100);
  });

  it('keeps a restored selection unavailable to voice until authenticated-list validation completes', async () => {
    localStorage.setItem('jarvis.selectedConversationId', firstId);
    let finishList!: (value: ConversationPage<ConversationSummary>) => void;
    api.listConversations.mockImplementationOnce(() => new Promise(resolve => { finishList = resolve; }));
    fixture = TestBed.createComponent(ConversationHistoryComponent);
    fixture.detectChanges();
    const selection = TestBed.inject(ConversationSelectionService);
    expect(selection.selectionReady()).toBe(false);
    expect(selection.selectedConversationId()).toBeNull();

    finishList(page([conversation(firstId)]));
    await settle();

    expect(selection.selectionReady()).toBe(true);
    expect(selection.selectedConversationId()).toBe(firstId);
  });

  it('retries restored-selection validation after a list failure and then enables the selection', async () => {
    localStorage.setItem('jarvis.selectedConversationId', firstId);
    api.listConversations.mockRejectedValueOnce(new HttpErrorResponse({ status: 500, statusText: 'Error' }))
      .mockResolvedValueOnce(page([conversation(firstId)]));
    await create();
    const selection = TestBed.inject(ConversationSelectionService);
    expect(selection.selectionReady()).toBe(false);
    expect(selection.selectedConversationId()).toBeNull();

    fixture.nativeElement.querySelector('.more').click();
    await settle();
    fixture.detectChanges();

    expect(api.listConversations).toHaveBeenCalledTimes(2);
    expect(selection.selectionReady()).toBe(true);
    expect(selection.selectedConversationId()).toBe(firstId);
    expect(api.listMessages).toHaveBeenCalledWith(firstId, 0, 100);
  });

  it('ignores a delayed conversation page after a newer list reload', async () => {
    let finishStalePage!: (value: ConversationPage<ConversationSummary>) => void;
    api.listConversations.mockReset()
      .mockResolvedValueOnce(page([conversation(firstId)], 0, 2))
      .mockImplementationOnce(() => new Promise(resolve => { finishStalePage = resolve; }))
      .mockResolvedValueOnce(page([conversation(secondId)]));
    await create();

    const oldPagination = fixture.componentInstance.loadMoreConversations();
    fixture.componentInstance.retryLoad();
    await settle();
    finishStalePage(page([conversation(firstId)], 1, 2));
    await oldPagination;
    await settle();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Conversa 2');
    expect(fixture.nativeElement.textContent).not.toContain('Conversa 1');
  });

  it('shows an empty state when the account has no conversations', async () => {
    api.listConversations.mockResolvedValue(page([]));
    await create();
    expect(fixture.nativeElement.textContent).toContain('Você ainda não tem conversas salvas.');
  });

  it('clears a selected conversation that is absent from the authenticated list', async () => {
    localStorage.setItem('jarvis.selectedConversationId', secondId);
    await create();
    expect(fixture.componentInstance.selectedId()).toBeNull();
    expect(localStorage.getItem('jarvis.selectedConversationId')).toBeNull();
    expect(api.listMessages).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('A conversa selecionada não está mais disponível.');
  });

  it.each([
    [401, 'Sua sessão expirou'],
    [403, 'Este histórico não está disponível'],
    [500, 'O serviço está indisponível'],
  ] as const)('presents a safe error state for HTTP %i', async (status, expected) => {
    api.listConversations.mockRejectedValue(new HttpErrorResponse({ status, statusText: 'Error' }));
    await create();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(expected);
  });

  function settle(): Promise<void> { return new Promise(resolve => setTimeout(resolve, 0)); }
  function conversation(id: string): ConversationSummary {
    return { id, title: `Conversa ${id === firstId ? '1' : '2'}`, status: 'ACTIVE', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z', lastMessageAt: null };
  }
  function message(id: string, conversationId: string, role: 'USER' | 'ASSISTANT', content: string) {
    return { id, conversationId, role, content, source: 'REALTIME', externalEventId: null, createdAt: '2026-01-01T00:00:00Z' };
  }
  function page<T>(items: T[], current = 0, totalPages = items.length ? 1 : 0): ConversationPage<T> {
    return { items, page: current, size: 20, totalElements: items.length, totalPages };
  }
});
