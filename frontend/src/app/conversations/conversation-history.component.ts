import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import {
  ConversationHistoryMessage,
  ConversationSummary,
  VoiceConversationService,
} from '../voice/voice-conversation.service';
import { ConversationSelectionService } from './conversation-selection.service';
import { VoiceWebRTCService } from '../voice/voice-webrtc.service';

const PAGE_SIZE = 20;
const MESSAGE_PAGE_SIZE = 100;

@Component({
  selector: 'app-conversation-history',
  standalone: true,
  template: `
    <section class="history" aria-labelledby="history-title">
      <div class="history-heading"><div><p class="eyebrow">MEMÓRIA</p><h2 id="history-title">Conversas anteriores</h2></div>
        @if (loadingList()) { <span role="status">Carregando conversas…</span> }
      </div>

      @if (listError()) { <p class="notice error" role="alert">{{ listError() }}</p>
        <button type="button" class="more" (click)="retryLoad()">Tentar novamente</button> }
      @if (selectionNotice()) { <p class="notice" role="status">{{ selectionNotice() }}</p> }
      @if (!loadingList() && !listError() && conversations().length === 0) {
        <p class="notice">Você ainda não tem conversas salvas.</p>
      }

      @if (conversations().length > 0) {
        <div class="layout">
          <nav aria-label="Lista de conversas" class="conversation-list">
            @for (conversation of conversations(); track conversation.id) {
              <button type="button" class="conversation"
                [class.selected]="selectedId() === conversation.id"
                [attr.aria-current]="selectedId() === conversation.id ? 'true' : null"
                (click)="selectConversation(conversation)">
                <span class="title">{{ conversation.title || 'Conversa sem título' }}</span>
                <span class="date">{{ conversation.updatedAt | date:'short' }}</span>
                @if (activeConversationId() === conversation.id) { <span class="active-session">Recebendo mensagens da sessão de voz ativa</span> }
              </button>
            }
            @if (hasMoreConversations()) {
              <button type="button" class="more" [disabled]="loadingMoreList()" (click)="loadMoreConversations()">
                {{ loadingMoreList() ? 'Carregando…' : 'Carregar mais conversas' }}
              </button>
            }
          </nav>

          <section class="messages" aria-label="Mensagens da conversa selecionada" aria-live="polite">
            @if (!selectedId()) { <p class="notice">Selecione uma conversa para ver as mensagens.</p> }
            @if (loadingMessages()) { <p role="status">Carregando mensagens…</p> }
            @if (messageError()) { <p class="notice error" role="alert">{{ messageError() }}</p>
              <button type="button" class="more" (click)="retrySelectedConversation()">Tentar novamente</button> }
            @for (message of messages(); track message.id) {
              <article class="message" [class.user-message]="message.role === 'USER'"
                [class.assistant-message]="message.role === 'ASSISTANT'">
                <span class="role">{{ message.role === 'USER' ? 'Você' : 'Jarvis' }}</span>
                <p>{{ message.content }}</p>
                <time [attr.datetime]="message.createdAt">{{ message.createdAt | date:'short' }}</time>
              </article>
            }
            @if (selectedId() && !loadingMessages() && !messageError() && messages().length === 0) {
              <p class="notice">Esta conversa ainda não tem mensagens.</p>
            }
            @if (hasMoreMessages()) {
              <button type="button" class="more" [disabled]="loadingMoreMessages()" (click)="loadMoreMessages()">
                {{ loadingMoreMessages() ? 'Carregando…' : 'Carregar mais mensagens' }}
              </button>
            }
          </section>
        </div>
      }
      <p class="hint">O histórico é independente da sessão de voz. A conversa marcada como ativa recebe as mensagens da sessão atual.</p>
    </section>
  `,
  styles: [`
    :host { display: block; max-width: 1000px; margin: 0 auto 36px; }
    .history { padding: 22px; border: 1px solid #263b59; border-radius: 16px; background: #0d1728cc; }
    .history-heading { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
    .eyebrow, .date, .role, time, .hint { color: #91a4bc; font-size: 12px; }
    .eyebrow { letter-spacing: .16em; margin: 0; }
    h2 { margin: 4px 0 18px; font-size: 21px; }
    .layout { display: grid; grid-template-columns: minmax(180px, 30%) 1fr; gap: 18px; }
    .conversation-list, .messages { min-width: 0; max-height: 460px; overflow: auto; }
    .conversation-list { display: flex; flex-direction: column; gap: 8px; }
    .conversation { display: flex; flex-direction: column; gap: 5px; text-align: left; color: #dce8f7; background: #111f34; border: 1px solid #293d59; border-radius: 10px; padding: 12px; cursor: pointer; }
    .conversation.selected { border-color: #69c9ff; background: #142b45; }
    .title { overflow-wrap: anywhere; }
    .active-session { color: #9edaff; font-size: 12px; }
    .messages { display: flex; flex-direction: column; gap: 10px; }
    .message { max-width: 88%; padding: 12px 14px; border-radius: 12px; background: #14243a; }
    .message p { white-space: pre-wrap; overflow-wrap: anywhere; margin: 5px 0; }
    .message time { display: block; text-align: right; }
    .user-message { align-self: flex-end; background: #17314a; }
    .assistant-message { align-self: flex-start; border: 1px solid #334768; }
    .notice { color: #b8c7da; }
    .error { color: #ffb4ad; }
    .more { padding: 10px; background: transparent; color: #9edaff; border: 1px solid #52627a; border-radius: 8px; cursor: pointer; }
    .more:disabled { opacity: .6; cursor: wait; }
    .hint { margin: 16px 0 0; }
    @media (max-width: 650px) { .layout { grid-template-columns: 1fr; } .conversation-list { max-height: 190px; } .history { padding: 16px; } }
  `],
  imports: [DatePipe],
})
export class ConversationHistoryComponent implements OnInit {
  private readonly conversationsApi = inject(VoiceConversationService);
  private readonly selection = inject(ConversationSelectionService);
  readonly activeConversationId = inject(VoiceWebRTCService).activeConversationId;
  readonly conversations = signal<ConversationSummary[]>([]);
  readonly messages = signal<ConversationHistoryMessage[]>([]);
  readonly selectedId = this.selection.selectedConversationId;
  readonly loadingList = signal(true);
  readonly loadingMoreList = signal(false);
  readonly loadingMessages = signal(false);
  readonly loadingMoreMessages = signal(false);
  readonly listError = signal('');
  readonly messageError = signal('');
  readonly selectionNotice = signal('');
  readonly hasMoreConversations = signal(false);
  readonly hasMoreMessages = signal(false);
  private listPage = 0;
  private messagePage = 0;
  private selectionRequest = 0;
  private listGeneration = 0;

  ngOnInit(): void { void this.loadInitial(); }

  retryLoad(): void {
    this.conversations.set([]);
    this.listPage = 0;
    this.loadingMoreList.set(false);
    this.listError.set('');
    this.loadingList.set(true);
    void this.loadInitial();
  }

  retrySelectedConversation(): void {
    const id = this.selectedId();
    if (id) void this.openConversation(id);
  }

  async selectConversation(conversation: ConversationSummary): Promise<void> {
    if (!this.conversations().some(item => item.id === conversation.id)) return;
    await this.openConversation(conversation.id);
  }

  async loadMoreConversations(): Promise<void> {
    if (this.loadingList() || this.loadingMoreList() || !this.hasMoreConversations()) return;
    const generation = this.listGeneration;
    this.loadingMoreList.set(true);
    try {
      const page = await this.conversationsApi.listConversations(this.listPage + 1, PAGE_SIZE);
      if (generation !== this.listGeneration) return;
      this.listPage = page.page;
      this.appendConversations(page.items);
      this.hasMoreConversations.set(page.page + 1 < page.totalPages);
    } catch {
      if (generation === this.listGeneration) this.listError.set('Não foi possível carregar mais conversas. Tente novamente.');
    } finally {
      if (generation === this.listGeneration) this.loadingMoreList.set(false);
    }
  }

  async loadMoreMessages(): Promise<void> {
    const id = this.selectedId();
    if (!id || this.loadingMoreMessages() || !this.hasMoreMessages()) return;
    const request = this.selectionRequest;
    this.loadingMoreMessages.set(true);
    try {
      const page = await this.conversationsApi.listMessages(id, this.messagePage + 1, MESSAGE_PAGE_SIZE);
      if (request !== this.selectionRequest || this.selectedId() !== id) return;
      this.messagePage = page.page;
      this.messages.update(current => [...current, ...page.items]);
      this.hasMoreMessages.set(page.page + 1 < page.totalPages);
    } catch (error) {
      if (request === this.selectionRequest && this.selectedId() === id) this.setMessageError(error);
    } finally {
      if (request === this.selectionRequest) this.loadingMoreMessages.set(false);
    }
  }

  private async loadInitial(): Promise<void> {
    const generation = ++this.listGeneration;
    const restoration = this.selection.restorationSnapshot();
    try {
      let page = await this.conversationsApi.listConversations(0, PAGE_SIZE);
      if (generation !== this.listGeneration) return;
      this.listPage = page.page;
      this.appendConversations(page.items);
      this.hasMoreConversations.set(page.page + 1 < page.totalPages);

      // Walk pages only when restoring a selection beyond the first page. The ID is
      // accepted only if it appears in the authenticated user's list response.
      while (restoration.id && this.selection.restorationStillCurrent(restoration)
        && !this.conversations().some(item => item.id === restoration.id)
        && page.page + 1 < page.totalPages) {
        page = await this.conversationsApi.listConversations(page.page + 1, PAGE_SIZE);
        if (generation !== this.listGeneration) return;
        this.listPage = page.page;
        this.appendConversations(page.items);
        this.hasMoreConversations.set(page.page + 1 < page.totalPages);
      }

      if (!this.selection.restorationStillCurrent(restoration)) return;
      if (restoration.id && this.conversations().some(item => item.id === restoration.id)) {
        if (this.selection.validateRestoration(restoration.id, restoration)) {
          await this.openConversation(restoration.id);
        }
      } else if (restoration.id && this.selection.discardRestoration(restoration)) {
        this.selectionNotice.set('A conversa selecionada não está mais disponível.');
      }
    } catch (error) {
      if (generation !== this.listGeneration) return;
      this.listError.set(this.httpMessage(error, 'Não foi possível carregar suas conversas. Tente novamente.'));
    } finally { if (generation === this.listGeneration) this.loadingList.set(false); }
  }

  private async openConversation(id: string): Promise<void> {
    const request = ++this.selectionRequest;
    this.selection.select(id);
    this.messages.set([]);
    this.messagePage = 0;
    this.loadingMoreMessages.set(false);
    this.hasMoreMessages.set(false);
    this.messageError.set('');
    this.selectionNotice.set('');
    this.loadingMessages.set(true);
    try {
      const page = await this.conversationsApi.listMessages(id, 0, MESSAGE_PAGE_SIZE);
      if (request !== this.selectionRequest) return;
      this.messages.set(page.items);
      this.messagePage = page.page;
      this.hasMoreMessages.set(page.page + 1 < page.totalPages);
    } catch (error) {
      if (request !== this.selectionRequest) return;
      if (error instanceof HttpErrorResponse && (error.status === 404 || error.status === 403)) {
        this.selection.select(null);
        this.selectionNotice.set('A conversa selecionada não está mais disponível.');
      } else this.setMessageError(error);
    } finally {
      if (request === this.selectionRequest) this.loadingMessages.set(false);
    }
  }

  private appendConversations(items: ConversationSummary[]): void {
    const ids = new Set(this.conversations().map(item => item.id));
    this.conversations.update(current => [...current, ...items.filter(item => !ids.has(item.id))]);
  }

  private setMessageError(error: unknown): void {
    this.messageError.set(this.httpMessage(error, 'Não foi possível carregar as mensagens. Tente novamente.'));
  }

  private httpMessage(error: unknown, fallback: string): string {
    if (!(error instanceof HttpErrorResponse)) return fallback;
    if (error.status === 401) return 'Sua sessão expirou. Entre novamente para acessar o histórico.';
    if (error.status === 403 || error.status === 404) return 'Este histórico não está disponível para sua conta.';
    if (error.status >= 500 || error.status === 0) return 'O serviço está indisponível no momento. Tente novamente.';
    return fallback;
  }

}
