/*
 * Copyright 2024 Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */
const TRUSTED_IMS_ENDPOINTS = [
  'https://ims-na1.adobelogin.com',
];

function checkForAdobeInternalUser(profile) {
  const emailPattern = /.+@[Aa][Dd][Oo][Bb][Ee]([Tt][Ee][Ss][Tt])?\.[Cc][Oo][Mm]$/;
  return emailPattern.test(profile.email);
}

// IMS decides who the caller is, so only Adobe IMS endpoints are accepted.
function getTrustedImsEndpoint(params) {
  const endpoint = params.IMS_ENDPOINT;
  if (!TRUSTED_IMS_ENDPOINTS.includes(endpoint)) {
    throw new Error('Untrusted IMS endpoint');
  }
  return endpoint;
}

module.exports = {
  checkForAdobeInternalUser,
  getTrustedImsEndpoint,
};
