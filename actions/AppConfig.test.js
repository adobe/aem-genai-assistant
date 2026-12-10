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
import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';

const config = yaml.load(fs.readFileSync(path.join(__dirname, '..', 'app.config.yaml'), 'utf8'));
const actions = Object.values(config.application.runtimeManifest.packages)
  .flatMap((pkg) => Object.entries(pkg.actions));

describe('app.config.yaml', () => {
  test.each(actions)('action %s is final', (_, action) => {
    expect(action.annotations?.final).toBe(true);
  });
});
