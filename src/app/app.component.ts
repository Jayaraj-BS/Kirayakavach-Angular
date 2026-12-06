import {
  AfterViewInit, Component, ElementRef, HostListener, OnDestroy,
  computed, inject, signal,
} from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../environments/environment';

type Risk = 'green' | 'amber' | 'red';

interface ClauseAnalysis {
  clause_type: string;
  risk_level: Risk;
  explanation: string;
  why_risky: string;
  suggested_change: string;
}
interface LawReference { source: string; section: string; text: string; score: number; }
interface ScannedClause {
  id: number; label: string; text: string;
  analysis: ClauseAnalysis; law_reference: LawReference | null;
}
interface ScanResult {
  pages: number;
  summary: { red: number; amber: number; green: number };
  clauses: ScannedClause[];
}
interface Demo {
  tab: string; clause: string; risk: Risk; riskLabel: string;
  explanation: string; fix: string;
}


@Component({
  selector: 'app-root',
  standalone: true, // remove if your app uses NgModule
  imports: [],      // remove if your app uses NgModule
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent implements AfterViewInit, OnDestroy {
  private http = inject(HttpClient);
  private host = inject(ElementRef);
  private api = environment.apiUrl;

  // ---------- landing page state ----------
  menuOpen = signal(false);
  scrolled = signal(false);
  faqOpen = signal<number | null>(0);
  demoIndex = signal(0);

  demos: Demo[] = [
    {
      tab: 'Security deposit',
      clause: 'The Tenant shall pay a refundable security deposit equal to six (6) months\' rent, to be returned after the Landlord is satisfied with the condition of the premises.',
      risk: 'red', riskLabel: 'High risk',
      explanation: 'Six months of rent is a very large deposit, and "when the Landlord is satisfied" gives no fixed date or condition for getting it back.',
      fix: 'Ask for a deposit of two to three months\' rent, refunded within 30 days of handing over the keys, with deductions only for proven damage or unpaid dues.',
    },
    {
      tab: 'Lock-in',
      clause: 'The Tenant shall not vacate before eleven (11) months. If the Tenant leaves earlier, the entire security deposit will be forfeited.',
      risk: 'red', riskLabel: 'High risk',
      explanation: 'You lose the full deposit for leaving early, whatever the landlord\'s actual loss is. The landlord has no matching commitment.',
      fix: 'Replace forfeiture with a fixed notice period (for example one to two months\' rent) that applies equally to both sides.',
    },
    {
      tab: 'Rent hike',
      clause: 'The monthly rent shall be increased by ten percent (10%) every six (6) months.',
      risk: 'amber', riskLabel: 'Review',
      explanation: 'A 10% increase every six months compounds to a steep rise within a year or two, and it is fixed in advance.',
      fix: 'Negotiate one increase per year with a fixed, lower percentage, and written notice before it applies.',
    },
    {
      tab: 'Utilities',
      clause: 'The Tenant shall pay electricity and water charges as per the meter reading each month.',
      risk: 'green', riskLabel: 'Looks fine',
      explanation: 'You pay for what you actually use. This is a standard, fair arrangement.',
      fix: '',
    },
  ];
  demo = computed(() => this.demos[this.demoIndex()]);
  private demoTimer?: ReturnType<typeof setInterval>;
  private io?: IntersectionObserver;

  traps = [
    { icon: '💰', title: 'Oversized deposits', text: 'Deposits of many months\' rent with no clear refund date.', tag: 'Red flag' },
    { icon: '🔒', title: 'Harsh lock-in', text: 'Forced stay for months, with the deposit forfeited if you leave.', tag: 'Red flag' },
    { icon: '📈', title: 'Automatic rent hikes', text: 'Steep fixed increases written into the agreement.', tag: 'Review' },
    { icon: '🚪', title: 'One-sided eviction', text: 'Very short notice for you to leave, long or none for the landlord.', tag: 'Red flag' },
    { icon: '🧾', title: 'Vague deductions', text: '"Painting charges" or "damages" with no limit or proof required.', tag: 'Review' },
    { icon: '🔑', title: 'Entry without notice', text: 'Landlord can walk in any time, with no warning.', tag: 'Review' },
  ];

  steps = [
    { n: 1, title: 'Upload your PDF', text: 'Drop in your rental agreement. Only text-based PDFs for now.' },
    { n: 2, title: 'Split into clauses', text: 'The document is broken into individual clauses so none gets skipped.' },
    { n: 3, title: 'AI rates each clause', text: 'Every clause gets a type, a risk level, a plain-English explanation and a fairer wording.' },
    { n: 4, title: 'Matched to the law', text: 'Risky clauses are linked to the relevant section of the tenancy law text loaded in the app.' },
  ];

  compare = [
    { what: 'How the document is read', other: 'Usually the whole text at once, so details in long documents can be missed.', us: 'Split into clauses, and every clause is checked on its own.', soon: false },
    { what: 'Format of the answer', other: 'Free-form text that changes every time you ask.', us: 'The same structure every time: type, risk level, explanation, suggested change.', soon: false },
    { what: 'Law references', other: 'Often recalled from memory, which can be wrong.', us: 'Retrieved from law text loaded into the app, shown with its section.', soon: false },
    { what: 'India focus', other: 'General purpose.', us: 'Built around Indian residential rentals: deposit, lock-in, notice, eviction, rent hikes.', soon: false },
    { what: 'Unrelated documents', other: 'Will happily analyse anything you give it.', us: 'Rejects files that are not rental agreements instead of inventing risks.', soon: false },
    { what: 'Personal data protection', other: 'None by default.', us: 'Masking of names, addresses and ID numbers before AI analysis.', soon: true },
    { what: 'Measured accuracy', other: 'Unknown for this task.', us: 'Tested against a set of sample agreements with expected results.', soon: true },
  ];

  faqs = [
    { q: 'Is this legal advice?', a: 'No. KirayaKavach is an information tool that flags clauses worth a closer look. For a binding decision, talk to a lawyer.' },
    { q: 'Which documents work?', a: 'Residential rental or lease agreements in English, saved as text-based PDFs. Scanned image PDFs need OCR, which is planned.' },
    { q: 'What happens to my document?', a: 'The PDF is processed in memory and not saved by the app. Its text is sent to an AI provider for analysis. While the project is in testing, please use sample agreements, not real personal documents.' },
    { q: 'Can the AI be wrong?', a: 'Yes. Treat the result as a first pass. A clause can be over-flagged or missed, which is why accuracy testing is part of this project.' },
    { q: 'Where do the law references come from?', a: 'From law text loaded into the app and found by meaning-based search. Right now the demo uses sample text, which will be replaced with the official sections.' },
  ];

  // ---------- scanner state ----------
  file = signal<File | null>(null);
  loading = signal(false);
  error = signal<string | null>(null);
  result = signal<ScanResult | null>(null);
  filter = signal<'all' | Risk>('all');
  private opened = signal<Set<number>>(new Set());

  filtered = computed(() => {
    const r = this.result();
    if (!r) return [];
    const f = this.filter();
    return f === 'all' ? r.clauses : r.clauses.filter((c) => c.analysis.risk_level === f);
  });

  // ---------- lifecycle ----------
  ngAfterViewInit() {
    this.demoTimer = setInterval(
      () => this.demoIndex.update((i) => (i + 1) % this.demos.length),
      6000,
    );
    const els: HTMLElement[] = Array.from(this.host.nativeElement.querySelectorAll('.reveal'));
    if (typeof IntersectionObserver === 'undefined') {
      els.forEach((e) => e.classList.add('in'));
      return;
    }
    this.io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            this.io?.unobserve(e.target);
          }
        }),
      { threshold: 0.12 },
    );
    els.forEach((e) => this.io!.observe(e));
  }

  ngOnDestroy() {
    clearInterval(this.demoTimer);
    this.io?.disconnect();
  }

  @HostListener('window:scroll')
  onScroll() {
    this.scrolled.set(window.scrollY > 8);
  }

  // ---------- landing helpers ----------
  scrollTo(id: string) {
    this.menuOpen.set(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  go(e: Event, id: string) {
    e.preventDefault();
    this.scrollTo(id);
  }

  pickDemo(i: number) {
    clearInterval(this.demoTimer); // stop auto-rotation once the user takes control
    this.demoIndex.set(i);
  }

  toggleFaq(i: number) {
    this.faqOpen.set(this.faqOpen() === i ? null : i);
  }

  // ---------- scanner ----------
  onPick(event: Event) {
    const f = (event.target as HTMLInputElement).files?.[0];
    if (f) this.setFile(f);
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    const f = event.dataTransfer?.files?.[0];
    if (f) this.setFile(f);
  }

  private setFile(f: File) {
    if (f.type !== 'application/pdf') {
      this.error.set('Please choose a PDF file.');
      return;
    }
    this.error.set(null);
    this.file.set(f);
  }

  scan() {
    const f = this.file();
    if (!f) return;

    this.loading.set(true);
    this.error.set(null);
    this.result.set(null);
    this.filter.set('all');
    this.opened.set(new Set());

    const form = new FormData();
    form.append('file', f);

    this.http.post<ScanResult>(`${this.api}/scanner/upload`, form).subscribe({
      next: (res) => {
        this.result.set(res);
        this.loading.set(false);
        setTimeout(() => this.scrollTo('results'), 150);
      },
      error: (err) => {
        this.error.set(err?.error?.message ?? 'Could not scan the document. Is the API running?');
        this.loading.set(false);
      },
    });
  }

  toggle(id: number) {
    this.opened.update((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  }

  isOpen(id: number) {
    return this.opened().has(id);
  }

  pretty(type: string) {
    return type.replace(/_/g, ' ');
  }
}
