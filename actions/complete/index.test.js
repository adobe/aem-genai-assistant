/*
 * Copyright 2026 Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */
import openwhisk from 'openwhisk';
import { main } from './index.js';

jest.mock('@adobe/aio-sdk', () => ({
  Core: {
    Logger: jest.fn().mockReturnValue({
      info: jest.fn(),
      error: jest.fn(),
    }),
  },
}));

jest.mock('openwhisk');
jest.mock('../AuthNAction.js', () => ({ asAuthNAction: (action) => action }));
jest.mock('../AuthZAction.js', () => ({ asAuthZAction: (action) => action }));

const ACTIVATION_ID = '0123456789abcdef0123456789abcdef';

class OpenWhiskError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
}

describe('complete action', () => {
  const ow = {
    actions: { invoke: jest.fn() },
    activations: { get: jest.fn() },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    openwhisk.mockReturnValue(ow);
  });

  test('forwards only the generation inputs to the generate action', async () => {
    ow.actions.invoke.mockResolvedValue({ activationId: ACTIVATION_ID });

    const response = await main({
      prompt: 'prompt',
      temperature: 0.5,
      model: 'other-model',
      IMS_CLIENT_ID: 'client-id',
      __ow_headers: { authorization: 'Bearer token' },
    });

    expect(ow.actions.invoke).toHaveBeenCalledWith({
      name: 'aem-genai-assistant/generate',
      blocking: false,
      result: false,
      params: { prompt: 'prompt', temperature: 0.5 },
    });
    expect(response.statusCode).toBe(202);
    expect(response.body).toEqual({ jobId: ACTIVATION_ID });
  });

  test.each([
    ['a non-string', { activationId: ACTIVATION_ID }],
    ['a malformed', `${ACTIVATION_ID}/logs`],
  ])('rejects %s jobId without calling OpenWhisk', async (_, jobId) => {
    const response = await main({ jobId });

    expect(response.statusCode).toBe(400);
    expect(ow.activations.get).not.toHaveBeenCalled();
  });

  test('returns the result of a finished generate job', async () => {
    ow.activations.get.mockResolvedValue({ name: 'generate', response: { result: { query_id: 'id' } } });

    const response = await main({ jobId: ACTIVATION_ID });

    expect(ow.activations.get).toHaveBeenCalledWith({ activationId: ACTIVATION_ID });
    expect(response.body).toEqual({ jobId: ACTIVATION_ID, status: 'completed', result: { query_id: 'id' } });
  });

  test('does not return results of other actions', async () => {
    ow.activations.get.mockResolvedValue({ name: 'scraper', response: { result: { content: 'other' } } });

    const response = await main({ jobId: ACTIVATION_ID });

    expect(response.statusCode).toBe(404);
  });

  test('reports a job as running while its activation is not available yet', async () => {
    ow.activations.get.mockRejectedValue(new OpenWhiskError('Not Found', 404));

    const response = await main({ jobId: ACTIVATION_ID });

    expect(response.body).toEqual({ jobId: ACTIVATION_ID, status: 'running' });
  });
});
