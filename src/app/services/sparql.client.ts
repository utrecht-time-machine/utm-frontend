import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { TimeoutError, lastValueFrom, map, retry, throwError, timeout, timer } from 'rxjs';

export type SparqlRow = Readonly<Record<string, string>>;

export interface SparqlOptions {
  timeoutMs?: number;
  retries?: number;
}

interface SparqlJsonResponse {
  results: { bindings: Record<string, { value: string }>[] };
}

const DEFAULT_TIMEOUT_MS = 20000;
const DEFAULT_RETRIES = 1;
const RETRY_DELAY_MS = 400;

const HEADERS = new HttpHeaders({
  'Content-Type': 'application/x-www-form-urlencoded',
  Accept: 'application/sparql-results+json',
});

const isRetryable = (error: unknown): boolean =>
  error instanceof TimeoutError ||
  (error instanceof HttpErrorResponse &&
    (error.status === 0 || error.status === 429 || error.status >= 500));

@Injectable({
  providedIn: 'root',
})
export class SparqlClient {
  constructor(private http: HttpClient) {}

  select(endpoint: string, query: string, options: SparqlOptions = {}): Promise<SparqlRow[]> {
    const { timeoutMs = DEFAULT_TIMEOUT_MS, retries = DEFAULT_RETRIES } = options;
    return lastValueFrom(
      this.http
        .post<SparqlJsonResponse>(endpoint, new URLSearchParams({ query }).toString(), {
          headers: HEADERS,
        })
        .pipe(
          timeout(timeoutMs),
          retry({
            count: retries,
            delay: (error, attempt) =>
              isRetryable(error) ? timer(RETRY_DELAY_MS * attempt) : throwError(() => error),
          }),
          map(({ results }) =>
            results.bindings.map(binding =>
              Object.fromEntries(Object.entries(binding).map(([name, { value }]) => [name, value])),
            ),
          ),
        ),
    );
  }
}
