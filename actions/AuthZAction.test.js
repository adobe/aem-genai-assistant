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
import { asAuthZAction } from './AuthZAction.js';
import wretch from './Network.js';

jest.mock('@adobe/aio-sdk', () => ({
  Core: {
    Logger: jest.fn().mockReturnValue({
      error: jest.fn(),
    }),
  },
}));

jest.mock('./Network.js', () => jest.fn());

describe('asAuthZAction', () => {
  test('rejects an IMS endpoint that is not an Adobe IMS endpoint', async () => {
    const action = jest.fn();

    await expect(asAuthZAction(action)({ IMS_ENDPOINT: 'https://example.com', accessToken: 'token' }))
      .rejects.toThrow('Untrusted IMS endpoint');

    expect(wretch).not.toHaveBeenCalled();
    expect(action).not.toHaveBeenCalled();
  });
});
