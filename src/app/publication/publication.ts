import { Component, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BehaviorSubject, combineLatest, map, switchMap } from 'rxjs';
import { FacultyService } from '../faculty.service';
import { PublicationItem } from '../models';

@Component({
  imports: [AsyncPipe, FormsModule, RouterLink],
  selector: 'app-publication',
  styleUrl: './publication.css',
  templateUrl: './publication.html',
})
export class Publication {
  private service = inject(FacultyService);
  private refresh$ = new BehaviorSubject<void>(undefined);

  faculty$ = combineLatest([
    inject(ActivatedRoute).paramMap.pipe(map(p => p.get('id')!)),
    this.refresh$,
  ]).pipe(switchMap(([id]) => this.service.getById(id)));

  filterText = '';

  // ---------- edit state ----------
  editingId: number | null = null;
  draft: PublicationItem | null = null;
  saving = false;
  errorMsg = '';

  // ---------- add-new state ----------
  adding = false;
  newPub: Partial<PublicationItem> = {};

  filterPubs(pubs: PublicationItem[]): PublicationItem[] {
    const q = this.filterText.trim().toLowerCase();
    if (!q) return pubs;
    return pubs.filter(p =>
      (p.Title ?? '').toLowerCase().includes(q) ||
      (p.PublicationType ?? '').toLowerCase().includes(q)
    );
  }

  startEdit(p: PublicationItem) {
    this.cancelAdd();
    this.editingId = p.PublicationsID;
    this.draft = { ...p };
    this.errorMsg = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelEdit() {
    this.editingId = null;
    this.draft = null;
    this.errorMsg = '';
  }

  save() {
    if (!this.draft) return;
    this.saving = true;
    this.errorMsg = '';

    this.service.updatePublication(this.draft).subscribe({
      next: () => { this.saving = false; this.cancelEdit(); },
      error: () => {
        this.saving = false;
        this.errorMsg = 'Update failed. Check the API console and try again.';
      }
    });
  }

  // ---------- add new ----------
  startAdd() {
    this.cancelEdit();
    this.adding = true;
    this.newPub = { Title: '', Publisher: '', PublicationType: '', YearPublished: null as any };
    this.errorMsg = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelAdd() {
    this.adding = false;
    this.newPub = {};
    this.errorMsg = '';
  }

  add(facultyId: string) {
    if (!this.newPub.Title?.trim()) {
      this.errorMsg = 'Title is required.';
      return;
    }
    this.saving = true;
    this.errorMsg = '';

    this.service.createPublication(facultyId, this.newPub).subscribe({
      next: () => {
        this.saving = false;
        this.cancelAdd();
        this.refresh$.next();   // reload the list
      },
      error: () => {
        this.saving = false;
        this.errorMsg = 'Add failed. Check the API console and try again.';
      }
    });
  }
  
  
  remove(p: PublicationItem) {
    if (!confirm(`Delete "${p.Title}"? This cannot be undone.`)) return;
  
    // close the edit panel if it's open on this item
    if (this.editingId === p.PublicationsID) this.cancelEdit();
  
    this.errorMsg = '';
    this.service.deletePublication(p.PublicationsID).subscribe({
      error: (e) => {
        console.error('Delete failed', e);
        this.errorMsg = `Delete failed (${e.status}).`;
      }
    });
}
}