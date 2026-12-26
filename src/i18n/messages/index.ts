import * as common from './common';
import * as workspace from './workspace';
import * as management from './management';
import * as administration from './administration';

/** One dictionary for the whole interface; each entry carries its three translations. */
export const messages = { ...common, ...workspace, ...management, ...administration };
