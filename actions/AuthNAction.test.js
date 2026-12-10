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
import { asAuthNAction } from './AuthNAction.js';
import wretch from './Network.js';

jest.mock('@adobe/aio-sdk', () => ({
  Core: {
    Logger: jest.fn().mockReturnValue({
      error: jest.fn(),
    }),
  },
}));

jest.mock('./Network.js', () => {
  const wretchMock = {
    addon: jest.fn().mockReturnThis(),
    query: jest.fn().mockReturnThis(),
    headers: jest.fn().mockReturnThis(),
    get: jest.fn().mockReturnThis(),
    json: jest.fn().mockResolvedValue({ valid: true }),
  };
  return jest.fn().mockImplementation(() => wretchMock);
});

describe('asAuthNAction', () => {
  const action = jest.fn().mockResolvedValue('ok');
  const params = {
    IMS_CLIENT_ID: 'client-id',
    __ow_headers: { authorization: 'Bearer token' },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('validates the access token against a trusted IMS endpoint', async () => {
    await asAuthNAction(action)({ ...params, IMS_ENDPOINT: 'https://ims-na1.adobelogin.com' });

    expect(wretch).toHaveBeenCalledWith('https://ims-na1.adobelogin.com/ims/validate_token/v1');
    expect(action).toHaveBeenCalled();
  });

  test('rejects an IMS endpoint that is not an Adobe IMS endpoint', async () => {
    await expect(asAuthNAction(action)({ ...params, IMS_ENDPOINT: 'https://example.com' }))
      .rejects.toThrow('Untrusted IMS endpoint');

    expect(wretch).not.toHaveBeenCalled();
    expect(action).not.toHaveBeenCalled();
  });
});
