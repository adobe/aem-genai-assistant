/*
 * Copyright 2023 Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */

const openwhisk = require('openwhisk');
const { asGenericAction } = require('../GenericAction.js');
const { asAuthNAction } = require('../AuthNAction.js');
const { asAuthZAction } = require('../AuthZAction.js');
const InternalError = require('../InternalError.js');

const GENERATE_ACTION_PACKAGE = 'aem-genai-assistant';
const GENERATE_ACTION_NAME = 'generate';
const ACTIVATION_ID_PATTERN = /^[0-9a-f]{32}$/;

const STATUS_RUNNING = 'running';
const STATUS_COMPLETED = 'completed';

async function main(params) {
  const { jobId, prompt, temperature } = params;

  const ow = openwhisk();

  if (!jobId) {
    const activation = await ow.actions.invoke({
      name: `${GENERATE_ACTION_PACKAGE}/${GENERATE_ACTION_NAME}`,
      blocking: false,
      result: false,
      // Pass only the generation inputs; `params` also carries this action's configuration.
      params: { prompt, temperature },
    });

    return {
      statusCode: 202,
      jobId: activation.activationId,
    };
  }

  if (typeof jobId !== 'string' || !ACTIVATION_ID_PATTERN.test(jobId)) {
    throw new InternalError(400, 'Invalid jobId');
  }

  let activation;
  try {
    activation = await ow.activations.get({ activationId: jobId });
  } catch (error) {
    if (error instanceof Error && error.constructor.name === 'OpenWhiskError' && error.statusCode === 404) {
      // For valid activation IDs that haven't finished yet, App Builder (OpenWhisk) returns a 404 error
      // instead of any data or status. Therefore, we will return a status of 'running' to inform the client to wait.
      return {
        jobId,
        status: STATUS_RUNNING,
      };
    }
    throw error;
  }

  if (activation.name !== GENERATE_ACTION_NAME) {
    throw new InternalError(404, 'Job not found');
  }

  return {
    jobId,
    status: STATUS_COMPLETED,
    result: activation.response.result,
  };
}

exports.main = asGenericAction(asAuthNAction(asAuthZAction(main)));
