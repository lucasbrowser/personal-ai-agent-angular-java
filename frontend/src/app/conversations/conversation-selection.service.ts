import { Injectable, signal } from '@angular/core';

const SELECTION_KEY = 'jarvis.selectedConversationId';
const CONVERSATION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Injectable({ providedIn: 'root' })
export class ConversationSelectionService {
  private readonly restorationCandidate = signal<string | null>(this.readStoredId());
  private readonly selected = signal<string | null>(null);
  private readonly ready = signal(this.restorationCandidate() === null);
  readonly selectedConversationId = this.selected.asReadonly();
  readonly selectionReady = this.ready.asReadonly();
  private revision = 0;

  restorationSnapshot(): { id: string | null; revision: number } {
    return { id: this.restorationCandidate(), revision: this.revision };
  }

  restorationStillCurrent(snapshot: { id: string | null; revision: number }): boolean {
    return snapshot.revision === this.revision && snapshot.id === this.restorationCandidate();
  }

  validateRestoration(id: string, snapshot: { id: string | null; revision: number }): boolean {
    if (!snapshot.id || snapshot.id !== id || !this.restorationStillCurrent(snapshot)) return false;
    this.restorationCandidate.set(null);
    this.selected.set(id);
    this.ready.set(true);
    this.revision++;
    return true;
  }

  discardRestoration(snapshot: { id: string | null; revision: number }, clearStored = true): boolean {
    if (!snapshot.id || !this.restorationStillCurrent(snapshot)) return false;
    this.restorationCandidate.set(null);
    this.selected.set(null);
    this.ready.set(true);
    this.revision++;
    if (clearStored) {
      try { localStorage.removeItem(SELECTION_KEY); } catch { /* Browser storage may be disabled. */ }
    }
    return true;
  }

  select(conversationId: string | null): void {
    const selected = conversationId && CONVERSATION_ID.test(conversationId) ? conversationId : null;
    this.revision++;
    this.restorationCandidate.set(null);
    this.selected.set(selected);
    this.ready.set(true);
    try {
      if (selected) localStorage.setItem(SELECTION_KEY, selected);
      else localStorage.removeItem(SELECTION_KEY);
    } catch { /* The in-memory selection remains usable when browser storage is disabled. */ }
  }

  private readStoredId(): string | null {
    try {
      const id = localStorage.getItem(SELECTION_KEY);
      return id && CONVERSATION_ID.test(id) ? id : null;
    } catch { return null; }
  }
}
