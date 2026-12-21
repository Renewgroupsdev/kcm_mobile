import { ENV } from '@/config/env';
import { ApiAdapter, HttpMethod, RequestOptions } from '../types';

/**
 * Real-server adapter (skeleton). Implement with axios/fetch against ENV.API_BASE_URL using the SAME
 * paths and DTOs as the mock. Nothing else in the app changes when this is filled in.
 */
export class HttpAdapter implements ApiAdapter {
  async request<T>(method: HttpMethod, path: string, _opts?: RequestOptions): Promise<T> {
    throw new Error(`HttpAdapter not implemented: ${method} ${ENV.API_BASE_URL}${path}`);
  }
}
